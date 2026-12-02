namespace DeliveryPro.Domain.Enums;

public enum SystemRole
{
    SuperAdmin = 1,
    Admin = 2,
    Dispatcher = 3,
    DeliveryDriver = 4,
    Customer = 5
}

public enum OrderStatus
{
    Pending = 1,
    Confirmed = 2,
    Assigned = 3,
    InTransit = 4,
    Delivered = 5,
    Cancelled = 6,
    Failed = 7
}

public enum OrderPriority
{
    Low = 1,
    Normal = 2,
    High = 3,
    Urgent = 4
}

public enum DeliveryStatus
{
    Assigned = 1,
    Accepted = 2,
    ReachedPickup = 3,
    PickedUp = 4,
    InTransit = 5,
    ReachedDestination = 6,
    Delivered = 7,
    DeliveryFailed = 8,
    CustomerUnavailable = 9,
    AddressIssue = 10,
    PackageDamaged = 11,
    ReturnInitiated = 12,
    Returned = 13
}

public enum VehicleStatus
{
    Available = 1,
    InUse = 2,
    Maintenance = 3,
    OutOfService = 4
}

public enum NotificationType
{
    NewAssignment = 1,
    AssignmentChanged = 2,
    DeliveryCancelled = 3,
    StatusUpdate = 4,
    UrgentAlert = 5
}
