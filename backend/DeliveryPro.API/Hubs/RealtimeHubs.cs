using System.Security.Claims;
using DeliveryPro.Application.DTOs;
using DeliveryPro.Application.Interfaces;
using DeliveryPro.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace DeliveryPro.API.Hubs;

[Authorize]
public class TrackingHub : Hub
{
    private const string DispatchersGroup = "role-dispatchers";
    private readonly AppDbContext _db;

    public TrackingHub(AppDbContext db) => _db = db;

    public override async Task OnConnectedAsync()
    {
        var user = Context.User;
        if (user is not null && (user.IsInRole("SuperAdmin") || user.IsInRole("Admin") || user.IsInRole("Dispatcher")))
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, DispatchersGroup);
        }
        await base.OnConnectedAsync();
    }

    public async Task JoinDeliveryGroup(Guid deliveryId)
    {
        var user = Context.User;
        if (user is null) throw new HubException("Unauthorized.");

        if (user.IsInRole("SuperAdmin") || user.IsInRole("Admin") || user.IsInRole("Dispatcher"))
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"delivery-{deliveryId}");
            return;
        }

        var userIdRaw = user.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(userIdRaw, out var userId))
            throw new HubException("Unauthorized.");

        var isParticipant = await _db.Deliveries.AsNoTracking()
            .AnyAsync(d => d.Id == deliveryId &&
                           (d.Order.Customer.UserId == userId ||
                            d.Assignments.Any(a => a.IsCurrent && a.Driver.UserId == userId)));

        if (!isParticipant)
            throw new HubException("Access denied to this delivery tracking channel.");

        await Groups.AddToGroupAsync(Context.ConnectionId, $"delivery-{deliveryId}");
    }
}

[Authorize]
public class NotificationHub : Hub
{
}

public class SignalRNotifier : IRealtimeNotifier
{
    private const string DispatchersGroup = "role-dispatchers";
    private readonly IHubContext<TrackingHub> _trackingHub;
    private readonly IHubContext<NotificationHub> _notificationHub;

    public SignalRNotifier(IHubContext<TrackingHub> trackingHub, IHubContext<NotificationHub> notificationHub)
    {
        _trackingHub = trackingHub;
        _notificationHub = notificationHub;
    }

    public async Task NotifyDriverLocationAsync(DriverLocationDto location, CancellationToken ct = default)
    {
        await _trackingHub.Clients.Group(DispatchersGroup).SendAsync("DriverLocationUpdated", location, ct);
        if (location.DeliveryId.HasValue)
        {
            await _trackingHub.Clients.Group($"delivery-{location.DeliveryId.Value}")
                .SendAsync("DriverLocationUpdated", location, ct);
        }
    }

    public Task NotifyDeliveryAssignedAsync(Guid driverUserId, DeliveryDto delivery, CancellationToken ct = default) =>
        _notificationHub.Clients.User(driverUserId.ToString()).SendAsync("DeliveryAssigned", delivery, ct);

    public async Task NotifyDeliveryStatusChangedAsync(DeliveryDto delivery, CancellationToken ct = default)
    {
        await _trackingHub.Clients.Group(DispatchersGroup).SendAsync("DeliveryStatusChanged", delivery, ct);
        await _trackingHub.Clients.Group($"delivery-{delivery.Id}").SendAsync("DeliveryStatusChanged", delivery, ct);
    }
}
