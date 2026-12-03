using DeliveryPro.Application.Common;
using DeliveryPro.Application.DTOs;
using DeliveryPro.Application.Interfaces;
using DeliveryPro.Domain.Entities;
using DeliveryPro.Domain.Enums;
using DeliveryPro.Domain.Exceptions;
using DeliveryPro.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace DeliveryPro.Infrastructure.Services;

public class OrderService : IOrderService
{
    private readonly AppDbContext _db;
    private readonly ICurrentUserService _currentUser;
    private readonly IAuditService? _audit;

    public OrderService(AppDbContext db, ICurrentUserService currentUser, IAuditService? audit = null)
    {
        _db = db;
        _currentUser = currentUser;
        _audit = audit;
    }

    public async Task<PagedResult<OrderDto>> GetOrdersAsync(PaginationQuery query, OrderStatus? status, CancellationToken ct = default)
    {
        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);

        var q = _db.Orders.Include(o => o.Customer).Include(o => o.Packages).AsNoTracking();

        if (!_currentUser.HasAnyRole("SuperAdmin", "Admin", "Dispatcher"))
        {
            if (_currentUser.IsInRole("Customer"))
            {
                var customerId = await _currentUser.GetCustomerIdAsync(ct)
                    ?? throw new DomainException("Customer profile not linked.", 403);
                q = q.Where(o => o.CustomerId == customerId);
            }
            else if (_currentUser.IsInRole("DeliveryDriver"))
            {
                var driverId = await _currentUser.GetDriverIdAsync(ct)
                    ?? throw new DomainException("Driver profile not linked.", 403);
                q = q.Where(o => o.Deliveries.Any(d => d.Assignments.Any(a => a.IsCurrent && a.DriverId == driverId)));
            }
            else
            {
                throw new DomainException("Access denied.", 403);
            }
        }

