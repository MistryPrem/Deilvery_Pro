using DeliveryPro.Application.DTOs;
using DeliveryPro.Application.Interfaces;
using DeliveryPro.Domain.Entities;
using DeliveryPro.Domain.Enums;
using DeliveryPro.Domain.Exceptions;
using DeliveryPro.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace DeliveryPro.Infrastructure.Services;

public class DriverService : IDriverService
{
    private readonly AppDbContext _db;
    private readonly ICurrentUserService _currentUser;

    public DriverService(AppDbContext db, ICurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public async Task<IReadOnlyList<DriverDto>> GetAllAsync(CancellationToken ct = default)
    {
        return await _db.Drivers.Include(d => d.User).Include(d => d.AssignedVehicle).AsNoTracking()
            .Select(d => new DriverDto
            {
                Id = d.Id,
                UserId = d.UserId,
                FullName = d.User.FullName,
                Email = d.User.Email,
                PhoneNumber = d.User.PhoneNumber,
                LicenseNumber = d.LicenseNumber,
                LicenseExpiryUtc = d.LicenseExpiryUtc,
                IsAvailable = d.IsAvailable,
                IsActive = d.IsActive,
                AssignedVehicleId = d.AssignedVehicleId,
                AssignedVehicleReg = d.AssignedVehicle != null ? d.AssignedVehicle.RegistrationNumber : null
            }).ToListAsync(ct);
    }

    public async Task<DriverDto> CreateAsync(CreateDriverRequest request, CancellationToken ct = default)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var license = request.LicenseNumber.Trim().ToUpperInvariant();

        if (await _db.Users.AnyAsync(u => u.Email == email, ct))
            throw new DomainException("A user with this email already exists.", 409);
        if (await _db.Drivers.AnyAsync(d => d.LicenseNumber == license, ct))
            throw new DomainException("A driver with this license number already exists.", 409);

        var role = await _db.Roles.FirstOrDefaultAsync(r => r.Name == "DeliveryDriver", ct)
            ?? throw new DomainException("DeliveryDriver role not found.", 500);

        var user = new User
        {
            FullName = request.FullName.Trim(),
            Email = email,
            PhoneNumber = request.PhoneNumber,
            IsActive = true,
            MustChangePassword = true
        };
        user.PasswordHash = new PasswordHasher<User>().HashPassword(user, request.Password);
        user.UserRoles.Add(new Domain.Entities.UserRole { User = user, Role = role });

        var driver = new Driver
        {
            User = user,
            LicenseNumber = license,
            LicenseExpiryUtc = request.LicenseExpiryUtc,
            AssignedVehicleId = request.AssignedVehicleId
        };
        _db.Users.Add(user);
        _db.Drivers.Add(driver);
        await _db.SaveChangesAsync(ct);

        return new DriverDto
        {
            Id = driver.Id,
            UserId = user.Id,
            FullName = user.FullName,
            Email = user.Email,
            PhoneNumber = user.PhoneNumber,
            LicenseNumber = driver.LicenseNumber,
            LicenseExpiryUtc = driver.LicenseExpiryUtc,
            IsAvailable = driver.IsAvailable,
            IsActive = driver.IsActive,
            AssignedVehicleId = driver.AssignedVehicleId
        };
    }

    public async Task SetAvailabilityAsync(Guid id, bool isAvailable, CancellationToken ct = default)
    {
        if (_currentUser.IsInRole("DeliveryDriver") && !_currentUser.HasAnyRole("SuperAdmin", "Admin", "Dispatcher"))
        {
            var ownDriverId = await _currentUser.GetDriverIdAsync(ct);
            if (ownDriverId != id)
                throw new DomainException("Drivers may only update their own availability.", 403);
        }

        var driver = await _db.Drivers.FirstOrDefaultAsync(d => d.Id == id, ct)
            ?? throw new DomainException("Driver not found.", 404);
        driver.IsAvailable = isAvailable;
        driver.UpdatedAtUtc = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
    }
}

