using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using DeliveryPro.Application.DTOs;
using DeliveryPro.Application.Interfaces;
using DeliveryPro.Domain.Entities;
using DeliveryPro.Domain.Exceptions;
using DeliveryPro.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.IdentityModel.Tokens;

namespace DeliveryPro.Infrastructure.Services;

public class AuthService : IAuthService
{
    private const string DummyPasswordHash = "AQAAAAIAAYagAAAAEL1q2W3e4R5t6Y7u8I9o0P1a2S3d4F5g6H7j8K9l0M1n2O3p4Q5r6S7t8U9v0W==";
    private readonly AppDbContext _db;
    private readonly IConfiguration _config;
    private readonly IHostEnvironment _env;
    private readonly ILogger<AuthService> _logger;
    private readonly IAuditService? _audit;
    private readonly PasswordHasher<User> _hasher = new();

    public AuthService(AppDbContext db, IConfiguration config, IHostEnvironment env, ILogger<AuthService> logger, IAuditService? audit = null)
    {
        _db = db;
        _config = config;
        _env = env;
        _logger = logger;
        _audit = audit;
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await _db.Users
            .Include(u => u.UserRoles).ThenInclude(ur => ur.Role)
            .FirstOrDefaultAsync(u => u.Email == normalizedEmail, ct);

        if (user is null)
        {
            // Constant-time mitigation: perform dummy hash check on unknown user
            _hasher.VerifyHashedPassword(new User(), DummyPasswordHash, request.Password);
            throw new DomainException("Invalid email or password.", 401);
        }

        if (!user.IsActive)
            throw new DomainException("Invalid email or password.", 401);

        if (user.LockoutEndUtc.HasValue && user.LockoutEndUtc.Value > DateTime.UtcNow)
            throw new DomainException("Account temporarily locked due to multiple failed attempts. Try again later.", 423);

        var verify = _hasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);
        if (verify == PasswordVerificationResult.Failed)
        {
            user.FailedLoginCount++;
            if (user.FailedLoginCount >= 5)
            {
                user.LockoutEndUtc = DateTime.UtcNow.AddMinutes(15);
                user.FailedLoginCount = 0;
            }
            await _db.SaveChangesAsync(ct);
            throw new DomainException("Invalid email or password.", 401);
        }

        user.FailedLoginCount = 0;
        user.LockoutEndUtc = null;
        if (!string.IsNullOrWhiteSpace(request.FcmDeviceToken))
        {
            user.FcmDeviceToken = request.FcmDeviceToken;
        }
        await _db.SaveChangesAsync(ct);
        if (_audit is not null)
            await _audit.LogAsync(user.Id, "Auth.LoginSuccess", nameof(User), user.Id.ToString(), $"Signed in ({user.Email})", null, ct);

