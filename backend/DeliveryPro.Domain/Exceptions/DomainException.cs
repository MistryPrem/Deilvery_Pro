using DeliveryPro.Domain.Enums;

namespace DeliveryPro.Domain.Exceptions;

public class DomainException : Exception
{
    public int StatusCode { get; }

    public DomainException(string message, int statusCode = 400) : base(message)
    {
        StatusCode = statusCode;
    }
}

public static class OrderStateMachine
{
    private static readonly Dictionary<OrderStatus, HashSet<OrderStatus>> AllowedTransitions = new()
    {
        [OrderStatus.Pending] = new() { OrderStatus.Confirmed, OrderStatus.Cancelled },
        [OrderStatus.Confirmed] = new() { OrderStatus.Assigned, OrderStatus.Cancelled },
        [OrderStatus.Assigned] = new() { OrderStatus.InTransit, OrderStatus.Cancelled, OrderStatus.Failed },
        [OrderStatus.InTransit] = new() { OrderStatus.Delivered, OrderStatus.Failed },
        [OrderStatus.Failed] = new() { OrderStatus.Confirmed, OrderStatus.Assigned, OrderStatus.Cancelled },
        [OrderStatus.Delivered] = new(),
        [OrderStatus.Cancelled] = new()
    };

    public static void EnsureCanTransition(OrderStatus current, OrderStatus next)
    {
        if (!AllowedTransitions.TryGetValue(current, out var allowed) || !allowed.Contains(next))
        {
            throw new DomainException($"Invalid order status transition from '{current}' to '{next}'.", 400);
        }
    }
}

public static class DeliveryStateMachine
{
    private static readonly Dictionary<DeliveryStatus, HashSet<DeliveryStatus>> AllowedTransitions = new()
    {
        [DeliveryStatus.Assigned] = new() { DeliveryStatus.Accepted, DeliveryStatus.DeliveryFailed },
        [DeliveryStatus.Accepted] = new() { DeliveryStatus.ReachedPickup, DeliveryStatus.DeliveryFailed },
        [DeliveryStatus.ReachedPickup] = new() { DeliveryStatus.PickedUp, DeliveryStatus.PackageDamaged, DeliveryStatus.DeliveryFailed },
        [DeliveryStatus.PickedUp] = new() { DeliveryStatus.InTransit, DeliveryStatus.PackageDamaged, DeliveryStatus.DeliveryFailed },
        [DeliveryStatus.InTransit] = new() { DeliveryStatus.ReachedDestination, DeliveryStatus.DeliveryFailed, DeliveryStatus.AddressIssue, DeliveryStatus.PackageDamaged },
        [DeliveryStatus.ReachedDestination] = new() { DeliveryStatus.Delivered, DeliveryStatus.CustomerUnavailable, DeliveryStatus.AddressIssue, DeliveryStatus.PackageDamaged, DeliveryStatus.DeliveryFailed },
        [DeliveryStatus.DeliveryFailed] = new() { DeliveryStatus.ReturnInitiated, DeliveryStatus.Assigned },
        [DeliveryStatus.CustomerUnavailable] = new() { DeliveryStatus.ReturnInitiated, DeliveryStatus.InTransit, DeliveryStatus.Delivered },
        [DeliveryStatus.AddressIssue] = new() { DeliveryStatus.ReturnInitiated, DeliveryStatus.InTransit },
        [DeliveryStatus.PackageDamaged] = new() { DeliveryStatus.ReturnInitiated },
        [DeliveryStatus.ReturnInitiated] = new() { DeliveryStatus.Returned },
        [DeliveryStatus.Delivered] = new(),
        [DeliveryStatus.Returned] = new()
    };

    public static bool CanTransition(DeliveryStatus current, DeliveryStatus next) =>
        AllowedTransitions.TryGetValue(current, out var allowed) && allowed.Contains(next);

    public static void EnsureCanTransition(DeliveryStatus current, DeliveryStatus next)
    {
        if (!CanTransition(current, next))
        {
            throw new DomainException($"Invalid delivery status transition from '{current}' to '{next}'.", 400);
        }
    }
}
