using Xunit;
using DeliveryPro.Application.Common;
using DeliveryPro.Application.DTOs;
using DeliveryPro.Application.Interfaces;
using DeliveryPro.Domain.Entities;
using DeliveryPro.Domain.Enums;
using DeliveryPro.Domain.Exceptions;
using DeliveryPro.Infrastructure.Persistence;
using DeliveryPro.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging.Abstractions;

namespace DeliveryPro.Tests;

internal sealed class FakeCurrentUserService : ICurrentUserService
{
    private readonly Guid? _driverId;
    private readonly Guid? _customerId;
    private readonly string[] _roles;

    public FakeCurrentUserService(Guid userId, string[] roles, Guid? driverId = null, Guid? customerId = null)
    {
        UserId = userId;
        _roles = roles;
        _driverId = driverId;
        _customerId = customerId;
    }

    public Guid UserId { get; }
    public bool IsAuthenticated => UserId != Guid.Empty;
    public bool IsInRole(string role) => _roles.Contains(role);
    public bool HasAnyRole(params string[] roles) => roles.Any(IsInRole);
    public Task<Guid?> GetDriverIdAsync(CancellationToken ct = default) => Task.FromResult(_driverId);
    public Task<Guid?> GetCustomerIdAsync(CancellationToken ct = default) => Task.FromResult(_customerId);
}

internal sealed class NoopRealtimeNotifier : IRealtimeNotifier
{
    public Task NotifyDriverLocationAsync(DriverLocationDto location, CancellationToken ct = default) => Task.CompletedTask;
    public Task NotifyDeliveryAssignedAsync(Guid driverUserId, DeliveryDto delivery, CancellationToken ct = default) => Task.CompletedTask;
    public Task NotifyDeliveryStatusChangedAsync(DeliveryDto delivery, CancellationToken ct = default) => Task.CompletedTask;
}

internal sealed class NoopPushNotificationService : IPushNotificationService
{
    public Task SendToDeviceAsync(string deviceToken, string title, string body, Dictionary<string, string>? data = null, CancellationToken ct = default)
        => Task.CompletedTask;
}

internal sealed class FakeHostEnv : IHostEnvironment
{
    public string EnvironmentName { get; set; } = Environments.Development;
    public string ApplicationName { get; set; } = "DeliveryPro.Tests";
    public string ContentRootPath { get; set; } = AppContext.BaseDirectory;
    public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
}

public class DeliveryStateMachineTests
{
    [Fact]
    public void ValidTransitions_ShouldSucceed()
    {
        Assert.True(DeliveryStateMachine.CanTransition(DeliveryStatus.Assigned, DeliveryStatus.Accepted));
        Assert.True(DeliveryStateMachine.CanTransition(DeliveryStatus.Accepted, DeliveryStatus.ReachedPickup));
        Assert.True(DeliveryStateMachine.CanTransition(DeliveryStatus.ReachedPickup, DeliveryStatus.PickedUp));
        Assert.True(DeliveryStateMachine.CanTransition(DeliveryStatus.PickedUp, DeliveryStatus.InTransit));
        Assert.True(DeliveryStateMachine.CanTransition(DeliveryStatus.InTransit, DeliveryStatus.ReachedDestination));
        Assert.True(DeliveryStateMachine.CanTransition(DeliveryStatus.ReachedDestination, DeliveryStatus.Delivered));
    }

    [Fact]
    public void InvalidTransition_ShouldThrowDomainException()
    {
        Assert.Throws<DomainException>(() =>
            DeliveryStateMachine.EnsureCanTransition(DeliveryStatus.Assigned, DeliveryStatus.Delivered));
    }

    [Fact]
    public async Task OrderService_CreateAndListOrders_EnforcesCustomerScoping()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        await using var db = new AppDbContext(options);
        var cust1 = new Customer { CompanyName = "Corp 1", ContactName = "Jane", Email = "jane@c1.com", PhoneNumber = "555-0100" };
        var cust2 = new Customer { CompanyName = "Corp 2", ContactName = "Bob", Email = "bob@c2.com", PhoneNumber = "555-0200" };
        db.Customers.AddRange(cust1, cust2);
        await db.SaveChangesAsync();

        var customerUser = new FakeCurrentUserService(Guid.NewGuid(), new[] { "Customer" }, customerId: cust1.Id);
        var service = new OrderService(db, customerUser);

        var created = await service.CreateOrderAsync(new CreateOrderRequest
        {
            CustomerId = cust1.Id,
            PickupAddress = "100 Main St",
            DeliveryAddress = "200 Oak Ave",
            ExpectedDeliveryDateUtc = DateTime.UtcNow.AddDays(1),
            TotalAmount = 99.50m,
            Packages = new List<CreatePackageRequest> { new() { Description = "Box 1", WeightKg = 2.5m } }
        });

