using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace dori_api.Migrations
{
    /// <inheritdoc />
    public partial class StaffTimes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "DoneAt",
                table: "Tickets",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "RecalledAt",
                table: "Tickets",
                type: "TEXT",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DoneAt",
                table: "Tickets");

            migrationBuilder.DropColumn(
                name: "RecalledAt",
                table: "Tickets");
        }
    }
}
