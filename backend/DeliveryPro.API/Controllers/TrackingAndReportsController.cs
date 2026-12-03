using DeliveryPro.Application.DTOs;
using DeliveryPro.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DeliveryPro.API.Controllers;

[ApiController]
[Route("api/v1/tracking")]
[Authorize]
public class TrackingController : ControllerBase
{
    private readonly ITrackingService _trackingService;
    public TrackingController(ITrackingService trackingService) => _trackingService = trackingService;

    [HttpPost("location")]
    [Authorize(Roles = "DeliveryDriver")]
    public async Task<IActionResult> UpdateLocation([FromBody] LocationUpdateRequest request, CancellationToken ct)
    {
        await _trackingService.RecordLocationAsync(request, ct);
        return NoContent();
    }

    [HttpGet("drivers/{driverId:guid}")]
    public async Task<ActionResult<IReadOnlyList<DriverLocationDto>>> GetDriverLocations(Guid driverId, CancellationToken ct)
        => Ok(await _trackingService.GetDriverLocationsAsync(driverId, ct));

    [HttpGet("active")]
    [Authorize(Roles = "SuperAdmin,Admin,Dispatcher")]
    public async Task<ActionResult<IReadOnlyList<DriverLocationDto>>> GetLatestActiveLocations(CancellationToken ct)
        => Ok(await _trackingService.GetLatestActiveLocationsAsync(ct));
}

[ApiController]
[Route("api/v1/reports")]
[Authorize(Roles = "SuperAdmin,Admin,Dispatcher")]
public class ReportsController : ControllerBase
{
    private readonly IReportService _reportService;
    public ReportsController(IReportService reportService) => _reportService = reportService;

    [HttpGet("dashboard")]
    public async Task<ActionResult<DashboardReportDto>> GetDashboard(CancellationToken ct)
        => Ok(await _reportService.GetDashboardAsync(ct));

    [HttpGet("deliveries")]
    public async Task<ActionResult<DeliveryAnalyticsDto>> GetDeliveriesReport([FromQuery] int days = 7, CancellationToken ct = default)
        => Ok(await _reportService.GetDeliveriesReportAsync(days, ct));

    [HttpGet("compliance-alerts")]
    public async Task<ActionResult<IReadOnlyList<FleetComplianceAlertDto>>> GetComplianceAlerts(CancellationToken ct = default)
        => Ok(await _reportService.GetComplianceAlertsAsync(ct));
}
