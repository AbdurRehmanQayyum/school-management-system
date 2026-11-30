using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SchoolManagement.Infrastructure.Persistence.Migrations;
/// <inheritdoc />
public partial class AddAttendance : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.EnsureSchema(
            name: "attendance");

        migrationBuilder.CreateTable(
            name: "StudentAttendance",
            schema: "attendance",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SchoolId = table.Column<string>(type: "text", nullable: false),
                StudentId = table.Column<string>(type: "text", nullable: false),
                ClassId = table.Column<string>(type: "text", nullable: false),
                SectionId = table.Column<string>(type: "text", nullable: false),
                Date = table.Column<DateOnly>(type: "date", nullable: false),
                Status = table.Column<string>(type: "text", nullable: false),
                MarkedByUserId = table.Column<string>(type: "text", nullable: true),
                MarkedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                Note = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Attendance_StudentAttendance", x => x.Id);
                table.ForeignKey(
                    name: "FK_StudentAttendance_AspNetUsers_MarkedByUserId",
                    column: x => x.MarkedByUserId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_StudentAttendance_Class_ClassId",
                    column: x => x.ClassId,
                    principalTable: "Class",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_StudentAttendance_School_SchoolId",
                    column: x => x.SchoolId,
                    principalTable: "School",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_StudentAttendance_Section_SectionId",
                    column: x => x.SectionId,
                    principalTable: "Section",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_StudentAttendance_Student_StudentId",
                    column: x => x.StudentId,
                    principalTable: "Student",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_StudentAttendance_ClassId",
            schema: "attendance",
            table: "StudentAttendance",
            column: "ClassId");

        migrationBuilder.CreateIndex(
            name: "IX_StudentAttendance_MarkedByUserId",
            schema: "attendance",
            table: "StudentAttendance",
            column: "MarkedByUserId");

        migrationBuilder.CreateIndex(
            name: "IX_StudentAttendance_School_Class_Section_Date",
            schema: "attendance",
            table: "StudentAttendance",
            columns: new[] { "SchoolId", "ClassId", "SectionId", "Date" });

        migrationBuilder.CreateIndex(
            name: "IX_StudentAttendance_SectionId",
            schema: "attendance",
            table: "StudentAttendance",
            column: "SectionId");

        migrationBuilder.CreateIndex(
            name: "IX_StudentAttendance_StudentId",
            schema: "attendance",
            table: "StudentAttendance",
            column: "StudentId");

        migrationBuilder.CreateIndex(
            name: "UX_StudentAttendance_School_Student_Date",
            schema: "attendance",
            table: "StudentAttendance",
            columns: new[] { "SchoolId", "StudentId", "Date" },
            unique: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "StudentAttendance",
            schema: "attendance");
    }
}
