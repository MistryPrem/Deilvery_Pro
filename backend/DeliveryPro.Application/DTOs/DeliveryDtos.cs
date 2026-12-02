using System.ComponentModel.DataAnnotations;
using DeliveryPro.Domain.Enums;

namespace DeliveryPro.Application.DTOs;

public class DeliveryDto
{
    public Guid Id { get; set; }
    public Guid OrderId { get; set; }
    public string OrderNumber { get; set; } = string.Empty;
    public string TrackingNumber { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public string? CustomerPhone { get; set; }
    public string PickupAddress { get; set; } = string.Empty;
    public string DeliveryAddress { get; set; } = string.Empty;
    public DeliveryStatus Status { get; set; }
    public DateTime ScheduledDateUtc { get; set; }
    public DateTime? PickedUpAtUtc { get; set; }
    public DateTime? CompletedAtUtc { get; set; }
    public string? FailureReason { get; set; }
    public Guid? DriverId { get; set; }
    public string? DriverName { get; set; }
    public Guid? VehicleId { get; set; }
    public string? VehicleRegistration { get; set; }
}

public class AssignDeliveryRequest
{
    [Required]
    public Guid OrderId { get; set; }
    [Required]
    public Guid DriverId { get; set; }
    [Required]
    public Guid VehicleId { get; set; }
    public DateTime? ScheduledDateUtc { get; set; }
    public string? Instructions { get; set; }
}

public class UpdateDeliveryStatusRequest
{
    [Required]
    public DeliveryStatus Status { get; set; }
    public string? Notes { get; set; }
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public string? IdempotencyKey { get; set; }
}

public class FailDeliveryRequest
{
    [Required]
    public DeliveryStatus FailureStatus { get; set; } = DeliveryStatus.DeliveryFailed;
    [Required, MaxLength(500)]
    public string Reason { get; set; } = string.Empty;
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
}

public class ProofOfDeliveryRequest
{
    public string? PhotoUrl { get; set; }
    public string? SignatureUrl { get; set; }
    public string? RecipientName { get; set; }
    public string? Notes { get; set; }
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
}

public class DeliveryEventDto
{
    public Guid Id { get; set; }
    public DeliveryStatus Status { get; set; }
    public string? Notes { get; set; }
    public DateTime CreatedAtUtc { get; set; }
}

public class LocationUpdateRequest
{
    public Guid? DeliveryId { get; set; }
    [Required]
    public double Latitude { get; set; }
    [Required]
    public double Longitude { get; set; }
    public double? SpeedKmh { get; set; }
    public double? Heading { get; set; }
    public DateTime? RecordedAtUtc { get; set; }
}

public class DriverLocationDto
{
    public Guid DriverId { get; set; }
    public string DriverName { get; set; } = string.Empty;
    public Guid? DeliveryId { get; set; }
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public DateTime RecordedAtUtc { get; set; }
}

public class DashboardReportDto
{
    public int TotalOrders { get; set; }
    public int PendingDeliveries { get; set; }
    public int ActiveDeliveries { get; set; }
    public int CompletedDeliveries { get; set; }
    public int FailedDeliveries { get; set; }
    public int AvailableDrivers { get; set; }
    public int DriversOnDelivery { get; set; }
}

public class ProofOfDeliveryDto
{
    public Guid Id { get; set; }
    public Guid DeliveryId { get; set; }
    public string? PhotoUrl { get; set; }
    public string? SignatureUrl { get; set; }
    public string? RecipientName { get; set; }
    public string? Notes { get; set; }
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public DateTime DeliveredAtUtc { get; set; }
}

public class DailyDeliveryPointDto
{
    public string Date { get; set; } = string.Empty;
    public int Delivered { get; set; }
    public int Failed { get; set; }
}

public class DeliveryAnalyticsDto
{
    public int TotalDeliveries { get; set; }
    public int CompletedDeliveries { get; set; }
    public int FailedDeliveries { get; set; }
    public double SuccessRatePercent { get; set; }
    public IReadOnlyList<DailyDeliveryPointDto> DailySeries { get; set; } = Array.Empty<DailyDeliveryPointDto>();
}