        return await IssueTokensAsync(user, Guid.NewGuid(), ct);
    }

    public async Task<AuthResponse> RefreshTokenAsync(string refreshToken, CancellationToken ct = default)
    {
        var hash = HashToken(refreshToken);
        var existing = await _db.RefreshTokens
            .Include(rt => rt.User).ThenInclude(u => u.UserRoles).ThenInclude(ur => ur.Role)
            .FirstOrDefaultAsync(rt => rt.TokenHash == hash, ct);

        if (existing is null || !existing.User.IsActive)
            throw new DomainException("Invalid or expired refresh token.", 401);

        // Reuse detection: if a revoked token is presented again, revoke the whole family
        if (existing.IsRevoked)
        {
            var familyTokens = await _db.RefreshTokens
                .Where(rt => rt.TokenFamilyId == existing.TokenFamilyId && rt.RevokedAtUtc == null)
                .ToListAsync(ct);
            foreach (var ft in familyTokens)
            {
                ft.RevokedAtUtc = DateTime.UtcNow;
            }
            await _db.SaveChangesAsync(ct);
            throw new DomainException("Refresh token reuse detected. Session revoked.", 401);
        }

        if (existing.IsExpired)
            throw new DomainException("Invalid or expired refresh token.", 401);

        existing.RevokedAtUtc = DateTime.UtcNow;
        var response = await IssueTokensAsync(existing.User, existing.TokenFamilyId, ct);
        existing.ReplacedByTokenHash = HashToken(response.RefreshToken);
        await _db.SaveChangesAsync(ct);

        return response;
    }

    public async Task LogoutAsync(Guid userId, string? refreshToken, CancellationToken ct = default)
    {
        if (!string.IsNullOrWhiteSpace(refreshToken))
        {
            var hash = HashToken(refreshToken);
            var token = await _db.RefreshTokens.FirstOrDefaultAsync(rt => rt.TokenHash == hash && rt.UserId == userId, ct);
            if (token is not null && !token.IsRevoked)
            {
                var familyTokens = await _db.RefreshTokens
                    .Where(rt => rt.TokenFamilyId == token.TokenFamilyId && rt.RevokedAtUtc == null)
                    .ToListAsync(ct);
                foreach (var ft in familyTokens)
                {
                    ft.RevokedAtUtc = DateTime.UtcNow;
                }
                await _db.SaveChangesAsync(ct);
            }
        }
    }

    public async Task<string?> ForgotPasswordAsync(string email, CancellationToken ct = default)
    {
        var normalized = email.Trim().ToLowerInvariant();
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == normalized && u.IsActive, ct);
        if (user is null) return null;

        var rawToken = Convert.ToHexString(RandomNumberGenerator.GetBytes(24));
        _db.PasswordResetTokens.Add(new PasswordResetToken
        {
            UserId = user.Id,
            TokenHash = HashToken(rawToken),
            ExpiresAtUtc = DateTime.UtcNow.AddMinutes(30)
        });
        await _db.SaveChangesAsync(ct);

        _logger.LogInformation("Password reset token generated for user {UserId}", user.Id);
        return _env.IsDevelopment() ? rawToken : null;
    }

    public async Task ResetPasswordAsync(ResetPasswordRequest request, CancellationToken ct = default)
    {
        var normalized = request.Email.Trim().ToLowerInvariant();
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == normalized && u.IsActive, ct)
            ?? throw new DomainException("Invalid reset token or email.", 400);

        var hash = HashToken(request.Token.Trim());
        var resetToken = await _db.PasswordResetTokens
            .FirstOrDefaultAsync(t => t.UserId == user.Id && t.TokenHash == hash, ct);

        if (resetToken is null || !resetToken.IsUsable)
            throw new DomainException("Invalid or expired password reset token.", 400);

        user.PasswordHash = _hasher.HashPassword(user, request.NewPassword);
        user.FailedLoginCount = 0;
        user.LockoutEndUtc = null;
        user.MustChangePassword = false;
        user.UpdatedAtUtc = DateTime.UtcNow;
        resetToken.UsedAtUtc = DateTime.UtcNow;

        // Revoke all active refresh tokens upon password reset
        var activeTokens = await _db.RefreshTokens
            .Where(rt => rt.UserId == user.Id && rt.RevokedAtUtc == null)
            .ToListAsync(ct);
        foreach (var rt in activeTokens)
        {
            rt.RevokedAtUtc = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync(ct);
        if (_audit is not null)
            await _audit.LogAsync(user.Id, "Auth.PasswordReset", nameof(User), user.Id.ToString(), $"Password reset completed ({user.Email})", null, ct);
    }

    public async Task<UserDto> GetCurrentUserAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await _db.Users
            .Include(u => u.UserRoles).ThenInclude(ur => ur.Role)
            .FirstOrDefaultAsync(u => u.Id == userId, ct)
            ?? throw new DomainException("User not found.", 404);

        return MapUser(user);
    }

    private async Task<AuthResponse> IssueTokensAsync(User user, Guid familyId, CancellationToken ct)
    {
        var signingKey = ResolveSigningKey(_config, _env);
        var issuer = _config["Jwt:Issuer"] ?? "DeliveryPro.API";
        var audience = _config["Jwt:Audience"] ?? "DeliveryPro.Clients";
        var expMinutes = int.TryParse(_config["Jwt:AccessTokenExpirationMinutes"], out var m) ? m : 15;
        var refreshDays = int.TryParse(_config["Jwt:RefreshTokenExpirationDays"], out var d) ? d : 7;

        var roles = user.UserRoles.Select(ur => ur.Role.Name).ToList();
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, user.Email),
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Name, user.FullName)
        };
        claims.AddRange(roles.Select(r => new Claim(ClaimTypes.Role, r)));

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(signingKey));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var expiresAt = DateTime.UtcNow.AddMinutes(expMinutes);

        var jwt = new JwtSecurityToken(issuer, audience, claims, expires: expiresAt, signingCredentials: creds);
        var accessToken = new JwtSecurityTokenHandler().WriteToken(jwt);

        var rawRefresh = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));
        _db.RefreshTokens.Add(new RefreshToken
        {
            UserId = user.Id,
            TokenFamilyId = familyId,
            TokenHash = HashToken(rawRefresh),
            ExpiresAtUtc = DateTime.UtcNow.AddDays(refreshDays)
        });
        await _db.SaveChangesAsync(ct);

        return new AuthResponse
        {
            AccessToken = accessToken,
            RefreshToken = rawRefresh,
            ExpiresAtUtc = expiresAt,
            User = MapUser(user)
        };
    }

    public static string ResolveSigningKey(IConfiguration config, IHostEnvironment env)
    {
        var key = config["Jwt:SigningKey"];
        if (!string.IsNullOrWhiteSpace(key) && key.Length >= 32)
            return key;

        if (env.IsDevelopment())
            return "DeliveryPro_Dev_Fallback_SigningKey_ChangeInProd_32Chars!";

        throw new InvalidOperationException("Jwt:SigningKey must be configured with at least 32 characters outside Development.");
    }

    private static string HashToken(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

    private static UserDto MapUser(User user) => new()
    {
        Id = user.Id,
        FullName = user.FullName,
        Email = user.Email,
        PhoneNumber = user.PhoneNumber,
        ProfileImageUrl = user.ProfileImageUrl,
        IsActive = user.IsActive,
        Roles = user.UserRoles.Select(ur => ur.Role.Name).ToList()
    };
}
