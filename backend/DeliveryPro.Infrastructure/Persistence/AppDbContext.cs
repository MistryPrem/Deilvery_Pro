using DeliveryPro.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace DeliveryPro.Infrastructure.Persistence;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<UserRole> UserRoles => Set<UserRole>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<PasswordResetToken> PasswordResetTokens => Set<PasswordResetToken>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<CustomerAddress> CustomerAddresses => Set<CustomerAddress>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();
    public DbSet<Package> Packages => Set<Package>();
    public DbSet<Driver> Drivers => Set<Driver>();
    public DbSet<Vehicle> Vehicles => Set<Vehicle>();
    public DbSet<Delivery> Deliveries => Set<Delivery>();
    public DbSet<DeliveryAssignment> DeliveryAssignments => Set<DeliveryAssignment>();
    public DbSet<DeliveryStop> DeliveryStops => Set<DeliveryStop>();
    public DbSet<DeliveryEvent> DeliveryEvents => Set<DeliveryEvent>();
    public DbSet<DriverLocation> DriverLocations => Set<DriverLocation>();
    public DbSet<ProofOfDelivery> ProofOfDeliveries => Set<ProofOfDelivery>();
    public DbSet<Notification> Notifications => Set<Notification>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(e =>
        {
            e.HasIndex(x => x.Email).IsUnique();
            e.Property(x => x.FullName).HasMaxLength(120).IsRequired();
            e.Property(x => x.Email).HasMaxLength(180).IsRequired();
        });

        modelBuilder.Entity<Role>(e =>
        {
            e.HasIndex(x => x.Name).IsUnique();
            e.Property(x => x.Name).HasMaxLength(50).IsRequired();
        });

        modelBuilder.Entity<UserRole>(e =>
        {
            e.HasKey(x => new { x.UserId, x.RoleId });
            e.HasOne(x => x.User).WithMany(u => u.UserRoles).HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Role).WithMany(r => r.UserRoles).HasForeignKey(x => x.RoleId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<RefreshToken>(e =>
        {
            e.HasIndex(x => x.TokenHash).IsUnique();
            e.HasIndex(x => x.TokenFamilyId);
            e.HasOne(x => x.User).WithMany(u => u.RefreshTokens).HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<PasswordResetToken>(e =>
        {
            e.HasIndex(x => x.TokenHash).IsUnique();
            e.HasOne(x => x.User).WithMany(u => u.PasswordResetTokens).HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Order>(e =>
        {
            e.HasIndex(x => x.OrderNumber).IsUnique();
            e.HasIndex(x => x.TrackingNumber).IsUnique();
            e.HasIndex(x => x.Status);
            e.HasIndex(x => x.CreatedAtUtc);
            e.Property(x => x.TotalAmount).HasPrecision(18, 2);
            e.HasOne(x => x.Customer).WithMany(c => c.Orders).HasForeignKey(x => x.CustomerId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<OrderItem>(e =>
        {
            e.Property(x => x.UnitPrice).HasPrecision(18, 2);
            e.Property(x => x.WeightKg).HasPrecision(10, 3);
        });

        modelBuilder.Entity<Package>(e =>
        {
            e.HasIndex(x => x.Barcode).IsUnique();
            e.Property(x => x.WeightKg).HasPrecision(10, 3);
            e.Property(x => x.LengthCm).HasPrecision(10, 2);
            e.Property(x => x.WidthCm).HasPrecision(10, 2);
            e.Property(x => x.HeightCm).HasPrecision(10, 2);
        });

        modelBuilder.Entity<Driver>(e =>
        {
            e.HasIndex(x => x.LicenseNumber).IsUnique();
            e.HasOne(x => x.User).WithOne(u => u.DriverProfile).HasForeignKey<Driver>(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.AssignedVehicle).WithMany(v => v.AssignedDrivers).HasForeignKey(x => x.AssignedVehicleId).OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<Vehicle>(e =>
        {
            e.HasIndex(x => x.RegistrationNumber).IsUnique();
            e.Property(x => x.CapacityKg).HasPrecision(10, 2);
        });

        modelBuilder.Entity<Delivery>(e =>
        {
            e.HasIndex(x => x.Status);
            e.HasIndex(x => x.CreatedAtUtc);
            e.HasOne(x => x.Order).WithMany(o => o.Deliveries).HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<DeliveryAssignment>(e =>
        {
            e.HasIndex(x => x.IsCurrent);
            e.HasOne(x => x.Delivery).WithMany(d => d.Assignments).HasForeignKey(x => x.DeliveryId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Driver).WithMany(d => d.Assignments).HasForeignKey(x => x.DriverId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Vehicle).WithMany().HasForeignKey(x => x.VehicleId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<DeliveryEvent>(e =>
        {
            e.HasIndex(x => new { x.DeliveryId, x.IdempotencyKey })
                .IsUnique()
                .HasFilter("[IdempotencyKey] IS NOT NULL");
            e.HasOne(x => x.Delivery).WithMany(d => d.Events).HasForeignKey(x => x.DeliveryId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<DriverLocation>(e =>
        {
            e.HasIndex(x => new { x.DriverId, x.RecordedAtUtc });
        });

        modelBuilder.Entity<ProofOfDelivery>(e =>
        {
            e.HasOne(x => x.Delivery).WithOne(d => d.ProofOfDelivery).HasForeignKey<ProofOfDelivery>(x => x.DeliveryId).OnDelete(DeleteBehavior.Restrict);
        });
    }
}
