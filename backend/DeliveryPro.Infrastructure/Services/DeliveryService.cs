using DeliveryPro.Application.Common;
using DeliveryPro.Application.DTOs;
using DeliveryPro.Application.Interfaces;
using DeliveryPro.Domain.Entities;
using DeliveryPro.Domain.Enums;
using DeliveryPro.Domain.Exceptions;
using DeliveryPro.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace DeliveryPro.Infrastructure.Services;

public class DeliveryService : IDeliveryService
{
    private readonly AppDbContext _db;
    private readonly IRealtimeNotifier _notifier;
    private readonly ICurrentUserService _currentUser;
    private readonly IPushNotificationService _pushService;
    private readonly IAuditService? _audit;

    public DeliveryService(
        AppDbContext db,
        IRealtimeNotifier notifier,
        ICurrentUserService currentUser,
        IPushNotificationService pushService,
        IAuditService? audit = null)
    {
        _db = db;
        _notifier = notifier;
        _currentUser = currentUser;
        _pushService = pushService;
        _audit = audit;
    }

    public async Task<PagedResult<DeliveryDto>> GetDeliveriesAsync(PaginationQuery query, DeliveryStatus? status, Guid? driverId, CancellationToken ct = default)
    {
        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);

        var q = _db.Deliveries
            .Include(d => d.Order).ThenInclude(o => o.Customer)
            .Include(d => d.Assignments.Where(a => a.IsCurrent)).ThenInclude(a => a.Driver).ThenInclude(dr => dr.User)
            .Include(d => d.Assignments.Where(a => a.IsCurrent)).ThenInclude(a => a.Vehicle)
            .AsNoTracking();

        if (!_currentUser.HasAnyRole("SuperAdmin", "Admin", "Dispatcher"))
        {
            if (_currentUser.IsInRole("DeliveryDriver"))
            {
                var ownDriverId = await _currentUser.GetDriverIdAsync(ct)
                    ?? throw new DomainException("Driver profile not linked.", 403);
                q = q.Where(d => d.Assignments.Any(a => a.IsCurrent && a.DriverId == ownDriverId));
            }
            else if (_currentUser.IsInRole("Customer"))
            {
                var ownCustomerId = await _currentUser.GetCustomerIdAsync(ct)
                    ?? throw new DomainException("Customer profile not linked.", 403);
                q = q.Where(d => d.Order.CustomerId == ownCustomerId);
            }
            else
            {
                throw new DomainException("Access denied.", 403);
            }
        }
        else if (driverId.HasValue)
        {
            q = q.Where(d => d.Assignments.Any(a => a.IsCurrent && a.DriverId == driverId.Value));
        }

