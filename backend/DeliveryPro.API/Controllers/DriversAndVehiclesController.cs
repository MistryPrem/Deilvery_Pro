using DeliveryPro.Application.DTOs;
using DeliveryPro.Application.Interfaces;
using DeliveryPro.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DeliveryPro.API.Controllers;

[ApiController]
[Route("api/v1/drivers")]
[Authorize]
public class DriversController : ControllerBase
{
    private readonly IDriverService _driverService;
    public DriversController(IDriverService driverService) => _driverService = driverService;

    [HttpGet]
    [Authorize(Roles = "SuperAdmin,Admin,Dispatcher")]
    public async Task<ActionResult<IReadOnlyList<DriverDto>>> GetAll(CancellationToken ct)
        => Ok(await _driverService.GetAllAsync(ct));

    [HttpPost]
    [Authorize(Roles = "SuperAdmin,Admin")]
    public async Task<ActionResult<DriverDto>> Create([FromBody] CreateDriverRequest request, CancellationToken ct)
    {
        var created = await _driverService.CreateAsync(request, ct);
        return CreatedAtAction(nameof(GetAll), new { id = created.Id }, created);
    }

    [HttpPatch("{id:guid}/availability")]
    [Authorize(Roles = "SuperAdmin,Admin,Dispatcher,DeliveryDriver")]
    public async Task<IActionResult> SetAvailability(Guid id, [FromBody] bool isAvailable, CancellationToken ct)
    {
        await _driverService.SetAvailabilityAsync(id, isAvailable, ct);
        return NoContent();
    }
}

[ApiController]
[Route("api/v1/vehicles")]
[Authorize(Roles = "SuperAdmin,Admin,Dispatcher")]
public class VehiclesController : ControllerBase
{
    private readonly IVehicleService _vehicleService;
    public VehiclesController(IVehicleService vehicleService) => _vehicleService = vehicleService;

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<VehicleDto>>> GetAll(CancellationToken ct)
        => Ok(await _vehicleService.GetAllAsync(ct));

    [HttpPost]
    [Authorize(Roles = "SuperAdmin,Admin")]
    public async Task<ActionResult<VehicleDto>> Create([FromBody] CreateVehicleRequest request, CancellationToken ct)
    {
        var created = await _vehicleService.CreateAsync(request, ct);
        return CreatedAtAction(nameof(GetAll), new { id = created.Id }, created);
    }

    [HttpPatch("{id:guid}/status")]
    public async Task<IActionResult> UpdateStatus(Guid id, [FromBody] VehicleStatus status, CancellationToken ct)
    {
        await _vehicleService.UpdateStatusAsync(id, status, ct);
        return NoContent();
    }
}

[ApiController]
[Route("api/v1/customers")]
[Authorize(Roles = "SuperAdmin,Admin,Dispatcher")]
public class CustomersController : ControllerBase
{
    private readonly ICustomerService _customerService;
    public CustomersController(ICustomerService customerService) => _customerService = customerService;

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<CustomerDto>>> GetAll(CancellationToken ct)
        => Ok(await _customerService.GetAllAsync(ct));

    [HttpPost]
    [Authorize(Roles = "SuperAdmin,Admin")]
    public async Task<ActionResult<CustomerDto>> Create([FromBody] CreateCustomerRequest request, CancellationToken ct)
    {
        var created = await _customerService.CreateAsync(request, ct);
        return CreatedAtAction(nameof(GetAll), new { id = created.Id }, created);
    }

    [HttpPost("{id:guid}/account")]
    [Authorize(Roles = "SuperAdmin,Admin")]
    public async Task<ActionResult<CustomerDto>> CreatePortalAccount(Guid id, [FromBody] CreateCustomerAccountRequest request, CancellationToken ct)
        => Ok(await _customerService.CreatePortalAccountAsync(id, request, ct));
}
