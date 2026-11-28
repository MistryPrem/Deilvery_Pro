using DeliveryPro.Application.Interfaces;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace DeliveryPro.Infrastructure.Services;

public class PushNotificationService : IPushNotificationService
{
    private readonly IConfiguration _config;
    private readonly ILogger<PushNotificationService> _logger;

    public PushNotificationService(IConfiguration config, ILogger<PushNotificationService> logger)
    {
        _config = config;
        _logger = logger;
    }

    public Task SendToDeviceAsync(string deviceToken, string title, string body, Dictionary<string, string>? data = null, CancellationToken ct = default)
    {
        var fcmConfig = _config["Firebase:ServiceAccountJson"];
        if (string.IsNullOrWhiteSpace(fcmConfig))
        {
            _logger.LogInformation("FCM not configured; skipping push notification '{Title}' to token.", title);
            return Task.CompletedTask;
        }

        _logger.LogInformation("Sending FCM notification '{Title}' to device.", title);
        return Task.CompletedTask;
    }
}
