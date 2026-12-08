using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GameScout.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddSaleEndDates : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "BestBundleEndsAt",
                table: "Games",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "SaleEndsAt",
                table: "Games",
                type: "timestamp with time zone",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "BestBundleEndsAt",
                table: "Games");

            migrationBuilder.DropColumn(
                name: "SaleEndsAt",
                table: "Games");
        }
    }
}
