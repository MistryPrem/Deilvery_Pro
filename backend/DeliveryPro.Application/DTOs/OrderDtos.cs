using System.ComponentModel.DataAnnotations;
using DeliveryPro.Domain.Enums;

namespace DeliveryPro.Application.DTOs;

public class CustomerDto
{
    public Guid Id { get; set; }
    public Guid? UserId { get; set; }
    public string CompanyName { get; set; } = string.Empty;
    public string ContactName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
    public bool IsActive { get; set; }
}

public class CreateCustomerRequest
{
    [Required, MaxLength(150)]
    public string CompanyName { get; set; } = string.Empty;

    [Required, MaxLength(120)]
    public string ContactName { get; set; } = string.Empty;

    [Required, EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string PhoneNumber { get; set; } = string.Empty;
}

public class OrderDto
{
    public Guid Id { get; set; }
    public string OrderNumber { get; set; } = string.Empty;
    public string TrackingNumber { get; set; } = string.Empty;
    public Guid CustomerId { get; set; }
    public string CustomerName { get; set; } = string.Empty;
    public string PickupAddress { get; set; } = string.Empty;
    public string DeliveryAddress { get; set; } = string.Empty;
    public OrderStatus Status { get; set; }
    public OrderPriority Priority { get; set; }
    public DateTime ExpectedDeliveryDateUtc { get; set; }
    public decimal TotalAmount { get; set; }
    public string? SpecialInstructions { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public List<PackageDto> Packages { get; set; } = new();
}

public class PackageDto
{
    public Guid Id { get; set; }
    public string Barcode { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public decimal WeightKg { get; set; }
    public bool IsFragile { get; set; }
}

public class CreateOrderRequest
{
    [Required]
    public Guid CustomerId { get; set; }

    [Required, MaxLength(300)]
    public string PickupAddress { get; set; } = string.Empty;

    [Required, MaxLength(300)]
    public string DeliveryAddress { get; set; } = string.Empty;

    public OrderPriority Priority { get; set; } = OrderPriority.Normal;

    [Required]
    public DateTime ExpectedDeliveryDateUtc { get; set; }

    public decimal TotalAmount { get; set; }
    public string? SpecialInstructions { get; set; }

    public List<CreatePackageRequest> Packages { get; set; } = new();
}

public class CreatePackageRequest
{
    [Required, MaxLength(100)]
    public string Description { get; set; } = string.Empty;
    public decimal WeightKg { get; set; } = 1.0m;
    public decimal LengthCm { get; set; } = 10m;
    public decimal WidthCm { get; set; } = 10m;
    public decimal HeightCm { get; set; } = 10m;
    public bool IsFragile { get; set; }
}
