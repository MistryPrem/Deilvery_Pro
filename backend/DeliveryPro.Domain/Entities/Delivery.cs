using System.ComponentModel.DataAnnotations;
using DeliveryPro.Domain.Common;
using DeliveryPro.Domain.Enums;

namespace DeliveryPro.Domain.Entities;

public class Delivery : BaseEntity
{
    public Guid OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public DeliveryStatus Status { get; set; } = DeliveryStatus.Assigned;
    public DateTime ScheduledDateUtc { get; set; }
    public DateTime? PickedUpAtUtc { get; set; }
    public DateTime? CompletedAtUtc { get; set; }
    public string? FailureReason { get; set; }
    public string? Notes { get; set; }
    [Timestamp]
    public byte[]? RowVersion { get; set; }

    public ICollection<DeliveryAssignment> Assignments { get; set; } = new List<DeliveryAssignment>();
    public ICollection<DeliveryStop> Stops { get; set; } = new List<DeliveryStop>();
    public ICollection<DeliveryEvent> Events { get; set; } = new List<DeliveryEvent>();
    public ProofOfDelivery? ProofOfDelivery { get; set; }
}

public class DeliveryAssignment : BaseEntity
{
    public Guid DeliveryId { get; set; }
    public Delivery Delivery { get; set; } = null!;
    public Guid DriverId { get; set; }
    public Driver Driver { get; set; } = null!;
    public Guid VehicleId { get; set; }
    public Vehicle Vehicle { get; set; } = null!;
    public Guid AssignedByUserId { get; set; }
    public bool IsCurrent { get; set; } = true;
    public string? Instructions { get; set; }
}

public class DeliveryStop : BaseEntity
{
    public Guid DeliveryId { get; set; }
    public Delivery Delivery { get; set; } = null!;
    public int SequenceNumber { get; set; }
    public string Address { get; set; } = string.Empty;
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public bool IsCompleted { get; set; }
    public DateTime? ArrivedAtUtc { get; set; }
}

public class DeliveryEvent : BaseEntity
{
    public Guid DeliveryId { get; set; }
    public Delivery Delivery { get; set; } = null!;
    public DeliveryStatus Status { get; set; }
    public string? Notes { get; set; }
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public Guid? RecordedByUserId { get; set; }
    public string? IdempotencyKey { get; set; }
}

public class DriverLocation : BaseEntity
{
    public Guid DriverId { get; set; }
    public Driver Driver { get; set; } = null!;
    public Guid? DeliveryId { get; set; }
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public double? SpeedKmh { get; set; }
    public double? Heading { get; set; }
    public DateTime RecordedAtUtc { get; set; } = DateTime.UtcNow;
}

public class ProofOfDelivery : BaseEntity
{
    public Guid DeliveryId { get; set; }
    public Delivery Delivery { get; set; } = null!;
    public string? PhotoUrl { get; set; }
    public string? SignatureUrl { get; set; }
    public string? RecipientName { get; set; }
    public string? Notes { get; set; }
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public DateTime DeliveredAtUtc { get; set; } = DateTime.UtcNow;
}

public class Notification : BaseEntity
{
    public Guid UserId { get; set; }
    public User User { get; set; } = null!;
    public string Title { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public NotificationType Type { get; set; }
    public bool IsRead { get; set; }
    public Guid? RelatedDeliveryId { get; set; }
}
