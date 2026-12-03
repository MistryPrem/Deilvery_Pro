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
    private readonly IFileStorageService _fileStorage;

    public DeliveriesController(IDeliveryService deliveryService, IFileStorageService fileStorage)
    {
        _deliveryService = deliveryService;
        _fileStorage = fileStorage;
    }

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

    [HttpGet("orders/{orderId:guid}/suggested-assignment")]
    [Authorize(Roles = "SuperAdmin,Admin,Dispatcher")]
    public async Task<ActionResult<SuggestedAssignmentDto>> GetSuggestedAssignment(Guid orderId, CancellationToken ct)
    {
        var suggestion = await _deliveryService.GetSuggestedAssignmentAsync(orderId, ct);
        return suggestion is null ? NotFound(new { message = "No matching available driver and vehicle found." }) : Ok(suggestion);
    }

    [HttpGet("{id:guid}/proof")]
    public async Task<ActionResult<ProofOfDeliveryDto>> GetProof(Guid id, CancellationToken ct)
    {
        var pod = await _deliveryService.GetProofOfDeliveryAsync(id, ct);
        return pod is null ? NotFound() : Ok(pod);
    }

    [HttpPost("{id:guid}/proof")]
    [Authorize(Roles = "DeliveryDriver,Admin,SuperAdmin")]
    public async Task<IActionResult> SaveProof(Guid id, [FromBody] ProofOfDeliveryRequest request, CancellationToken ct)
    {
        await _deliveryService.SaveProofOfDeliveryAsync(id, request, ct);
        return NoContent();
    }

    [HttpPost("{id:guid}/proof/upload")]
    [Authorize(Roles = "DeliveryDriver,Admin,SuperAdmin")]
    [RequestSizeLimit(6 * 1024 * 1024)]
    public async Task<IActionResult> UploadProofImage(Guid id, IFormFile file, CancellationToken ct)
    {
        // Verify authorization on this delivery before uploading
        await _deliveryService.GetDeliveryByIdAsync(id, ct);
        await using var stream = file.OpenReadStream();
        var url = await _fileStorage.UploadProofImageAsync(stream, file.FileName, $"deliverypro/pod/{id}", ct);
        return Ok(new { url });
    }
}
