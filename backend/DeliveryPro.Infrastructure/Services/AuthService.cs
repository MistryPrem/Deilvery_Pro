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
using Microsoft.IdentityModel.Tokens;

namespace DeliveryPro.Infrastructure.Services;

public class AuthService : IAuthService
{
    private readonly AppDbContext _db;
    private readonly IConfiguration _config;
    private readonly PasswordHasher<User> _hasher = new();

    public AuthService(AppDbContext db, IConfiguration config)
    {
        _db = db;
        _config = config;
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default)
    {
        var user = await _db.Users
            .Include(u => u.UserRoles).ThenInclude(ur => ur.Role)
            .FirstOrDefaultAsync(u => u.Email == request.Email.Trim().ToLowerInvariant(), ct);

        if (user is null || !user.IsActive)
            throw new DomainException("Invalid email or password.", 401);

        var verify = _hasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);
        if (verify == PasswordVerificationResult.Failed)
            throw new DomainException("Invalid email or password.", 401);

        if (!string.IsNullOrWhiteSpace(request.FcmDeviceToken))
        {
            user.FcmDeviceToken = request.FcmDeviceToken;
            await _db.SaveChangesAsync(ct);
        }

        return await IssueTokensAsync(user, ct);
    }

    public async Task<AuthResponse> RefreshTokenAsync(string refreshToken, CancellationToken ct = default)
    {
        var hash = HashToken(refreshToken);
        var existing = await _db.RefreshTokens
            .Include(rt => rt.User).ThenInclude(u => u.UserRoles).ThenInclude(ur => ur.Role)
            .FirstOrDefaultAsync(rt => rt.TokenHash == hash, ct);

        if (existing is null || !existing.IsActive || !existing.User.IsActive)
            throw new DomainException("Invalid or expired refresh token.", 401);

        // Rotate refresh token
        existing.RevokedAtUtc = DateTime.UtcNow;
        var response = await IssueTokensAsync(existing.User, ct);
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
                token.RevokedAtUtc = DateTime.UtcNow;
                await _db.SaveChangesAsync(ct);
            }
        }
    }

    public async Task<UserDto> GetCurrentUserAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await _db.Users
            .Include(u => u.UserRoles).ThenInclude(ur => ur.Role)
            .FirstOrDefaultAsync(u => u.Id == userId, ct)
            ?? throw new DomainException("User not found.", 404);

        return MapUser(user);
    }

    private async Task<AuthResponse> IssueTokensAsync(User user, CancellationToken ct)
    {
        var signingKey = _config["Jwt:SigningKey"] ?? "DeliveryPro_Dev_Fallback_SigningKey_ChangeInProd_32Chars!";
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
