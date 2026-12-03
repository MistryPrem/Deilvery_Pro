using DeliveryPro.Application.Common;
using DeliveryPro.Application.DTOs;
using DeliveryPro.Domain.Enums;

namespace DeliveryPro.Application.Interfaces;

public interface ICurrentUserService
{
    Guid UserId { get; }
    bool IsAuthenticated { get; }
    bool IsInRole(string role);
    bool HasAnyRole(params string[] roles);
    Task<Guid?> GetDriverIdAsync(CancellationToken ct = default);
    Task<Guid?> GetCustomerIdAsync(CancellationToken ct = default);
}

public interface IAuthService
{
    Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default);
    Task<AuthResponse> RefreshTokenAsync(string refreshToken, CancellationToken ct = default);
    Task LogoutAsync(Guid userId, string? refreshToken, CancellationToken ct = default);
    Task<string?> ForgotPasswordAsync(string email, CancellationToken ct = default);
    Task ResetPasswordAsync(ResetPasswordRequest request, CancellationToken ct = default);
    Task<UserDto> GetCurrentUserAsync(Guid userId, CancellationToken ct = default);
}

public interface IOrderService
{
    Task<PagedResult<OrderDto>> GetOrdersAsync(PaginationQuery query, OrderStatus? status, CancellationToken ct = default);
    Task<OrderDto> GetOrderByIdAsync(Guid id, CancellationToken ct = default);
    Task<OrderDto> CreateOrderAsync(CreateOrderRequest request, CancellationToken ct = default);
    Task UpdateOrderStatusAsync(Guid id, OrderStatus status, CancellationToken ct = default);
}

public interface IDeliveryService
{
    Task<PagedResult<DeliveryDto>> GetDeliveriesAsync(PaginationQuery query, DeliveryStatus? status, Guid? driverId, CancellationToken ct = default);
    Task<DeliveryDto> GetDeliveryByIdAsync(Guid id, CancellationToken ct = default);
    Task<DeliveryDto> AssignDeliveryAsync(AssignDeliveryRequest request, Guid assignedByUserId, CancellationToken ct = default);
    Task<DeliveryDto> UpdateStatusAsync(Guid id, UpdateDeliveryStatusRequest request, Guid userId, CancellationToken ct = default);
    Task<DeliveryDto> FailDeliveryAsync(Guid id, FailDeliveryRequest request, Guid userId, CancellationToken ct = default);
    Task<IReadOnlyList<DeliveryEventDto>> GetHistoryAsync(Guid id, CancellationToken ct = default);
    Task<SuggestedAssignmentDto?> GetSuggestedAssignmentAsync(Guid orderId, CancellationToken ct = default);
    Task SaveProofOfDeliveryAsync(Guid deliveryId, ProofOfDeliveryRequest request, CancellationToken ct = default);
    Task<ProofOfDeliveryDto?> GetProofOfDeliveryAsync(Guid deliveryId, CancellationToken ct = default);
}

public interface IFileStorageService
{
    Task<string> UploadProofImageAsync(Stream fileStream, string fileName, string folder, CancellationToken ct = default);
}

public interface IReportService
{
    Task<DashboardReportDto> GetDashboardAsync(CancellationToken ct = default);
    Task<DeliveryAnalyticsDto> GetDeliveriesReportAsync(int days = 7, CancellationToken ct = default);
    Task<IReadOnlyList<FleetComplianceAlertDto>> GetComplianceAlertsAsync(CancellationToken ct = default);
}

public interface IDriverService
{
    Task<IReadOnlyList<DriverDto>> GetAllAsync(CancellationToken ct = default);
    Task<DriverDto> CreateAsync(CreateDriverRequest request, CancellationToken ct = default);
    Task SetAvailabilityAsync(Guid id, bool isAvailable, CancellationToken ct = default);
}

public interface IVehicleService
{
    Task<IReadOnlyList<VehicleDto>> GetAllAsync(CancellationToken ct = default);
    Task<VehicleDto> CreateAsync(CreateVehicleRequest request, CancellationToken ct = default);
    Task UpdateStatusAsync(Guid id, VehicleStatus status, CancellationToken ct = default);
}

public interface ICustomerService
{
    Task<IReadOnlyList<CustomerDto>> GetAllAsync(CancellationToken ct = default);
    Task<CustomerDto> CreateAsync(CreateCustomerRequest request, CancellationToken ct = default);
    Task<CustomerDto> CreatePortalAccountAsync(Guid customerId, CreateCustomerAccountRequest request, CancellationToken ct = default);
}

public interface ITrackingService
{
    Task RecordLocationAsync(LocationUpdateRequest request, CancellationToken ct = default);
    Task<IReadOnlyList<DriverLocationDto>> GetDriverLocationsAsync(Guid driverId, CancellationToken ct = default);
    Task<IReadOnlyList<DriverLocationDto>> GetLatestActiveLocationsAsync(CancellationToken ct = default);
    Task<PublicTrackingDto?> GetPublicTrackingAsync(string trackingNumber, CancellationToken ct = default);
}

public interface IAuditService
{
    Task LogAsync(Guid? userId, string action, string entityName, string? entityId = null, string? details = null, string? ipAddress = null, CancellationToken ct = default);
    Task<PagedResult<AuditLogDto>> GetLogsAsync(PaginationQuery query, string? action = null, string? entityName = null, CancellationToken ct = default);
}

public interface INotificationService
{
    Task<IReadOnlyList<NotificationDto>> GetMyNotificationsAsync(int limit = 25, CancellationToken ct = default);
    Task MarkAsReadAsync(Guid notificationId, CancellationToken ct = default);
    Task MarkAllAsReadAsync(CancellationToken ct = default);
}

public interface IRealtimeNotifier
{
    Task NotifyDriverLocationAsync(DriverLocationDto location, CancellationToken ct = default);
    Task NotifyDeliveryAssignedAsync(Guid driverUserId, DeliveryDto delivery, CancellationToken ct = default);
    Task NotifyDeliveryStatusChangedAsync(DeliveryDto delivery, CancellationToken ct = default);
}

public interface IPushNotificationService
{
    Task SendToDeviceAsync(string deviceToken, string title, string body, Dictionary<string, string>? data = null, CancellationToken ct = default);
}
