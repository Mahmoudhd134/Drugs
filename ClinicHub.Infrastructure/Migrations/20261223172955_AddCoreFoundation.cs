using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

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

            migrationBuilder.CreateTable(
                name: "ClinicLooks",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ClinicId = table.Column<int>(type: "integer", nullable: false),
                    Theme = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    Color = table.Column<string>(type: "character varying(7)", maxLength: 7, nullable: true),
                    LogoId = table.Column<Guid>(type: "uuid", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ClinicLooks", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ClinicLooks_Clinics_ClinicId",
                        column: x => x.ClinicId,
                        principalTable: "Clinics",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "FoundationEntries",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ClinicId = table.Column<int>(type: "integer", nullable: false),
                    Kind = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    StaffId = table.Column<int>(type: "integer", nullable: true),
                    At = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Subject = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    Number = table.Column<int>(type: "integer", nullable: true),
                    State = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    EndedBy = table.Column<int>(type: "integer", nullable: true),
                    EndedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    Data = table.Column<string>(type: "jsonb", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FoundationEntries", x => x.Id);
                    table.ForeignKey(
                        name: "FK_FoundationEntries_Clinics_ClinicId",
                        column: x => x.ClinicId,
                        principalTable: "Clinics",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "OutcomeReports",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ClinicId = table.Column<int>(type: "integer", nullable: true),
                    What = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    At = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Level = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    Failure = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OutcomeReports", x => x.Id);
                    table.ForeignKey(
                        name: "FK_OutcomeReports_Clinics_ClinicId",
                        column: x => x.ClinicId,
                        principalTable: "Clinics",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "SelfCheck",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false),
                    Value = table.Column<Guid>(type: "uuid", nullable: false),
                    At = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SelfCheck", x => x.Id);
                    table.CheckConstraint("CK_SelfCheck_OneRow", "\"Id\" = 1");
                });

            migrationBuilder.CreateTable(
                name: "SendRequests",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ClinicId = table.Column<int>(type: "integer", nullable: true),
                    Module = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    Key = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    IsCode = table.Column<bool>(type: "boolean", nullable: false),
                    State = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    Failure = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    IsTrialAnswer = table.Column<bool>(type: "boolean", nullable: false),
                    UsefulUntil = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SendRequests", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SendRequests_Clinics_ClinicId",
                        column: x => x.ClinicId,
                        principalTable: "Clinics",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "TimedTasks",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ClinicId = table.Column<int>(type: "integer", nullable: false),
                    Module = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    Key = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Work = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    Subject = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    DueAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UsefulUntil = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    State = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    Failure = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TimedTasks", x => x.Id);
                    table.ForeignKey(
                        name: "FK_TimedTasks_Clinics_ClinicId",
                        column: x => x.ClinicId,
                        principalTable: "Clinics",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ClinicLooks_ClinicId",
                table: "ClinicLooks",
                column: "ClinicId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_FoundationEntries_Approval",
                table: "FoundationEntries",
                columns: new[] { "ClinicId", "Subject" },
                unique: true,
                filter: "\"Kind\" = 'approval' AND \"State\" = 'waiting'");

            migrationBuilder.CreateIndex(
                name: "IX_FoundationEntries_ClinicId_Kind_At",
                table: "FoundationEntries",
                columns: new[] { "ClinicId", "Kind", "At" });

            migrationBuilder.CreateIndex(
                name: "IX_FoundationEntries_Draft",
                table: "FoundationEntries",
                columns: new[] { "ClinicId", "Subject" },
                unique: true,
                filter: "\"Kind\" = 'draft'");

            migrationBuilder.CreateIndex(
                name: "IX_FoundationEntries_Version",
                table: "FoundationEntries",
                columns: new[] { "ClinicId", "Subject", "Number" },
                unique: true,
                filter: "\"Kind\" = 'version'");

            migrationBuilder.CreateIndex(
                name: "IX_FoundationEntries_Waiting",
                table: "FoundationEntries",
                columns: new[] { "ClinicId", "Subject" },
                unique: true,
                filter: "\"Kind\" = 'waiting'");

            migrationBuilder.CreateIndex(
                name: "IX_OutcomeReports_At",
                table: "OutcomeReports",
                column: "At");

            migrationBuilder.CreateIndex(
                name: "IX_OutcomeReports_ClinicId",
                table: "OutcomeReports",
                column: "ClinicId");

            migrationBuilder.CreateIndex(
                name: "IX_SendRequests_ClinicId_Module_Key",
                table: "SendRequests",
                columns: new[] { "ClinicId", "Module", "Key" },
                unique: true)
                .Annotation("Npgsql:NullsDistinct", false);

            migrationBuilder.CreateIndex(
                name: "IX_SendRequests_Waiting",
                table: "SendRequests",
                column: "CreatedAt",
                filter: "\"State\" = 'waiting'");

            migrationBuilder.CreateIndex(
                name: "IX_TimedTasks_ClinicId_Module_Key",
                table: "TimedTasks",
                columns: new[] { "ClinicId", "Module", "Key" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_TimedTasks_State_DueAt",
                table: "TimedTasks",
                columns: new[] { "State", "DueAt" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ClinicLooks");

            migrationBuilder.DropTable(
                name: "FoundationEntries");

            migrationBuilder.DropTable(
                name: "OutcomeReports");

            migrationBuilder.DropTable(
                name: "SelfCheck");

            migrationBuilder.DropTable(
                name: "SendRequests");

            migrationBuilder.DropTable(
                name: "TimedTasks");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Clinics_TemplateNotTrial",
                table: "Clinics");

            migrationBuilder.DropColumn(
                name: "IsTrial",
                table: "Clinics");
        }
    }
}
