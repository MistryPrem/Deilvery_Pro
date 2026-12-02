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
    private readonly ICurrentUserService _currentUser;

    public TrackingController(AppDbContext db, IRealtimeNotifier notifier, ICurrentUserService currentUser)
    {
        _db = db;
        _notifier = notifier;
        _currentUser = currentUser;
    }

    [HttpPost("location")]
    [Authorize(Roles = "DeliveryDriver")]
    public async Task<IActionResult> UpdateLocation([FromBody] LocationUpdateRequest request, CancellationToken ct)
    {
        if (request.Latitude < -90 || request.Latitude > 90 || request.Longitude < -180 || request.Longitude > 180)
            throw new DomainException("Coordinates out of valid range.", 400);

        var driver = await _db.Drivers.Include(d => d.User)
            .FirstOrDefaultAsync(d => d.UserId == _currentUser.UserId, ct)
            ?? throw new DomainException("Driver profile not found.", 403);

        if (request.DeliveryId.HasValue)
        {
            var isAssigned = await _db.DeliveryAssignments.AnyAsync(
                a => a.DeliveryId == request.DeliveryId.Value && a.DriverId == driver.Id && a.IsCurrent, ct);
            if (!isAssigned)
                throw new DomainException("Driver is not assigned to the specified delivery.", 403);
        }

        var now = DateTime.UtcNow;
        var loc = new DriverLocation
        {
            DriverId = driver.Id,
            DeliveryId = request.DeliveryId,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            SpeedKmh = request.SpeedKmh,
            Heading = request.Heading,
            RecordedAtUtc = now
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
        if (!_currentUser.HasAnyRole("SuperAdmin", "Admin", "Dispatcher"))
        {
            var ownDriverId = await _currentUser.GetDriverIdAsync(ct);
            if (ownDriverId != driverId)
                throw new DomainException("Access denied.", 403);
        }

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
        var activeDeliveries = await _db.Deliveries.CountAsync(d => d.Status == DeliveryStatus.ReachedPickup || d.Status == DeliveryStatus.PickedUp || d.Status == DeliveryStatus.InTransit || d.Status == DeliveryStatus.ReachedDestination, ct);
        var completedDeliveries = await _db.Deliveries.CountAsync(d => d.Status == DeliveryStatus.Delivered, ct);
        var failedDeliveries = await _db.Deliveries.CountAsync(d => d.Status == DeliveryStatus.DeliveryFailed || d.Status == DeliveryStatus.CustomerUnavailable || d.Status == DeliveryStatus.AddressIssue || d.Status == DeliveryStatus.PackageDamaged || d.Status == DeliveryStatus.ReturnInitiated || d.Status == DeliveryStatus.Returned, ct);
        var availableDrivers = await _db.Drivers.CountAsync(d => d.IsActive && d.IsAvailable, ct);

        // Derive drivers on delivery from active assignments
        var driversOnDelivery = await _db.DeliveryAssignments
            .Where(a => a.IsCurrent
                        && a.Delivery.Status != DeliveryStatus.Delivered
                        && a.Delivery.Status != DeliveryStatus.DeliveryFailed
                        && a.Delivery.Status != DeliveryStatus.Returned)
            .Select(a => a.DriverId)
            .Distinct()
            .CountAsync(ct);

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

    [HttpGet("deliveries")]
    public async Task<ActionResult<DeliveryAnalyticsDto>> GetDeliveriesReport([FromQuery] int days = 7, CancellationToken ct = default)
    {
        var clampedDays = Math.Clamp(days, 1, 90);
        var sinceUtc = DateTime.UtcNow.Date.AddDays(-(clampedDays - 1));

        var deliveries = await _db.Deliveries.AsNoTracking()
            .Where(d => d.CreatedAtUtc >= sinceUtc)
            .Select(d => new { d.CreatedAtUtc, d.Status })
            .ToListAsync(ct);

        var total = deliveries.Count;
        var completed = deliveries.Count(d => d.Status == DeliveryStatus.Delivered);
        var failed = deliveries.Count(d => d.Status >= DeliveryStatus.DeliveryFailed);
        var rate = (completed + failed) > 0 ? Math.Round(completed * 100.0 / (completed + failed), 1) : 0.0;

        var series = Enumerable.Range(0, clampedDays)
            .Select(offset => sinceUtc.AddDays(offset))
            .Select(day =>
            {
                var next = day.AddDays(1);
                var dayItems = deliveries.Where(d => d.CreatedAtUtc >= day && d.CreatedAtUtc < next).ToList();
                return new DailyDeliveryPointDto
                {
                    Date = day.ToString("yyyy-MM-dd"),
                    Delivered = dayItems.Count(x => x.Status == DeliveryStatus.Delivered),
                    Failed = dayItems.Count(x => x.Status >= DeliveryStatus.DeliveryFailed)
                };
            })
            .ToList();

        return Ok(new DeliveryAnalyticsDto
        {
            TotalDeliveries = total,
            CompletedDeliveries = completed,
            FailedDeliveries = failed,
            SuccessRatePercent = rate,
            DailySeries = series
        });
    }
}