        if (status.HasValue) q = q.Where(d => d.Status == status.Value);
        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var s = query.Search.Trim();
            q = q.Where(d => d.Order.OrderNumber.Contains(s)
                             || d.Order.TrackingNumber.Contains(s)
                             || d.Order.Customer.CompanyName.Contains(s));
        }

        var total = await q.CountAsync(ct);
        var items = await q.OrderByDescending(d => d.CreatedAtUtc)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(d => MapDelivery(d))
            .ToListAsync(ct);

        return new PagedResult<DeliveryDto> { Items = items, TotalCount = total, Page = page, PageSize = pageSize };
    }

    public async Task<DeliveryDto> GetDeliveryByIdAsync(Guid id, CancellationToken ct = default)
    {
        var d = await LoadAuthorizedDeliveryAsync(id, includeTracking: false, ct);
        return MapDelivery(d);
    }

    public async Task<DeliveryDto> AssignDeliveryAsync(AssignDeliveryRequest request, Guid assignedByUserId, CancellationToken ct = default)
    {
        await using var tx = _db.Database.IsRelational()
            ? await _db.Database.BeginTransactionAsync(ct)
            : null;

        var order = await _db.Orders.Include(o => o.Packages).FirstOrDefaultAsync(o => o.Id == request.OrderId, ct)
            ?? throw new DomainException("Order not found.", 404);

        if (order.Status == OrderStatus.Cancelled || order.Status == OrderStatus.Delivered)
            throw new DomainException("Cannot assign a cancelled or already delivered order.", 400);

        var driver = await _db.Drivers.Include(d => d.User).FirstOrDefaultAsync(d => d.Id == request.DriverId && d.IsActive, ct)
            ?? throw new DomainException("Driver not found or inactive.", 404);

        if (!driver.IsAvailable)
            throw new DomainException("Selected driver is currently unavailable.", 400);

        if (driver.LicenseExpiryUtc <= DateTime.UtcNow)
            throw new DomainException("Driver license is expired.", 400);

        var vehicle = await _db.Vehicles.FirstOrDefaultAsync(v => v.Id == request.VehicleId && v.IsActive, ct)
            ?? throw new DomainException("Vehicle not found or inactive.", 404);

        if (vehicle.Status != VehicleStatus.Available)
            throw new DomainException("Selected vehicle is not available.", 400);

        var totalWeightKg = order.Packages.Sum(p => p.WeightKg);
        if (vehicle.CapacityKg > 0 && totalWeightKg > vehicle.CapacityKg)
            throw new DomainException($"Order weight ({totalWeightKg} kg) exceeds vehicle capacity ({vehicle.CapacityKg} kg).", 400);

        var existingActive = await _db.Deliveries.AnyAsync(
            d => d.OrderId == request.OrderId && d.Status != DeliveryStatus.DeliveryFailed && d.Status != DeliveryStatus.Returned, ct);
        if (existingActive)
            throw new DomainException("Order already has an active delivery.", 409);

        var delivery = new Delivery
        {
            OrderId = order.Id,
            Status = DeliveryStatus.Assigned,
            ScheduledDateUtc = request.ScheduledDateUtc ?? order.ExpectedDeliveryDateUtc
        };

        delivery.Assignments.Add(new DeliveryAssignment
        {
            DriverId = driver.Id,
            VehicleId = vehicle.Id,
            AssignedByUserId = assignedByUserId,
            Instructions = request.Instructions,
            IsCurrent = true
        });

        delivery.Events.Add(new DeliveryEvent
        {
            Status = DeliveryStatus.Assigned,
            Notes = $"Assigned to {driver.User.FullName} ({vehicle.RegistrationNumber})",
            RecordedByUserId = assignedByUserId
        });

        order.Status = OrderStatus.Assigned;
        vehicle.Status = VehicleStatus.InUse;
        driver.IsAvailable = false;

        _db.Deliveries.Add(delivery);
        _db.Notifications.Add(new Notification
        {
            UserId = driver.UserId,
            Title = "New Delivery Assignment",
            Message = $"Order {order.OrderNumber} assigned using vehicle {vehicle.RegistrationNumber}.",
            Type = NotificationType.NewAssignment,
            RelatedDeliveryId = delivery.Id
        });

        await _db.SaveChangesAsync(ct);
        if (tx is not null) await tx.CommitAsync(ct);

        if (_audit is not null)
        {
            await _audit.LogAsync(assignedByUserId, "Delivery.Assigned", nameof(Delivery), delivery.Id.ToString(),
                $"Order {order.OrderNumber} -> Driver {driver.User.FullName} ({vehicle.RegistrationNumber})", null, ct);
        }

        var dto = await GetDeliveryByIdAsync(delivery.Id, ct);
        await _notifier.NotifyDeliveryAssignedAsync(driver.UserId, dto, ct);
        if (!string.IsNullOrWhiteSpace(driver.User.FcmDeviceToken))
        {
            await _pushService.SendToDeviceAsync(
                driver.User.FcmDeviceToken,
                "New Delivery Assignment",
                $"Order {order.OrderNumber} assigned to you.",
                new Dictionary<string, string> { ["deliveryId"] = delivery.Id.ToString() },
                ct);
        }
        return dto;
    }

    public async Task<DeliveryDto> UpdateStatusAsync(Guid id, UpdateDeliveryStatusRequest request, Guid userId, CancellationToken ct = default)
    {
        if (!string.IsNullOrWhiteSpace(request.IdempotencyKey))
        {
            var duplicate = await _db.DeliveryEvents.AnyAsync(e => e.DeliveryId == id && e.IdempotencyKey == request.IdempotencyKey, ct);
            if (duplicate) return await GetDeliveryByIdAsync(id, ct);
        }

        var delivery = await LoadAuthorizedDeliveryAsync(id, includeTracking: true, ct);
        DeliveryStateMachine.EnsureCanTransition(delivery.Status, request.Status);

        if (request.Status == DeliveryStatus.Delivered)
        {
            var hasPod = await _db.ProofOfDeliveries.AnyAsync(p => p.DeliveryId == id, ct);
            if (!hasPod)
                throw new DomainException("Proof of delivery is required before marking a delivery as Delivered.", 400);
        }

        delivery.Status = request.Status;
        delivery.UpdatedAtUtc = DateTime.UtcNow;

        if (request.Status == DeliveryStatus.PickedUp) delivery.PickedUpAtUtc = DateTime.UtcNow;
        if (request.Status == DeliveryStatus.InTransit) delivery.Order.Status = OrderStatus.InTransit;
        if (request.Status == DeliveryStatus.Delivered)
        {
            delivery.CompletedAtUtc = DateTime.UtcNow;
            delivery.Order.Status = OrderStatus.Delivered;
            await ReleaseResourcesAsync(delivery, ct);
        }
        else if (request.Status == DeliveryStatus.Returned)
        {
            delivery.Order.Status = OrderStatus.Failed;
            await ReleaseResourcesAsync(delivery, ct);
        }

        _db.DeliveryEvents.Add(new DeliveryEvent
        {
            DeliveryId = delivery.Id,
            Status = request.Status,
            Notes = request.Notes,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            RecordedByUserId = userId,
            IdempotencyKey = request.IdempotencyKey
        });

        await _db.SaveChangesAsync(ct);
        if (_audit is not null)
        {
            await _audit.LogAsync(userId, "Delivery.StatusChanged", nameof(Delivery), delivery.Id.ToString(),
                $"Transitioned to {request.Status}", null, ct);
        }
        var dto = await GetDeliveryByIdAsync(id, ct);
        await _notifier.NotifyDeliveryStatusChangedAsync(dto, ct);
        return dto;
    }

    public async Task<DeliveryDto> FailDeliveryAsync(Guid id, FailDeliveryRequest request, Guid userId, CancellationToken ct = default)
    {
        var delivery = await LoadAuthorizedDeliveryAsync(id, includeTracking: true, ct);
        DeliveryStateMachine.EnsureCanTransition(delivery.Status, request.FailureStatus);

        delivery.Status = request.FailureStatus;
        delivery.FailureReason = request.Reason;
        delivery.UpdatedAtUtc = DateTime.UtcNow;
        delivery.Order.Status = OrderStatus.Failed;

        if (request.FailureStatus == DeliveryStatus.DeliveryFailed || request.FailureStatus == DeliveryStatus.Returned)
        {
            await ReleaseResourcesAsync(delivery, ct);
        }

        _db.DeliveryEvents.Add(new DeliveryEvent
        {
            DeliveryId = delivery.Id,
            Status = request.FailureStatus,
            Notes = request.Reason,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            RecordedByUserId = userId
        });

        await _db.SaveChangesAsync(ct);
        if (_audit is not null)
        {
            await _audit.LogAsync(userId, "Delivery.Failed", nameof(Delivery), delivery.Id.ToString(),
                $"{request.FailureStatus}: {request.Reason}", null, ct);
        }
        var dto = await GetDeliveryByIdAsync(id, ct);
        await _notifier.NotifyDeliveryStatusChangedAsync(dto, ct);
        return dto;
    }

    public async Task<IReadOnlyList<DeliveryEventDto>> GetHistoryAsync(Guid id, CancellationToken ct = default)
    {
        await LoadAuthorizedDeliveryAsync(id, includeTracking: false, ct);
        return await _db.DeliveryEvents
            .Where(e => e.DeliveryId == id)
            .OrderBy(e => e.CreatedAtUtc)
            .Select(e => new DeliveryEventDto
            {
                Id = e.Id,
                Status = e.Status,
                Notes = e.Notes,
                CreatedAtUtc = e.CreatedAtUtc
            })
            .ToListAsync(ct);
    }

    public async Task SaveProofOfDeliveryAsync(Guid deliveryId, ProofOfDeliveryRequest request, CancellationToken ct = default)
    {
        await LoadAuthorizedDeliveryAsync(deliveryId, includeTracking: false, ct);

        if (string.IsNullOrWhiteSpace(request.PhotoUrl) && string.IsNullOrWhiteSpace(request.SignatureUrl))
            throw new DomainException("At least a delivery photo or customer signature is required.", 400);

        var pod = await _db.ProofOfDeliveries.FirstOrDefaultAsync(p => p.DeliveryId == deliveryId, ct);
        if (pod is null)
        {
            pod = new ProofOfDelivery { DeliveryId = deliveryId };
            _db.ProofOfDeliveries.Add(pod);
        }

        pod.PhotoUrl = request.PhotoUrl;
        pod.SignatureUrl = request.SignatureUrl;
        pod.RecipientName = request.RecipientName;
        pod.Notes = request.Notes;
        pod.Latitude = request.Latitude;
        pod.Longitude = request.Longitude;
        pod.DeliveredAtUtc = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        if (_audit is not null)
        {
            var actorId = _currentUser.UserId == Guid.Empty ? (Guid?)null : _currentUser.UserId;
            await _audit.LogAsync(actorId, "Delivery.PodUploaded", nameof(Delivery), deliveryId.ToString(),
                $"Recipient: {request.RecipientName ?? "N/A"}", null, ct);
        }
    }

    public async Task<SuggestedAssignmentDto?> GetSuggestedAssignmentAsync(Guid orderId, CancellationToken ct = default)
    {
        var order = await _db.Orders.AsNoTracking()
            .Include(o => o.Packages)
            .FirstOrDefaultAsync(o => o.Id == orderId, ct)
            ?? throw new DomainException("Order not found.", 404);

        var totalWeightKg = order.Packages.Sum(p => p.WeightKg);
        var now = DateTime.UtcNow;

        var drivers = await _db.Drivers.AsNoTracking()
            .Include(d => d.User)
            .Where(d => d.IsActive && d.IsAvailable && d.LicenseExpiryUtc > now)
            .ToListAsync(ct);

        var vehicles = await _db.Vehicles.AsNoTracking()
            .Where(v => v.IsActive && v.Status == VehicleStatus.Available && (v.CapacityKg == 0 || v.CapacityKg >= totalWeightKg))
            .OrderBy(v => v.CapacityKg)
            .ToListAsync(ct);

        if (drivers.Count == 0 || vehicles.Count == 0) return null;

        var matchedPair = drivers
            .Select(d => new
            {
                Driver = d,
                PreferredVehicle = d.AssignedVehicleId.HasValue
                    ? vehicles.FirstOrDefault(v => v.Id == d.AssignedVehicleId.Value)
                    : null
            })
            .FirstOrDefault(x => x.PreferredVehicle is not null);

        var chosenDriver = matchedPair?.Driver ?? drivers[0];
        var chosenVehicle = matchedPair?.PreferredVehicle ?? vehicles[0];

        return new SuggestedAssignmentDto
        {
            OrderId = order.Id,
            DriverId = chosenDriver.Id,
            DriverName = chosenDriver.User.FullName,
            VehicleId = chosenVehicle.Id,
            VehicleRegistration = chosenVehicle.RegistrationNumber,
            VehicleCapacityKg = chosenVehicle.CapacityKg,
            OrderTotalWeightKg = totalWeightKg,
            Reason = matchedPair is not null
                ? $"Paired driver's default vehicle ({chosenVehicle.RegistrationNumber}, {chosenVehicle.CapacityKg} kg capacity)."
                : $"Smallest right-sized available vehicle ({chosenVehicle.CapacityKg} kg) for {totalWeightKg} kg shipment."
        };
    }

    public async Task<ProofOfDeliveryDto?> GetProofOfDeliveryAsync(Guid deliveryId, CancellationToken ct = default)
    {
        await LoadAuthorizedDeliveryAsync(deliveryId, includeTracking: false, ct);
        var pod = await _db.ProofOfDeliveries.AsNoTracking().FirstOrDefaultAsync(p => p.DeliveryId == deliveryId, ct);
        if (pod is null) return null;

        return new ProofOfDeliveryDto
        {
            Id = pod.Id,
            DeliveryId = pod.DeliveryId,
            PhotoUrl = pod.PhotoUrl,
            SignatureUrl = pod.SignatureUrl,
            RecipientName = pod.RecipientName,
            Notes = pod.Notes,
            Latitude = pod.Latitude,
            Longitude = pod.Longitude,
            DeliveredAtUtc = pod.DeliveredAtUtc
        };
    }

    private async Task<Delivery> LoadAuthorizedDeliveryAsync(Guid id, bool includeTracking, CancellationToken ct)
    {
        IQueryable<Delivery> query = _db.Deliveries
            .Include(x => x.Order).ThenInclude(o => o.Customer)
            .Include(x => x.Assignments.Where(a => a.IsCurrent)).ThenInclude(a => a.Driver).ThenInclude(dr => dr.User)
            .Include(x => x.Assignments.Where(a => a.IsCurrent)).ThenInclude(a => a.Vehicle);

        if (!includeTracking) query = query.AsNoTracking();

        var d = await query.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Delivery not found.", 404);

        if (!_currentUser.HasAnyRole("SuperAdmin", "Admin", "Dispatcher"))
        {
            if (_currentUser.IsInRole("DeliveryDriver"))
            {
                var ownDriverId = await _currentUser.GetDriverIdAsync(ct);
                var isAssigned = d.Assignments.Any(a => a.IsCurrent && a.DriverId == ownDriverId);
                if (!isAssigned) throw new DomainException("Access denied.", 403);
            }
            else if (_currentUser.IsInRole("Customer"))
            {
                var ownCustomerId = await _currentUser.GetCustomerIdAsync(ct);
                if (d.Order.CustomerId != ownCustomerId) throw new DomainException("Access denied.", 403);
            }
            else
            {
                throw new DomainException("Access denied.", 403);
            }
        }

        return d;
    }

    private async Task ReleaseResourcesAsync(Delivery delivery, CancellationToken ct)
    {
        var current = delivery.Assignments.FirstOrDefault(a => a.IsCurrent);
        if (current is null) return;

        if (current.Vehicle.Status == VehicleStatus.InUse)
        {
            current.Vehicle.Status = VehicleStatus.Available;
            current.Vehicle.UpdatedAtUtc = DateTime.UtcNow;
        }

        var hasOtherActive = await _db.Deliveries.AnyAsync(
            d => d.Id != delivery.Id
                 && d.Status != DeliveryStatus.Delivered
                 && d.Status != DeliveryStatus.DeliveryFailed
                 && d.Status != DeliveryStatus.Returned
                 && d.Assignments.Any(a => a.IsCurrent && a.DriverId == current.DriverId),
            ct);

        if (!hasOtherActive)
        {
            current.Driver.IsAvailable = true;
            current.Driver.UpdatedAtUtc = DateTime.UtcNow;
        }
    }

    private static DeliveryDto MapDelivery(Delivery d)
    {
        var current = d.Assignments.FirstOrDefault(a => a.IsCurrent);
        return new DeliveryDto
        {
            Id = d.Id,
            OrderId = d.OrderId,
            OrderNumber = d.Order.OrderNumber,
            TrackingNumber = d.Order.TrackingNumber,
            CustomerName = d.Order.Customer.CompanyName,
            CustomerPhone = d.Order.Customer.PhoneNumber,
            PickupAddress = d.Order.PickupAddress,
            DeliveryAddress = d.Order.DeliveryAddress,
            Status = d.Status,
            ScheduledDateUtc = d.ScheduledDateUtc,
            PickedUpAtUtc = d.PickedUpAtUtc,
            CompletedAtUtc = d.CompletedAtUtc,
            FailureReason = d.FailureReason,
            DriverId = current?.DriverId,
            DriverName = current?.Driver.User.FullName,
            VehicleId = current?.VehicleId,
            VehicleRegistration = current?.Vehicle.RegistrationNumber
        };
    }
}