public class VehicleService : IVehicleService
{
    private readonly AppDbContext _db;
    public VehicleService(AppDbContext db) => _db = db;

    public async Task<IReadOnlyList<VehicleDto>> GetAllAsync(CancellationToken ct = default)
    {
        return await _db.Vehicles.AsNoTracking()
            .Select(v => new VehicleDto
            {
                Id = v.Id,
                RegistrationNumber = v.RegistrationNumber,
                Make = v.Make,
                Model = v.Model,
                VehicleType = v.VehicleType,
                CapacityKg = v.CapacityKg,
                Status = v.Status,
                IsActive = v.IsActive
            }).ToListAsync(ct);
    }

    public async Task<VehicleDto> CreateAsync(CreateVehicleRequest request, CancellationToken ct = default)
    {
        var reg = request.RegistrationNumber.Trim().ToUpperInvariant();
        if (await _db.Vehicles.AnyAsync(v => v.RegistrationNumber == reg, ct))
            throw new DomainException("A vehicle with this registration number already exists.", 409);

        var v = new Vehicle
        {
            RegistrationNumber = reg,
            Make = request.Make.Trim(),
            Model = request.Model.Trim(),
            VehicleType = request.VehicleType.Trim(),
            CapacityKg = request.CapacityKg
        };
        _db.Vehicles.Add(v);
        await _db.SaveChangesAsync(ct);

        return new VehicleDto
        {
            Id = v.Id,
            RegistrationNumber = v.RegistrationNumber,
            Make = v.Make,
            Model = v.Model,
            VehicleType = v.VehicleType,
            CapacityKg = v.CapacityKg,
            Status = v.Status,
            IsActive = v.IsActive
        };
    }

    public async Task UpdateStatusAsync(Guid id, VehicleStatus status, CancellationToken ct = default)
    {
        if (!Enum.IsDefined(status))
            throw new DomainException("Invalid vehicle status value.", 400);

        var v = await _db.Vehicles.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Vehicle not found.", 404);
        v.Status = status;
        v.UpdatedAtUtc = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
    }
}

public class CustomerService : ICustomerService
{
    private readonly AppDbContext _db;
    public CustomerService(AppDbContext db) => _db = db;

    public async Task<IReadOnlyList<CustomerDto>> GetAllAsync(CancellationToken ct = default)
    {
        return await _db.Customers.AsNoTracking()
            .Select(c => new CustomerDto
            {
                Id = c.Id,
                CompanyName = c.CompanyName,
                ContactName = c.ContactName,
                Email = c.Email,
                PhoneNumber = c.PhoneNumber,
                IsActive = c.IsActive
            }).ToListAsync(ct);
    }

    public async Task<CustomerDto> CreateAsync(CreateCustomerRequest request, CancellationToken ct = default)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        if (await _db.Customers.AnyAsync(c => c.Email == email, ct))
            throw new DomainException("A customer with this email already exists.", 409);

        var c = new Customer
        {
            CompanyName = request.CompanyName.Trim(),
            ContactName = request.ContactName.Trim(),
            Email = email,
            PhoneNumber = request.PhoneNumber.Trim()
        };
        _db.Customers.Add(c);
        await _db.SaveChangesAsync(ct);

        return new CustomerDto
        {
            Id = c.Id,
            CompanyName = c.CompanyName,
            ContactName = c.ContactName,
            Email = c.Email,
            PhoneNumber = c.PhoneNumber,
            IsActive = c.IsActive
        };
    }
}

public class TrackingService : ITrackingService
{
    private readonly AppDbContext _db;
    private readonly IRealtimeNotifier _notifier;
    private readonly ICurrentUserService _currentUser;

    public TrackingService(AppDbContext db, IRealtimeNotifier notifier, ICurrentUserService currentUser)
    {
        _db = db;
        _notifier = notifier;
        _currentUser = currentUser;
    }

    public async Task RecordLocationAsync(LocationUpdateRequest request, CancellationToken ct = default)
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

