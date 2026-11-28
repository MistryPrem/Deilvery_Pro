using System.ComponentModel.DataAnnotations;
using DeliveryPro.Domain.Enums;

namespace DeliveryPro.Application.DTOs;

public class DriverDto
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? PhoneNumber { get; set; }
    public string LicenseNumber { get; set; } = string.Empty;
    public DateTime LicenseExpiryUtc { get; set; }
    public bool IsAvailable { get; set; }
    public bool IsActive { get; set; }
    public Guid? AssignedVehicleId { get; set; }
    public string? AssignedVehicleReg { get; set; }
}

public class CreateDriverRequest
{
    [Required, MaxLength(120)]
    public string FullName { get; set; } = string.Empty;
    [Required, EmailAddress]
    public string Email { get; set; } = string.Empty;
    [Required, MinLength(8)]
    public string Password { get; set; } = string.Empty;
    public string? PhoneNumber { get; set; }
    [Required, MaxLength(50)]
    public string LicenseNumber { get; set; } = string.Empty;
    [Required]
    public DateTime LicenseExpiryUtc { get; set; }
    public Guid? AssignedVehicleId { get; set; }
}

public class VehicleDto
{
    public Guid Id { get; set; }
    public string RegistrationNumber { get; set; } = string.Empty;
    public string Make { get; set; } = string.Empty;
    public string Model { get; set; } = string.Empty;
    public string VehicleType { get; set; } = string.Empty;
    public decimal CapacityKg { get; set; }
    public VehicleStatus Status { get; set; }
    public bool IsActive { get; set; }
}

public class CreateVehicleRequest
{
    [Required, MaxLength(30)]
    public string RegistrationNumber { get; set; } = string.Empty;
    [Required, MaxLength(60)]
    public string Make { get; set; } = string.Empty;
    [Required, MaxLength(60)]
    public string Model { get; set; } = string.Empty;
    [Required, MaxLength(40)]
    public string VehicleType { get; set; } = string.Empty;
    public decimal CapacityKg { get; set; }
}
