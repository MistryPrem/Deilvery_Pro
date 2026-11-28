using System.Security.Claims;
using DeliveryPro.Application.Common;
using DeliveryPro.Application.DTOs;
using DeliveryPro.Application.Interfaces;
using DeliveryPro.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DeliveryPro.API.Controllers;

[ApiController]
[Route("api/v1/deliveries")]
[Authorize]
public class DeliveriesController : ControllerBase
{
    private readonly IDeliveryService _deliveryService;

    public DeliveriesController(IDeliveryService deliveryService) => _deliveryService = deliveryService;

    [HttpGet]
    public async Task<ActionResult<PagedResult<DeliveryDto>>> GetDeliveries(
        [FromQuery] PaginationQuery query,
        [FromQuery] DeliveryStatus? status,
        [FromQuery] Guid? driverId,
        CancellationToken ct)
        => Ok(await _deliveryService.GetDeliveriesAsync(query, status, driverId, ct));

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<DeliveryDto>> GetDelivery(Guid id, CancellationToken ct)
        => Ok(await _deliveryService.GetDeliveryByIdAsync(id, ct));

    [HttpPost("assign")]
    [Authorize(Roles = "SuperAdmin,Admin,Dispatcher")]
    public async Task<ActionResult<DeliveryDto>> Assign([FromBody] AssignDeliveryRequest request, CancellationToken ct)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var created = await _deliveryService.AssignDeliveryAsync(request, userId, ct);
        return CreatedAtAction(nameof(GetDelivery), new { id = created.Id }, created);
    }

    [HttpPatch("{id:guid}/status")]
    [Authorize(Roles = "SuperAdmin,Admin,Dispatcher,DeliveryDriver")]
    public async Task<ActionResult<DeliveryDto>> UpdateStatus(Guid id, [FromBody] UpdateDeliveryStatusRequest request, CancellationToken ct)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        return Ok(await _deliveryService.UpdateStatusAsync(id, request, userId, ct));
    }

    [HttpPost("{id:guid}/fail")]
    [Authorize(Roles = "SuperAdmin,Admin,Dispatcher,DeliveryDriver")]
    public async Task<ActionResult<DeliveryDto>> Fail(Guid id, [FromBody] FailDeliveryRequest request, CancellationToken ct)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        return Ok(await _deliveryService.FailDeliveryAsync(id, request, userId, ct));
    }

    [HttpGet("{id:guid}/history")]
    public async Task<ActionResult<IReadOnlyList<DeliveryEventDto>>> History(Guid id, CancellationToken ct)
        => Ok(await _deliveryService.GetHistoryAsync(id, ct));

    [HttpPost("{id:guid}/proof")]
    [Authorize(Roles = "DeliveryDriver,Admin,SuperAdmin")]
    public async Task<IActionResult> SaveProof(Guid id, [FromBody] ProofOfDeliveryRequest request, CancellationToken ct)
    {
        await _deliveryService.SaveProofOfDeliveryAsync(id, request, ct);
        return NoContent();
    }
}
