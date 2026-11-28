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

    public OrderService(AppDbContext db) => _db = db;

    public async Task<PagedResult<OrderDto>> GetOrdersAsync(PaginationQuery query, OrderStatus? status, CancellationToken ct = default)
    {
        var q = _db.Orders.Include(o => o.Customer).Include(o => o.Packages).AsNoTracking();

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
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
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
            Page = query.Page,
            PageSize = query.PageSize
        };
    }

    public async Task<OrderDto> GetOrderByIdAsync(Guid id, CancellationToken ct = default)
    {
        var o = await _db.Orders.Include(x => x.Customer).Include(x => x.Packages).AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Order not found.", 404);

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
        var customerExists = await _db.Customers.AnyAsync(c => c.Id == request.CustomerId && c.IsActive, ct);
        if (!customerExists)
            throw new DomainException("Customer not found or inactive.", 404);

        var suffix = Guid.NewGuid().ToString("N")[..6].ToUpperInvariant();
        var order = new Order
        {
            OrderNumber = $"ORD-{DateTime.UtcNow:yyyyMMdd}-{suffix}",
            TrackingNumber = $"TRK-DP-{suffix}",
            CustomerId = request.CustomerId,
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
        return await GetOrderByIdAsync(order.Id, ct);
    }

    public async Task UpdateOrderStatusAsync(Guid id, OrderStatus status, CancellationToken ct = default)
    {
        var order = await _db.Orders.FirstOrDefaultAsync(o => o.Id == id, ct)
            ?? throw new DomainException("Order not found.", 404);
        order.Status = status;
        order.UpdatedAtUtc = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
    }
}
