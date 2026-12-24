using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace ClinicHub.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddClinicDetails : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "FirstEnteredAt",
                table: "Staff",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "StoppedAt",
                table: "Staff",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Like",
                table: "Roles",
                type: "character varying(50)",
                maxLength: 50,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "ClinicPlaces",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ClinicId = table.Column<int>(type: "integer", nullable: false),
                    Address = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: true),
                    IsFirst = table.Column<bool>(type: "boolean", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ClinicPlaces", x => x.Id);
                    table.UniqueConstraint("AK_ClinicPlaces_Id_ClinicId", x => new { x.Id, x.ClinicId });
                    table.ForeignKey(
                        name: "FK_ClinicPlaces_Clinics_ClinicId",
                        column: x => x.ClinicId,
                        principalTable: "Clinics",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "ClinicProfiles",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ClinicId = table.Column<int>(type: "integer", nullable: false),
                    ShortName = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: true),
                    Phone = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ClinicProfiles", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ClinicProfiles_Clinics_ClinicId",
                        column: x => x.ClinicId,
                        principalTable: "Clinics",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "SavedChanges",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ClinicId = table.Column<int>(type: "integer", nullable: false),
                    Subject = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Piece = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    Number = table.Column<int>(type: "integer", nullable: false),
                    Operation = table.Column<Guid>(type: "uuid", nullable: false),
                    StaffId = table.Column<int>(type: "integer", nullable: true),
                    At = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SavedChanges", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SavedChanges_Clinics_ClinicId",
                        column: x => x.ClinicId,
                        principalTable: "Clinics",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ClinicPlaces_First",
                table: "ClinicPlaces",
                column: "ClinicId",
                unique: true,
                filter: "\"IsFirst\"");

            migrationBuilder.CreateIndex(
                name: "IX_ClinicProfiles_ClinicId",
                table: "ClinicProfiles",
                column: "ClinicId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_SavedChanges_ClinicId_Operation_Subject_Piece",
                table: "SavedChanges",
                columns: new[] { "ClinicId", "Operation", "Subject", "Piece" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_SavedChanges_ClinicId_Subject_Piece_Number",
                table: "SavedChanges",
                columns: new[] { "ClinicId", "Subject", "Piece", "Number" },
                unique: true);

            // Every clinic has a place from now on: the deleted ones and the template too
            migrationBuilder.Sql("""
                INSERT INTO "ClinicPlaces" ("ClinicId", "IsFirst", "CreatedAt", "UpdatedAt")
                SELECT "Id", true, now(), now() FROM "Clinics" ORDER BY "Id";
                """);

            // Set past the timestamps: nobody edited these rows. The ready roles but the owner's say it in trial clinics only
            migrationBuilder.Sql("""
                UPDATE "Roles" SET "Like" = 'owner' WHERE "IsOwner";
                UPDATE "Roles" r SET "Like" = lower(r."Name")
                FROM "Clinics" c
                WHERE c."Id" = r."ClinicId" AND c."IsTrial" AND NOT r."IsOwner" AND r."Name" IN ('Manager', 'Doctor', 'Secretary', 'Assistant');
                """);

            // Whoever is in a clinic already counts as having entered it
            migrationBuilder.Sql("""UPDATE "Staff" SET "FirstEnteredAt" = "CreatedAt";""");
            // "StoppedAt" stays empty: nobody knows when those who are stopped were
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ClinicPlaces");

            migrationBuilder.DropTable(
                name: "ClinicProfiles");

            migrationBuilder.DropTable(
                name: "SavedChanges");

            migrationBuilder.DropColumn(
                name: "FirstEnteredAt",
                table: "Staff");

            migrationBuilder.DropColumn(
                name: "StoppedAt",
                table: "Staff");

            migrationBuilder.DropColumn(
                name: "Like",
                table: "Roles");
        }
    }
}
