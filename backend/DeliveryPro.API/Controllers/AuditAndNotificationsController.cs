using DeliveryPro.Application.Common;
using DeliveryPro.Application.DTOs;
using DeliveryPro.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace DeliveryPro.API.Controllers;

[ApiController]
[Route("api/v1/audit-logs")]
[Authorize(Roles = "SuperAdmin,Admin")]
public class AuditLogsController : ControllerBase
{
    private readonly IAuditService _auditService;
    public AuditLogsController(IAuditService auditService) => _auditService = auditService;

    [HttpGet]
    public async Task<ActionResult<PagedResult<AuditLogDto>>> GetLogs(
        [FromQuery] PaginationQuery query,
        [FromQuery] string? action = null,
        [FromQuery] string? entityName = null,
        CancellationToken ct = default)
        => Ok(await _auditService.GetLogsAsync(query, action, entityName, ct));
}

[ApiController]
[Route("api/v1/notifications")]
[Authorize]
public class NotificationsController : ControllerBase
{
    private readonly INotificationService _notificationService;
    public NotificationsController(INotificationService notificationService) => _notificationService = notificationService;

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<NotificationDto>>> GetMyNotifications([FromQuery] int limit = 25, CancellationToken ct = default)
        => Ok(await _notificationService.GetMyNotificationsAsync(limit, ct));

    [HttpPost("{id:guid}/read")]
    public async Task<IActionResult> MarkAsRead(Guid id, CancellationToken ct = default)
    {
        await _notificationService.MarkAsReadAsync(id, ct);
        return NoContent();
    }

    [HttpPost("read-all")]
    public async Task<IActionResult> MarkAllAsRead(CancellationToken ct = default)
    {
        await _notificationService.MarkAllAsReadAsync(ct);
        return NoContent();
    }
}

[ApiController]
[Route("api/v1/public/track")]
[AllowAnonymous]
[EnableRateLimiting("public-track")]
public class PublicTrackingController : ControllerBase
{
    private readonly ITrackingService _trackingService;
    public PublicTrackingController(ITrackingService trackingService) => _trackingService = trackingService;

    [HttpGet("{trackingNumber}")]
    public async Task<ActionResult<PublicTrackingDto>> Track(string trackingNumber, CancellationToken ct = default)
    {
        var result = await _trackingService.GetPublicTrackingAsync(trackingNumber, ct);
        return result is null ? NotFound(new { message = "Tracking number not found." }) : Ok(result);
    }
}
