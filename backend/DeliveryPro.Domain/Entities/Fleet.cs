using System.ComponentModel.DataAnnotations;
using DeliveryPro.Domain.Common;
using DeliveryPro.Domain.Enums;

namespace DeliveryPro.Domain.Entities;

public class Driver : BaseEntity
{
    public Guid UserId { get; set; }
    public User User { get; set; } = null!;
    public string LicenseNumber { get; set; } = string.Empty;
    public DateTime LicenseExpiryUtc { get; set; }
    public bool IsAvailable { get; set; } = true;
    public bool IsActive { get; set; } = true;
    public Guid? AssignedVehicleId { get; set; }
    public Vehicle? AssignedVehicle { get; set; }
    [Timestamp]
    public byte[]? RowVersion { get; set; }

    public ICollection<DeliveryAssignment> Assignments { get; set; } = new List<DeliveryAssignment>();
    public ICollection<DriverLocation> Locations { get; set; } = new List<DriverLocation>();
}

public class Vehicle : BaseEntity
{
    public string RegistrationNumber { get; set; } = string.Empty;
    public string Make { get; set; } = string.Empty;
    public string Model { get; set; } = string.Empty;
    public string VehicleType { get; set; } = string.Empty;
    public decimal CapacityKg { get; set; }
    public VehicleStatus Status { get; set; } = VehicleStatus.Available;
    public bool IsActive { get; set; } = true;
    [Timestamp]
    public byte[]? RowVersion { get; set; }

    public ICollection<Driver> AssignedDrivers { get; set; } = new List<Driver>();
}