        var loc = new DriverLocation
        {
            DriverId = driver.Id,
            DeliveryId = request.DeliveryId,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            SpeedKmh = request.SpeedKmh,
            Heading = request.Heading,
            RecordedAtUtc = DateTime.UtcNow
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
    }

    public async Task<IReadOnlyList<DriverLocationDto>> GetDriverLocationsAsync(Guid driverId, CancellationToken ct = default)
    {
        if (!_currentUser.HasAnyRole("SuperAdmin", "Admin", "Dispatcher"))
        {
            var ownDriverId = await _currentUser.GetDriverIdAsync(ct);
            if (ownDriverId != driverId)
                throw new DomainException("Access denied.", 403);
        }

        return await _db.DriverLocations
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
    }

    public async Task<IReadOnlyList<DriverLocationDto>> GetLatestActiveLocationsAsync(CancellationToken ct = default)
    {
        var recentCutoff = DateTime.UtcNow.AddHours(-12);
        var recent = await _db.DriverLocations
            .Include(l => l.Driver).ThenInclude(d => d.User)
            .Where(l => l.RecordedAtUtc >= recentCutoff)
            .OrderByDescending(l => l.RecordedAtUtc)
            .Take(200)
            .Select(l => new DriverLocationDto
            {
                DriverId = l.DriverId,
                DriverName = l.Driver.User.FullName,
                DeliveryId = l.DeliveryId,
                Latitude = l.Latitude,
                Longitude = l.Longitude,
                RecordedAtUtc = l.RecordedAtUtc
            })
            .ToListAsync(ct);

        return recent
            .GroupBy(l => l.DriverId)
            .Select(g => g.First())
            .ToList();
    }
}

public class ReportService : IReportService
{
    private readonly AppDbContext _db;
    public ReportService(AppDbContext db) => _db = db;

    public async Task<DashboardReportDto> GetDashboardAsync(CancellationToken ct = default)
    {
        var totalOrders = await _db.Orders.CountAsync(ct);
        var deliveryCounts = await _db.Deliveries
            .GroupBy(d => d.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(ct);

        int CountStatuses(params DeliveryStatus[] statuses) =>
            deliveryCounts.Where(x => statuses.Contains(x.Status)).Sum(x => x.Count);

        var availableDrivers = await _db.Drivers.CountAsync(d => d.IsActive && d.IsAvailable, ct);
        var driversOnDelivery = await _db.DeliveryAssignments
            .Where(a => a.IsCurrent
                        && a.Delivery.Status != DeliveryStatus.Delivered
                        && a.Delivery.Status != DeliveryStatus.DeliveryFailed
                        && a.Delivery.Status != DeliveryStatus.Returned)
            .Select(a => a.DriverId)
            .Distinct()
            .CountAsync(ct);

        return new DashboardReportDto
        {
            TotalOrders = totalOrders,
            PendingDeliveries = CountStatuses(DeliveryStatus.Assigned, DeliveryStatus.Accepted),
            ActiveDeliveries = CountStatuses(DeliveryStatus.ReachedPickup, DeliveryStatus.PickedUp, DeliveryStatus.InTransit, DeliveryStatus.ReachedDestination),
            CompletedDeliveries = CountStatuses(DeliveryStatus.Delivered),
            FailedDeliveries = CountStatuses(DeliveryStatus.DeliveryFailed, DeliveryStatus.CustomerUnavailable, DeliveryStatus.AddressIssue, DeliveryStatus.PackageDamaged, DeliveryStatus.ReturnInitiated, DeliveryStatus.Returned),
            AvailableDrivers = availableDrivers,
            DriversOnDelivery = driversOnDelivery
        };
    }

    public async Task<DeliveryAnalyticsDto> GetDeliveriesReportAsync(int days = 7, CancellationToken ct = default)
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

        return new DeliveryAnalyticsDto
        {
            TotalDeliveries = total,
            CompletedDeliveries = completed,
            FailedDeliveries = failed,
            SuccessRatePercent = rate,
            DailySeries = series
        };
    }
}
