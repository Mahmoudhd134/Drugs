using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ClinicHub.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddCoreFoundation : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsTrial",
                table: "Clinics",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddCheckConstraint(
                name: "CK_Clinics_TemplateNotTrial",
                table: "Clinics",
                sql: "NOT (\"IsTemplate\" AND \"IsTrial\")");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_Clinics_TemplateNotTrial",
                table: "Clinics");

            migrationBuilder.DropColumn(
                name: "IsTrial",
                table: "Clinics");
        }
    }
}