        Assert.NotNull(created);
        Assert.StartsWith("ORD-", created.OrderNumber);
        Assert.Single(created.Packages);

        await Assert.ThrowsAsync<DomainException>(() => service.CreateOrderAsync(new CreateOrderRequest
        {
            CustomerId = cust2.Id,
            PickupAddress = "100 Main St",
            DeliveryAddress = "200 Oak Ave",
            ExpectedDeliveryDateUtc = DateTime.UtcNow.AddDays(1)
        }));
    }

    [Fact]
    public async Task DeliveryService_RequiresPodAndReleasesVehicleAndDriverOnDelivered()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        await using var db = new AppDbContext(options);
        await DbSeeder.SeedAsync(db);

        var order = await db.Orders.FirstAsync();
        var driver = await db.Drivers.Include(d => d.User).FirstAsync();
        var vehicle = await db.Vehicles.FirstAsync();
        var adminUser = await db.Users.FirstAsync(u => u.Email == "admin@deliverypro.dev");

        var adminCtx = new FakeCurrentUserService(adminUser.Id, new[] { "Admin" });
        var adminService = new DeliveryService(db, new NoopRealtimeNotifier(), adminCtx, new NoopPushNotificationService());

        var delivery = await adminService.AssignDeliveryAsync(new AssignDeliveryRequest
        {
            OrderId = order.Id,
            DriverId = driver.Id,
            VehicleId = vehicle.Id
        }, adminUser.Id);

        Assert.Equal(VehicleStatus.InUse, (await db.Vehicles.FindAsync(vehicle.Id))!.Status);
        Assert.False((await db.Drivers.FindAsync(driver.Id))!.IsAvailable);

        // Unauthorized driver cannot update this delivery
        var otherDriverSvc = new DeliveryService(db, new NoopRealtimeNotifier(),
            new FakeCurrentUserService(Guid.NewGuid(), new[] { "DeliveryDriver" }, driverId: Guid.NewGuid()),
            new NoopPushNotificationService());
        await Assert.ThrowsAsync<DomainException>(() => otherDriverSvc.UpdateStatusAsync(delivery.Id,
            new UpdateDeliveryStatusRequest { Status = DeliveryStatus.Accepted }, Guid.NewGuid()));

        var driverCtx = new FakeCurrentUserService(driver.UserId, new[] { "DeliveryDriver" }, driverId: driver.Id);
        var driverSvc = new DeliveryService(db, new NoopRealtimeNotifier(), driverCtx, new NoopPushNotificationService());

        await driverSvc.UpdateStatusAsync(delivery.Id, new UpdateDeliveryStatusRequest { Status = DeliveryStatus.Accepted }, driver.UserId);
        await driverSvc.UpdateStatusAsync(delivery.Id, new UpdateDeliveryStatusRequest { Status = DeliveryStatus.ReachedPickup }, driver.UserId);
        await driverSvc.UpdateStatusAsync(delivery.Id, new UpdateDeliveryStatusRequest { Status = DeliveryStatus.PickedUp }, driver.UserId);
        await driverSvc.UpdateStatusAsync(delivery.Id, new UpdateDeliveryStatusRequest { Status = DeliveryStatus.InTransit }, driver.UserId);
        await driverSvc.UpdateStatusAsync(delivery.Id, new UpdateDeliveryStatusRequest { Status = DeliveryStatus.ReachedDestination }, driver.UserId);

        // Must fail without POD
        await Assert.ThrowsAsync<DomainException>(() => driverSvc.UpdateStatusAsync(
            delivery.Id, new UpdateDeliveryStatusRequest { Status = DeliveryStatus.Delivered }, driver.UserId));

        // Save POD then complete
        await driverSvc.SaveProofOfDeliveryAsync(delivery.Id, new ProofOfDeliveryRequest
        {
            RecipientName = "Taylor Kim",
            PhotoUrl = "https://res.cloudinary.com/test/image/upload/pod.jpg"
        });
        var completed = await driverSvc.UpdateStatusAsync(
            delivery.Id, new UpdateDeliveryStatusRequest { Status = DeliveryStatus.Delivered }, driver.UserId);

        Assert.Equal(DeliveryStatus.Delivered, completed.Status);
        Assert.Equal(VehicleStatus.Available, (await db.Vehicles.FindAsync(vehicle.Id))!.Status);
        Assert.True((await db.Drivers.FindAsync(driver.Id))!.IsAvailable);
    }

    [Fact]
    public async Task AuthService_RefreshReuseRevokesFamilyAndPasswordResetWorks()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        await using var db = new AppDbContext(options);
        await DbSeeder.SeedAsync(db);

        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Jwt:SigningKey"] = "Test_Signing_Key_For_Unit_Tests_32_Chars_Long!",
            ["Jwt:Issuer"] = "DeliveryPro.API",
            ["Jwt:Audience"] = "DeliveryPro.Clients"
        }).Build();

        var auth = new AuthService(db, config, new FakeHostEnv(), NullLogger<AuthService>.Instance);
        var login = await auth.LoginAsync(new LoginRequest { Email = "driver@deliverypro.dev", Password = "Demo@12345!" });
        var rotated = await auth.RefreshTokenAsync(login.RefreshToken);

        // Reusing old refresh token must fail and revoke the whole family
        await Assert.ThrowsAsync<DomainException>(() => auth.RefreshTokenAsync(login.RefreshToken));
        await Assert.ThrowsAsync<DomainException>(() => auth.RefreshTokenAsync(rotated.RefreshToken));

        // Forgot & Reset password flow
        var resetToken = await auth.ForgotPasswordAsync("driver@deliverypro.dev");
        Assert.False(string.IsNullOrWhiteSpace(resetToken));
        await auth.ResetPasswordAsync(new ResetPasswordRequest
        {
            Email = "driver@deliverypro.dev",
            Token = resetToken!,
            NewPassword = "NewStrongPassword!99"
        });

        var loginNew = await auth.LoginAsync(new LoginRequest { Email = "driver@deliverypro.dev", Password = "NewStrongPassword!99" });
        Assert.False(string.IsNullOrWhiteSpace(loginNew.AccessToken));
    }

    [Fact]
    public async Task OrderStateMachine_And_ReportService_WorkAsExpected()
    {
        Assert.Throws<DomainException>(() => OrderStateMachine.EnsureCanTransition(OrderStatus.Delivered, OrderStatus.Cancelled));

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        await using var db = new AppDbContext(options);
        await DbSeeder.SeedAsync(db);

        var reportSvc = new ReportService(db);
        var dashboard = await reportSvc.GetDashboardAsync();
        Assert.Equal(1, dashboard.TotalOrders);
        Assert.Equal(1, dashboard.AvailableDrivers);

        var analytics = await reportSvc.GetDeliveriesReportAsync(7);
        Assert.Equal(7, analytics.DailySeries.Count);
    }

    [Fact]
    public async Task Phase3_PublicTracking_Audit_Notifications_And_Suggestions_Work()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        await using var db = new AppDbContext(options);
        await DbSeeder.SeedAsync(db);

        var adminUser = await db.Users.FirstAsync(u => u.Email == "admin@deliverypro.dev");
        var driver = await db.Drivers.Include(d => d.User).FirstAsync();
        var order = await db.Orders.FirstAsync();

        var trackingSvc = new TrackingService(db, new NoopRealtimeNotifier(), new FakeCurrentUserService(driver.UserId, new[] { "DeliveryDriver" }, driverId: driver.Id));
        var publicRes = await trackingSvc.GetPublicTrackingAsync(order.TrackingNumber);
        Assert.NotNull(publicRes);
        Assert.Equal(order.TrackingNumber, publicRes!.TrackingNumber);
        Assert.DoesNotContain(order.PickupAddress.Split(',')[0], publicRes.PickupArea);
        Assert.Null(await trackingSvc.GetPublicTrackingAsync("TRK-DOES-NOT-EXIST"));

        var auditSvc = new AuditService(db);
        var adminCtx = new FakeCurrentUserService(adminUser.Id, new[] { "Admin" });
        var deliverySvc = new DeliveryService(db, new NoopRealtimeNotifier(), adminCtx, new NoopPushNotificationService(), auditSvc);

        var suggestion = await deliverySvc.GetSuggestedAssignmentAsync(order.Id);
        Assert.NotNull(suggestion);
        Assert.Equal(driver.Id, suggestion!.DriverId);

        var assigned = await deliverySvc.AssignDeliveryAsync(new AssignDeliveryRequest
        {
            OrderId = order.Id,
            DriverId = suggestion.DriverId,
            VehicleId = suggestion.VehicleId
        }, adminUser.Id);

        var logs = await auditSvc.GetLogsAsync(new PaginationQuery { Page = 1, PageSize = 10 }, entityName: nameof(Delivery));
        Assert.Equal(1, logs.TotalCount);
        Assert.Equal("Delivery.Assigned", logs.Items[0].Action);

        var notifSvc = new NotificationService(db, new FakeCurrentUserService(driver.UserId, new[] { "DeliveryDriver" }, driverId: driver.Id));
        var myNotifs = await notifSvc.GetMyNotificationsAsync();
        Assert.Single(myNotifs);
        Assert.False(myNotifs[0].IsRead);
        await notifSvc.MarkAsReadAsync(myNotifs[0].Id);
        Assert.True((await notifSvc.GetMyNotificationsAsync())[0].IsRead);

        driver.LicenseExpiryUtc = DateTime.UtcNow.AddDays(5);
        await db.SaveChangesAsync();
        var alerts = await new ReportService(db).GetComplianceAlertsAsync();
        Assert.Contains(alerts, a => a.Type == "DriverLicenseExpiring" && a.EntityId == driver.Id);
    }
}
