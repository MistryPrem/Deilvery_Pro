using System.Security.Claims;
using DeliveryPro.Application.Interfaces;
using DeliveryPro.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace DeliveryPro.API.Services;

public class CurrentUserService : ICurrentUserService
{
    private readonly IHttpContextAccessor _httpContextAccessor;
    private readonly AppDbContext _db;

    public CurrentUserService(IHttpContextAccessor httpContextAccessor, AppDbContext db)
    {
        _httpContextAccessor = httpContextAccessor;
        _db = db;
    }

    private ClaimsPrincipal? Principal => _httpContextAccessor.HttpContext?.User;

    public bool IsAuthenticated => Principal?.Identity?.IsAuthenticated == true;

    public Guid UserId
    {
        get
        {
            var raw = Principal?.FindFirstValue(ClaimTypes.NameIdentifier);
            return Guid.TryParse(raw, out var id) ? id : Guid.Empty;
        }
    }

    public bool IsInRole(string role) => Principal?.IsInRole(role) == true;

    public bool HasAnyRole(params string[] roles) => roles.Any(IsInRole);

    public async Task<Guid?> GetDriverIdAsync(CancellationToken ct = default)
    {
        if (UserId == Guid.Empty) return null;
        return await _db.Drivers.AsNoTracking()
            .Where(d => d.UserId == UserId)
            .Select(d => (Guid?)d.Id)
            .FirstOrDefaultAsync(ct);
    }

    public async Task<Guid?> GetCustomerIdAsync(CancellationToken ct = default)
    {
        if (UserId == Guid.Empty) return null;
        return await _db.Customers.AsNoTracking()
            .Where(c => c.UserId == UserId)
            .Select(c => (Guid?)c.Id)
            .FirstOrDefaultAsync(ct);
    }
}
