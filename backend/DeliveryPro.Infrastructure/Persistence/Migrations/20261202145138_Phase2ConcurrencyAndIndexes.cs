using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DeliveryPro.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class Phase2ConcurrencyAndIndexes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_DriverLocations_DriverId",
                table: "DriverLocations");

            migrationBuilder.DropIndex(
                name: "IX_DeliveryEvents_DeliveryId",
                table: "DeliveryEvents");

            migrationBuilder.DropIndex(
                name: "IX_DeliveryEvents_IdempotencyKey",
                table: "DeliveryEvents");

            migrationBuilder.AddColumn<byte[]>(
                name: "RowVersion",
                table: "Vehicles",
                type: "rowversion",
                rowVersion: true,
                nullable: true);

            migrationBuilder.AddColumn<byte[]>(
                name: "RowVersion",
                table: "Orders",
                type: "rowversion",
                rowVersion: true,
                nullable: true);

            migrationBuilder.AddColumn<byte[]>(
                name: "RowVersion",
                table: "Drivers",
                type: "rowversion",
                rowVersion: true,
                nullable: true);

            migrationBuilder.AddColumn<byte[]>(
                name: "RowVersion",
                table: "Deliveries",
                type: "rowversion",
                rowVersion: true,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Orders_CreatedAtUtc",
                table: "Orders",
                column: "CreatedAtUtc");

            migrationBuilder.CreateIndex(
                name: "IX_Orders_Status",
                table: "Orders",
                column: "Status");

            migrationBuilder.CreateIndex(
                name: "IX_DriverLocations_DriverId_RecordedAtUtc",
                table: "DriverLocations",
                columns: new[] { "DriverId", "RecordedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_DeliveryEvents_DeliveryId_IdempotencyKey",
                table: "DeliveryEvents",
                columns: new[] { "DeliveryId", "IdempotencyKey" },
                unique: true,
                filter: "[IdempotencyKey] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_DeliveryAssignments_IsCurrent",
                table: "DeliveryAssignments",
                column: "IsCurrent");

            migrationBuilder.CreateIndex(
                name: "IX_Deliveries_CreatedAtUtc",
                table: "Deliveries",
                column: "CreatedAtUtc");

            migrationBuilder.CreateIndex(
                name: "IX_Deliveries_Status",
                table: "Deliveries",
                column: "Status");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Orders_CreatedAtUtc",
                table: "Orders");

            migrationBuilder.DropIndex(
                name: "IX_Orders_Status",
                table: "Orders");

            migrationBuilder.DropIndex(
                name: "IX_DriverLocations_DriverId_RecordedAtUtc",
                table: "DriverLocations");

            migrationBuilder.DropIndex(
                name: "IX_DeliveryEvents_DeliveryId_IdempotencyKey",
                table: "DeliveryEvents");

            migrationBuilder.DropIndex(
                name: "IX_DeliveryAssignments_IsCurrent",
                table: "DeliveryAssignments");

            migrationBuilder.DropIndex(
                name: "IX_Deliveries_CreatedAtUtc",
                table: "Deliveries");

            migrationBuilder.DropIndex(
                name: "IX_Deliveries_Status",
                table: "Deliveries");

            migrationBuilder.DropColumn(
                name: "RowVersion",
                table: "Vehicles");

            migrationBuilder.DropColumn(
                name: "RowVersion",
                table: "Orders");

            migrationBuilder.DropColumn(
                name: "RowVersion",
                table: "Drivers");

            migrationBuilder.DropColumn(
                name: "RowVersion",
                table: "Deliveries");

            migrationBuilder.CreateIndex(
                name: "IX_DriverLocations_DriverId",
                table: "DriverLocations",
                column: "DriverId");

            migrationBuilder.CreateIndex(
                name: "IX_DeliveryEvents_DeliveryId",
                table: "DeliveryEvents",
                column: "DeliveryId");

            migrationBuilder.CreateIndex(
                name: "IX_DeliveryEvents_IdempotencyKey",
                table: "DeliveryEvents",
                column: "IdempotencyKey");
        }
    }
}
