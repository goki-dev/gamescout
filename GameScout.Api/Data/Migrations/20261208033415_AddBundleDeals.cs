using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GameScout.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddBundleDeals : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "BestBundleDiscountPercent",
                table: "Games",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "BestBundleId",
                table: "Games",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "BestBundleName",
                table: "Games",
                type: "character varying(512)",
                maxLength: 512,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "BestBundlePriceCents",
                table: "Games",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "BundleDealCount",
                table: "Games",
                type: "integer",
                nullable: false,
                defaultValue: 0);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "BestBundleDiscountPercent",
                table: "Games");

            migrationBuilder.DropColumn(
                name: "BestBundleId",
                table: "Games");

            migrationBuilder.DropColumn(
                name: "BestBundleName",
                table: "Games");

            migrationBuilder.DropColumn(
                name: "BestBundlePriceCents",
                table: "Games");

            migrationBuilder.DropColumn(
                name: "BundleDealCount",
                table: "Games");
        }
    }
}
