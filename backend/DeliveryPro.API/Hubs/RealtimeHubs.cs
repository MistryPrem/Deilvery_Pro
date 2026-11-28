using DeliveryPro.Application.DTOs;
using DeliveryPro.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace DeliveryPro.API.Hubs;

[Authorize]
public class TrackingHub : Hub
{
    public async Task JoinDeliveryGroup(string deliveryId) =>
        await Groups.AddToGroupAsync(Context.ConnectionId, $"delivery-{deliveryId}");
}

[Authorize]
public class NotificationHub : Hub
{
}

public class SignalRNotifier : IRealtimeNotifier
{
    private readonly IHubContext<TrackingHub> _trackingHub;
    private readonly IHubContext<NotificationHub> _notificationHub;

    public SignalRNotifier(IHubContext<TrackingHub> trackingHub, IHubContext<NotificationHub> notificationHub)
    {
        _trackingHub = trackingHub;
        _notificationHub = notificationHub;
    }

    public Task NotifyDriverLocationAsync(DriverLocationDto location, CancellationToken ct = default) =>
        _trackingHub.Clients.All.SendAsync("DriverLocationUpdated", location, ct);

    public Task NotifyDeliveryAssignedAsync(Guid driverUserId, DeliveryDto delivery, CancellationToken ct = default) =>
        _notificationHub.Clients.User(driverUserId.ToString()).SendAsync("DeliveryAssigned", delivery, ct);

    public Task NotifyDeliveryStatusChangedAsync(DeliveryDto delivery, CancellationToken ct = default) =>
        _notificationHub.Clients.All.SendAsync("DeliveryStatusChanged", delivery, ct);
}
