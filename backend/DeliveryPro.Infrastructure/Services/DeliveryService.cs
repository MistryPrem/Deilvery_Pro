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

    public DeliveryService(AppDbContext db, IRealtimeNotifier notifier)
    {
        _db = db;
        _notifier = notifier;
    }

    public async Task<PagedResult<DeliveryDto>> GetDeliveriesAsync(PaginationQuery query, DeliveryStatus? status, Guid? driverId, CancellationToken ct = default)
    {
        var q = _db.Deliveries
            .Include(d => d.Order).ThenInclude(o => o.Customer)
            .Include(d => d.Assignments.Where(a => a.IsCurrent)).ThenInclude(a => a.Driver).ThenInclude(dr => dr.User)
            .Include(d => d.Assignments.Where(a => a.IsCurrent)).ThenInclude(a => a.Vehicle)
            .AsNoTracking();

        if (status.HasValue) q = q.Where(d => d.Status == status.Value);
        if (driverId.HasValue) q = q.Where(d => d.Assignments.Any(a => a.IsCurrent && a.DriverId == driverId.Value));

        var total = await q.CountAsync(ct);
        var items = await q.OrderByDescending(d => d.CreatedAtUtc)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(d => MapDelivery(d))
            .ToListAsync(ct);

        return new PagedResult<DeliveryDto> { Items = items, TotalCount = total, Page = query.Page, PageSize = query.PageSize };
    }

    public async Task<DeliveryDto> GetDeliveryByIdAsync(Guid id, CancellationToken ct = default)
    {
        var d = await _db.Deliveries
            .Include(x => x.Order).ThenInclude(o => o.Customer)
            .Include(x => x.Assignments.Where(a => a.IsCurrent)).ThenInclude(a => a.Driver).ThenInclude(dr => dr.User)
            .Include(x => x.Assignments.Where(a => a.IsCurrent)).ThenInclude(a => a.Vehicle)
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Delivery not found.", 404);

        return MapDelivery(d);
    }

    public async Task<DeliveryDto> AssignDeliveryAsync(AssignDeliveryRequest request, Guid assignedByUserId, CancellationToken ct = default)
    {
        var order = await _db.Orders.FirstOrDefaultAsync(o => o.Id == request.OrderId, ct)
            ?? throw new DomainException("Order not found.", 404);

        var driver = await _db.Drivers.Include(d => d.User).FirstOrDefaultAsync(d => d.Id == request.DriverId && d.IsActive, ct)
            ?? throw new DomainException("Driver not found or inactive.", 404);

        var vehicle = await _db.Vehicles.FirstOrDefaultAsync(v => v.Id == request.VehicleId && v.IsActive, ct)
            ?? throw new DomainException("Vehicle not found or inactive.", 404);

        if (vehicle.Status != VehicleStatus.Available)
            throw new DomainException("Selected vehicle is not available.", 400);

        var existingActive = await _db.Deliveries.AnyAsync(d => d.OrderId == request.OrderId && d.Status != DeliveryStatus.DeliveryFailed && d.Status != DeliveryStatus.Returned, ct);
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

        _db.Deliveries.Add(delivery);
        await _db.SaveChangesAsync(ct);

        var dto = await GetDeliveryByIdAsync(delivery.Id, ct);
        await _notifier.NotifyDeliveryAssignedAsync(driver.UserId, dto, ct);
        return dto;
    }

    public async Task<DeliveryDto> UpdateStatusAsync(Guid id, UpdateDeliveryStatusRequest request, Guid userId, CancellationToken ct = default)
    {
        if (!string.IsNullOrWhiteSpace(request.IdempotencyKey))
        {
            var duplicate = await _db.DeliveryEvents.AnyAsync(e => e.DeliveryId == id && e.IdempotencyKey == request.IdempotencyKey, ct);
            if (duplicate) return await GetDeliveryByIdAsync(id, ct);
        }

        var delivery = await _db.Deliveries.Include(d => d.Order).FirstOrDefaultAsync(d => d.Id == id, ct)
            ?? throw new DomainException("Delivery not found.", 404);

        DeliveryStateMachine.EnsureCanTransition(delivery.Status, request.Status);

        delivery.Status = request.Status;
        delivery.UpdatedAtUtc = DateTime.UtcNow;

        if (request.Status == DeliveryStatus.PickedUp) delivery.PickedUpAtUtc = DateTime.UtcNow;
        if (request.Status == DeliveryStatus.InTransit) delivery.Order.Status = OrderStatus.InTransit;
        if (request.Status == DeliveryStatus.Delivered)
        {
            delivery.CompletedAtUtc = DateTime.UtcNow;
            delivery.Order.Status = OrderStatus.Delivered;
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
        var dto = await GetDeliveryByIdAsync(id, ct);
        await _notifier.NotifyDeliveryStatusChangedAsync(dto, ct);
        return dto;
    }

    public async Task<DeliveryDto> FailDeliveryAsync(Guid id, FailDeliveryRequest request, Guid userId, CancellationToken ct = default)
    {
        var delivery = await _db.Deliveries.Include(d => d.Order).FirstOrDefaultAsync(d => d.Id == id, ct)
            ?? throw new DomainException("Delivery not found.", 404);

        DeliveryStateMachine.EnsureCanTransition(delivery.Status, request.FailureStatus);

        delivery.Status = request.FailureStatus;
        delivery.FailureReason = request.Reason;
        delivery.UpdatedAtUtc = DateTime.UtcNow;
        delivery.Order.Status = OrderStatus.Failed;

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
        var dto = await GetDeliveryByIdAsync(id, ct);
        await _notifier.NotifyDeliveryStatusChangedAsync(dto, ct);
        return dto;
    }

    public async Task<IReadOnlyList<DeliveryEventDto>> GetHistoryAsync(Guid id, CancellationToken ct = default)
    {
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
        var delivery = await _db.Deliveries.FirstOrDefaultAsync(d => d.Id == deliveryId, ct)
            ?? throw new DomainException("Delivery not found.", 404);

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
