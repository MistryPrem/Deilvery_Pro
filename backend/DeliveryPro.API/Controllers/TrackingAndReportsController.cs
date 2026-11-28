using System.Security.Claims;
using DeliveryPro.Application.DTOs;
using DeliveryPro.Application.Interfaces;
using DeliveryPro.Domain.Entities;
using DeliveryPro.Domain.Enums;
using DeliveryPro.Domain.Exceptions;
using DeliveryPro.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DeliveryPro.API.Controllers;

[ApiController]
[Route("api/v1/tracking")]
[Authorize]
public class TrackingController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IRealtimeNotifier _notifier;

    public TrackingController(AppDbContext db, IRealtimeNotifier notifier)
    {
        _db = db;
        _notifier = notifier;
    }

    [HttpPost("location")]
    [Authorize(Roles = "DeliveryDriver")]
    public async Task<IActionResult> UpdateLocation([FromBody] LocationUpdateRequest request, CancellationToken ct)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var driver = await _db.Drivers.Include(d => d.User).FirstOrDefaultAsync(d => d.UserId == userId, ct)
            ?? throw new DomainException("Driver profile not found.", 403);

        var loc = new DriverLocation
        {
            DriverId = driver.Id,
            DeliveryId = request.DeliveryId,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            SpeedKmh = request.SpeedKmh,
            Heading = request.Heading,
            RecordedAtUtc = request.RecordedAtUtc ?? DateTime.UtcNow
        };
        _db.DriverLocations.Add(loc);
        await _db.SaveChangesAsync(ct);

        await _notifier.NotifyDriverLocationAsync(new DriverLocationDto
        {
            DriverId = driver.Id,
            DriverName = driver.User.FullName,
            DeliveryId = loc.DeliveryId,
            Latitude = loc.Latitude,
            Longitude = loc.Longitude,
            RecordedAtUtc = loc.RecordedAtUtc
        }, ct);

        return NoContent();
    }

    [HttpGet("drivers/{driverId:guid}")]
    public async Task<ActionResult<IReadOnlyList<DriverLocationDto>>> GetDriverLocations(Guid driverId, CancellationToken ct)
    {
        var list = await _db.DriverLocations
            .Include(l => l.Driver).ThenInclude(d => d.User)
            .Where(l => l.DriverId == driverId)
            .OrderByDescending(l => l.RecordedAtUtc)
            .Take(50)
            .Select(l => new DriverLocationDto
            {
                DriverId = l.DriverId,
                DriverName = l.Driver.User.FullName,
                DeliveryId = l.DeliveryId,
                Latitude = l.Latitude,
                Longitude = l.Longitude,
                RecordedAtUtc = l.RecordedAtUtc
            }).ToListAsync(ct);
        return Ok(list);
    }
}

[ApiController]
[Route("api/v1/reports")]
[Authorize(Roles = "SuperAdmin,Admin,Dispatcher")]
public class ReportsController : ControllerBase
{
    private readonly AppDbContext _db;
    public ReportsController(AppDbContext db) => _db = db;

    [HttpGet("dashboard")]
    public async Task<ActionResult<DashboardReportDto>> GetDashboard(CancellationToken ct)
    {
        var totalOrders = await _db.Orders.CountAsync(ct);
        var pendingDeliveries = await _db.Deliveries.CountAsync(d => d.Status == DeliveryStatus.Assigned || d.Status == DeliveryStatus.Accepted, ct);
        var activeDeliveries = await _db.Deliveries.CountAsync(d => d.Status == DeliveryStatus.PickedUp || d.Status == DeliveryStatus.InTransit || d.Status == DeliveryStatus.ReachedDestination, ct);
        var completedDeliveries = await _db.Deliveries.CountAsync(d => d.Status == DeliveryStatus.Delivered, ct);
        var failedDeliveries = await _db.Deliveries.CountAsync(d => d.Status == DeliveryStatus.DeliveryFailed || d.Status == DeliveryStatus.CustomerUnavailable || d.Status == DeliveryStatus.AddressIssue || d.Status == DeliveryStatus.PackageDamaged, ct);
        var availableDrivers = await _db.Drivers.CountAsync(d => d.IsActive && d.IsAvailable, ct);
        var driversOnDelivery = await _db.Drivers.CountAsync(d => d.IsActive && !d.IsAvailable, ct);

        return Ok(new DashboardReportDto
        {
            TotalOrders = totalOrders,
            PendingDeliveries = pendingDeliveries,
            ActiveDeliveries = activeDeliveries,
            CompletedDeliveries = completedDeliveries,
            FailedDeliveries = failedDeliveries,
            AvailableDrivers = availableDrivers,
            DriversOnDelivery = driversOnDelivery
        });
    }
}
