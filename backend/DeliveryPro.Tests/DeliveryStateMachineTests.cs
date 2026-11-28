using Xunit;
using DeliveryPro.Application.DTOs;
using DeliveryPro.Application.Interfaces;
using DeliveryPro.Domain.Entities;
using DeliveryPro.Domain.Enums;
using DeliveryPro.Domain.Exceptions;
using DeliveryPro.Infrastructure.Persistence;
using DeliveryPro.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;

namespace DeliveryPro.Tests;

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
    public async Task OrderService_CreateAndListOrders_WorksWithInMemoryDb()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        await using var db = new AppDbContext(options);
        var customer = new Customer
        {
            CompanyName = "Test Corp",
            ContactName = "Jane Doe",
            Email = "jane@test.com",
            PhoneNumber = "555-0100"
        };
        db.Customers.Add(customer);
        await db.SaveChangesAsync();

        var service = new OrderService(db);
        var created = await service.CreateOrderAsync(new CreateOrderRequest
        {
            CustomerId = customer.Id,
            PickupAddress = "100 Main St",
            DeliveryAddress = "200 Oak Ave",
            ExpectedDeliveryDateUtc = DateTime.UtcNow.AddDays(1),
            TotalAmount = 99.50m,
            Packages = new List<CreatePackageRequest>
            {
                new() { Description = "Box 1", WeightKg = 2.5m }
            }
        });

        Assert.NotNull(created);
        Assert.StartsWith("ORD-", created.OrderNumber);
        Assert.Single(created.Packages);
    }
}
