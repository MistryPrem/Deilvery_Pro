using DeliveryPro.Domain.Entities;
using DeliveryPro.Domain.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace DeliveryPro.Infrastructure.Persistence;

public static class DbSeeder
{
    public static async Task SeedAsync(AppDbContext db)
    {
        if (await db.Roles.AnyAsync()) return;

        var roles = new[]
        {
            new Role { Name = "SuperAdmin", Description = "Full system access" },
            new Role { Name = "Admin", Description = "Company administration" },
            new Role { Name = "Dispatcher", Description = "Delivery assignment and monitoring" },
            new Role { Name = "DeliveryDriver", Description = "Mobile delivery execution" },
            new Role { Name = "Customer", Description = "Order tracking" }
        };
        db.Roles.AddRange(roles);
        await db.SaveChangesAsync();

        var hasher = new PasswordHasher<User>();

        User CreateUser(string name, string email, string password, string roleName)
        {
            var user = new User { FullName = name, Email = email, IsActive = true };
            user.PasswordHash = hasher.HashPassword(user, password);
            var role = roles.First(r => r.Name == roleName);
            user.UserRoles.Add(new Domain.Entities.UserRole { User = user, Role = role });
            return user;
        }

        var superAdmin = CreateUser("Alex Morgan", "superadmin@deliverypro.dev", "Demo@12345!", "SuperAdmin");
        var admin = CreateUser("Jordan Lee", "admin@deliverypro.dev", "Demo@12345!", "Admin");
        var dispatcher = CreateUser("Samira Patel", "dispatcher@deliverypro.dev", "Demo@12345!", "Dispatcher");
        var driverUser = CreateUser("Carlos Rivera", "driver@deliverypro.dev", "Demo@12345!", "DeliveryDriver");
        var customerUser = CreateUser("Taylor Kim", "customer@deliverypro.dev", "Demo@12345!", "Customer");

        db.Users.AddRange(superAdmin, admin, dispatcher, driverUser, customerUser);

        var vehicle1 = new Vehicle
        {
            RegistrationNumber = "DP-VAN-101",
            Make = "Ford",
            Model = "Transit 250",
            VehicleType = "Cargo Van",
            CapacityKg = 1200m,
            Status = VehicleStatus.Available
        };
        var vehicle2 = new Vehicle
        {
            RegistrationNumber = "DP-TRK-202",
            Make = "Mercedes-Benz",
            Model = "Sprinter",
            VehicleType = "Box Truck",
            CapacityKg = 2500m,
            Status = VehicleStatus.Available
        };
        db.Vehicles.AddRange(vehicle1, vehicle2);

        var driver = new Driver
        {
            User = driverUser,
            LicenseNumber = "DL-9948210",
            LicenseExpiryUtc = DateTime.UtcNow.AddYears(2),
            IsAvailable = true,
            IsActive = true,
            AssignedVehicle = vehicle1
        };
        db.Drivers.Add(driver);

        var customer = new Customer
        {
            User = customerUser,
            CompanyName = "Northstar Retail Co.",
            ContactName = "Taylor Kim",
            Email = "customer@deliverypro.dev",
            PhoneNumber = "+1-555-0199"
        };
        db.Customers.Add(customer);

        var order = new Order
        {
            OrderNumber = "ORD-2026-0001",
            TrackingNumber = "TRK-DP-100001",
            Customer = customer,
            PickupAddress = "100 Warehouse Blvd, Austin, TX 78701",
            PickupLatitude = 30.2672,
            PickupLongitude = -97.7431,
            DeliveryAddress = "450 Congress Ave, Austin, TX 78701",
            DeliveryLatitude = 30.2666,
            DeliveryLongitude = -97.7429,
            Status = OrderStatus.Confirmed,
            Priority = OrderPriority.High,
            ExpectedDeliveryDateUtc = DateTime.UtcNow.AddDays(1),
            TotalAmount = 249.99m,
            SpecialInstructions = "Call recipient upon arrival at loading dock."
        };
        order.Packages.Add(new Package
        {
            Barcode = "PKG-DP-100001-A",
            Description = "Electronics Crate",
            WeightKg = 12.5m,
            LengthCm = 40,
            WidthCm = 30,
            HeightCm = 25,
            IsFragile = true
        });
        db.Orders.Add(order);

        await db.SaveChangesAsync();
    }
}