        if (status.HasValue)
            q = q.Where(o => o.Status == status.Value);

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var s = query.Search.Trim();
            q = q.Where(o => o.OrderNumber.Contains(s) || o.TrackingNumber.Contains(s) || o.Customer.CompanyName.Contains(s));
        }

        var total = await q.CountAsync(ct);
        var items = await q
            .OrderByDescending(o => o.CreatedAtUtc)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(o => new OrderDto
            {
                Id = o.Id,
                OrderNumber = o.OrderNumber,
                TrackingNumber = o.TrackingNumber,
                CustomerId = o.CustomerId,
                CustomerName = o.Customer.CompanyName,
                PickupAddress = o.PickupAddress,
                DeliveryAddress = o.DeliveryAddress,
                Status = o.Status,
                Priority = o.Priority,
                ExpectedDeliveryDateUtc = o.ExpectedDeliveryDateUtc,
                TotalAmount = o.TotalAmount,
                SpecialInstructions = o.SpecialInstructions,
                CreatedAtUtc = o.CreatedAtUtc,
                Packages = o.Packages.Select(p => new PackageDto
                {
                    Id = p.Id,
                    Barcode = p.Barcode,
                    Description = p.Description,
                    WeightKg = p.WeightKg,
                    IsFragile = p.IsFragile
                }).ToList()
            })
            .ToListAsync(ct);

        return new PagedResult<OrderDto>
        {
            Items = items,
            TotalCount = total,
            Page = page,
            PageSize = pageSize
        };
    }

    public async Task<OrderDto> GetOrderByIdAsync(Guid id, CancellationToken ct = default)
    {
        var o = await _db.Orders
            .Include(x => x.Customer)
            .Include(x => x.Packages)
            .Include(x => x.Deliveries).ThenInclude(d => d.Assignments)
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Order not found.", 404);

        if (!_currentUser.HasAnyRole("SuperAdmin", "Admin", "Dispatcher"))
        {
            if (_currentUser.IsInRole("Customer"))
            {
                var customerId = await _currentUser.GetCustomerIdAsync(ct);
                if (o.CustomerId != customerId) throw new DomainException("Access denied.", 403);
            }
            else if (_currentUser.IsInRole("DeliveryDriver"))
            {
                var driverId = await _currentUser.GetDriverIdAsync(ct);
                var assigned = o.Deliveries.Any(d => d.Assignments.Any(a => a.IsCurrent && a.DriverId == driverId));
                if (!assigned) throw new DomainException("Access denied.", 403);
            }
            else
            {
                throw new DomainException("Access denied.", 403);
            }
        }

        return new OrderDto
        {
            Id = o.Id,
            OrderNumber = o.OrderNumber,
            TrackingNumber = o.TrackingNumber,
            CustomerId = o.CustomerId,
            CustomerName = o.Customer.CompanyName,
            PickupAddress = o.PickupAddress,
            DeliveryAddress = o.DeliveryAddress,
            Status = o.Status,
            Priority = o.Priority,
            ExpectedDeliveryDateUtc = o.ExpectedDeliveryDateUtc,
            TotalAmount = o.TotalAmount,
            SpecialInstructions = o.SpecialInstructions,
            CreatedAtUtc = o.CreatedAtUtc,
            Packages = o.Packages.Select(p => new PackageDto
            {
                Id = p.Id,
                Barcode = p.Barcode,
                Description = p.Description,
                WeightKg = p.WeightKg,
                IsFragile = p.IsFragile
            }).ToList()
        };
    }

    public async Task<OrderDto> CreateOrderAsync(CreateOrderRequest request, CancellationToken ct = default)
    {
        var targetCustomerId = request.CustomerId;
        if (!_currentUser.HasAnyRole("SuperAdmin", "Admin", "Dispatcher"))
        {
            if (!_currentUser.IsInRole("Customer"))
                throw new DomainException("Access denied.", 403);

            var ownCustomerId = await _currentUser.GetCustomerIdAsync(ct)
                ?? throw new DomainException("Customer profile not linked.", 403);
            if (targetCustomerId != Guid.Empty && targetCustomerId != ownCustomerId)
                throw new DomainException("Customers may only create orders for their own account.", 403);
            targetCustomerId = ownCustomerId;
        }

        var customerExists = await _db.Customers.AnyAsync(c => c.Id == targetCustomerId && c.IsActive, ct);
        if (!customerExists)
            throw new DomainException("Customer not found or inactive.", 404);

        var suffix = Guid.NewGuid().ToString("N")[..10].ToUpperInvariant();
        var order = new Order
        {
            OrderNumber = $"ORD-{DateTime.UtcNow:yyyyMMdd}-{suffix}",
            TrackingNumber = $"TRK-DP-{DateTime.UtcNow:yyMMdd}-{suffix[..8]}",
            CustomerId = targetCustomerId,
            PickupAddress = request.PickupAddress,
            DeliveryAddress = request.DeliveryAddress,
            Priority = request.Priority,
            ExpectedDeliveryDateUtc = request.ExpectedDeliveryDateUtc,
            TotalAmount = request.TotalAmount,
            SpecialInstructions = request.SpecialInstructions,
            Status = OrderStatus.Confirmed
        };

        var idx = 1;
        foreach (var pkg in request.Packages)
        {
            order.Packages.Add(new Package
            {
                Barcode = $"PKG-{suffix}-{idx++}",
                Description = pkg.Description,
                WeightKg = pkg.WeightKg,
                LengthCm = pkg.LengthCm,
                WidthCm = pkg.WidthCm,
                HeightCm = pkg.HeightCm,
                IsFragile = pkg.IsFragile
            });
        }

        _db.Orders.Add(order);
        await _db.SaveChangesAsync(ct);
        if (_audit is not null)
        {
            var actorId = _currentUser.UserId == Guid.Empty ? (Guid?)null : _currentUser.UserId;
            await _audit.LogAsync(actorId, "Order.Created", nameof(Order), order.Id.ToString(),
                $"Created {order.OrderNumber} ({order.TrackingNumber})", null, ct);
        }
        return await GetOrderByIdAsync(order.Id, ct);
    }

    public async Task UpdateOrderStatusAsync(Guid id, OrderStatus status, CancellationToken ct = default)
    {
        if (!Enum.IsDefined(status))
            throw new DomainException("Invalid order status value.", 400);

        var order = await _db.Orders
            .Include(o => o.Deliveries).ThenInclude(d => d.Assignments).ThenInclude(a => a.Vehicle)
            .Include(o => o.Deliveries).ThenInclude(d => d.Assignments).ThenInclude(a => a.Driver)
            .FirstOrDefaultAsync(o => o.Id == id, ct)
            ?? throw new DomainException("Order not found.", 404);

        OrderStateMachine.EnsureCanTransition(order.Status, status);
        order.Status = status;
        order.UpdatedAtUtc = DateTime.UtcNow;

        if (status == OrderStatus.Cancelled)
        {
            foreach (var d in order.Deliveries.Where(x => x.Status < DeliveryStatus.Delivered))
            {
                d.Status = DeliveryStatus.DeliveryFailed;
                d.FailureReason = "Order cancelled.";
                d.UpdatedAtUtc = DateTime.UtcNow;
                var current = d.Assignments.FirstOrDefault(a => a.IsCurrent);
                if (current is not null)
                {
                    if (current.Vehicle.Status == VehicleStatus.InUse)
                        current.Vehicle.Status = VehicleStatus.Available;
                    current.Driver.IsAvailable = true;
                }
            }
        }

        await _db.SaveChangesAsync(ct);
        if (_audit is not null)
        {
            var actorId = _currentUser.UserId == Guid.Empty ? (Guid?)null : _currentUser.UserId;
            await _audit.LogAsync(actorId, "Order.StatusChanged", nameof(Order), order.Id.ToString(),
                $"Order {order.OrderNumber} -> {status}", null, ct);
        }
    }
}
