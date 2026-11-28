using DeliveryPro.Application.DTOs;
using DeliveryPro.Domain.Entities;
using DeliveryPro.Domain.Enums;
using DeliveryPro.Domain.Exceptions;
using DeliveryPro.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DeliveryPro.API.Controllers;

[ApiController]
[Route("api/v1/drivers")]
[Authorize]
public class DriversController : ControllerBase
{
    private readonly AppDbContext _db;
    public DriversController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<DriverDto>>> GetAll(CancellationToken ct)
    {
        var list = await _db.Drivers.Include(d => d.User).Include(d => d.AssignedVehicle).AsNoTracking()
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
        return Ok(list);
    }

    [HttpPost]
    [Authorize(Roles = "SuperAdmin,Admin")]
    public async Task<ActionResult<DriverDto>> Create([FromBody] CreateDriverRequest request, CancellationToken ct)
    {
        var role = await _db.Roles.FirstOrDefaultAsync(r => r.Name == "DeliveryDriver", ct)
            ?? throw new DomainException("DeliveryDriver role not found.", 500);

        var user = new User
        {
            FullName = request.FullName,
            Email = request.Email.Trim().ToLowerInvariant(),
            PhoneNumber = request.PhoneNumber,
            IsActive = true
        };
        user.PasswordHash = new PasswordHasher<User>().HashPassword(user, request.Password);
        user.UserRoles.Add(new Domain.Entities.UserRole { User = user, Role = role });

        var driver = new Driver
        {
            User = user,
            LicenseNumber = request.LicenseNumber,
            LicenseExpiryUtc = request.LicenseExpiryUtc,
            AssignedVehicleId = request.AssignedVehicleId
        };
        _db.Users.Add(user);
        _db.Drivers.Add(driver);
        await _db.SaveChangesAsync(ct);

        return CreatedAtAction(nameof(GetAll), new { id = driver.Id }, new DriverDto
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
        });
    }

    [HttpPatch("{id:guid}/availability")]
    [Authorize(Roles = "SuperAdmin,Admin,Dispatcher,DeliveryDriver")]
    public async Task<IActionResult> SetAvailability(Guid id, [FromBody] bool isAvailable, CancellationToken ct)
    {
        var driver = await _db.Drivers.FirstOrDefaultAsync(d => d.Id == id, ct)
            ?? throw new DomainException("Driver not found.", 404);
        driver.IsAvailable = isAvailable;
        driver.UpdatedAtUtc = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }
}

[ApiController]
[Route("api/v1/vehicles")]
[Authorize]
public class VehiclesController : ControllerBase
{
    private readonly AppDbContext _db;
    public VehiclesController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<VehicleDto>>> GetAll(CancellationToken ct)
    {
        var list = await _db.Vehicles.AsNoTracking()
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
        return Ok(list);
    }

    [HttpPost]
    [Authorize(Roles = "SuperAdmin,Admin")]
    public async Task<ActionResult<VehicleDto>> Create([FromBody] CreateVehicleRequest request, CancellationToken ct)
    {
        var v = new Vehicle
        {
            RegistrationNumber = request.RegistrationNumber.Trim().ToUpperInvariant(),
            Make = request.Make,
            Model = request.Model,
            VehicleType = request.VehicleType,
            CapacityKg = request.CapacityKg
        };
        _db.Vehicles.Add(v);
        await _db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(GetAll), new { id = v.Id }, new VehicleDto
        {
            Id = v.Id,
            RegistrationNumber = v.RegistrationNumber,
            Make = v.Make,
            Model = v.Model,
            VehicleType = v.VehicleType,
            CapacityKg = v.CapacityKg,
            Status = v.Status,
            IsActive = v.IsActive
        });
    }

    [HttpPatch("{id:guid}/status")]
    [Authorize(Roles = "SuperAdmin,Admin,Dispatcher")]
    public async Task<IActionResult> UpdateStatus(Guid id, [FromBody] VehicleStatus status, CancellationToken ct)
    {
        var v = await _db.Vehicles.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Vehicle not found.", 404);
        v.Status = status;
        v.UpdatedAtUtc = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }
}

[ApiController]
[Route("api/v1/customers")]
[Authorize]
public class CustomersController : ControllerBase
{
    private readonly AppDbContext _db;
    public CustomersController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<CustomerDto>>> GetAll(CancellationToken ct)
    {
        var list = await _db.Customers.AsNoTracking()
            .Select(c => new CustomerDto
            {
                Id = c.Id,
                CompanyName = c.CompanyName,
                ContactName = c.ContactName,
                Email = c.Email,
                PhoneNumber = c.PhoneNumber,
                IsActive = c.IsActive
            }).ToListAsync(ct);
        return Ok(list);
    }

    [HttpPost]
    [Authorize(Roles = "SuperAdmin,Admin")]
    public async Task<ActionResult<CustomerDto>> Create([FromBody] CreateCustomerRequest request, CancellationToken ct)
    {
        var c = new Customer
        {
            CompanyName = request.CompanyName,
            ContactName = request.ContactName,
            Email = request.Email,
            PhoneNumber = request.PhoneNumber
        };
        _db.Customers.Add(c);
        await _db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(GetAll), new { id = c.Id }, new CustomerDto
        {
            Id = c.Id,
            CompanyName = c.CompanyName,
            ContactName = c.ContactName,
            Email = c.Email,
            PhoneNumber = c.PhoneNumber,
            IsActive = c.IsActive
        });
    }
}
