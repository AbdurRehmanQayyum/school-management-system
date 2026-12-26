using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SchoolManagement.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class AddTeachers : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropForeignKey(
            name: "FK_AspNetUsers_Teacher_TeacherId",
            table: "AspNetUsers");

        migrationBuilder.EnsureSchema(
            name: "teachers");

        migrationBuilder.CreateTable(
            name: "Teacher",
            schema: "teachers",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SchoolId = table.Column<string>(type: "text", nullable: false),
                Name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                FatherName = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                Phone = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true),
                Email = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                Designation = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                Qualification = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                JoiningDate = table.Column<DateOnly>(type: "date", nullable: true),
                Salary = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: true),
                IsActive = table.Column<bool>(type: "boolean", nullable: false),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Teachers_Teacher", x => x.Id);
                table.ForeignKey(
                    name: "FK_Teacher_School_SchoolId",
                    column: x => x.SchoolId,
                    principalTable: "School",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "TeacherAssignment",
            schema: "teachers",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SchoolId = table.Column<string>(type: "text", nullable: false),
                TeacherId = table.Column<string>(type: "text", nullable: false),
                ClassId = table.Column<string>(type: "text", nullable: false),
                SectionId = table.Column<string>(type: "text", nullable: false),
                SubjectId = table.Column<string>(type: "text", nullable: false),
                IsClassTeacher = table.Column<bool>(type: "boolean", nullable: false),
                SessionId = table.Column<string>(type: "text", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Teachers_TeacherAssignment", x => x.Id);
                table.ForeignKey(
                    name: "FK_TeacherAssignment_AcademicSession_SessionId",
                    column: x => x.SessionId,
                    principalTable: "AcademicSession",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_TeacherAssignment_Class_ClassId",
                    column: x => x.ClassId,
                    principalTable: "Class",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_TeacherAssignment_School_SchoolId",
                    column: x => x.SchoolId,
                    principalTable: "School",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_TeacherAssignment_Section_SectionId",
                    column: x => x.SectionId,
                    principalTable: "Section",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_TeacherAssignment_Subject_SubjectId",
                    column: x => x.SubjectId,
                    principalTable: "Subject",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_TeacherAssignment_Teacher_TeacherId",
                    column: x => x.TeacherId,
                    principalSchema: "teachers",
                    principalTable: "Teacher",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateIndex(
            name: "IX_Teachers_Teacher_SchoolId",
            schema: "teachers",
            table: "Teacher",
            column: "SchoolId");

        migrationBuilder.CreateIndex(
            name: "IX_TeacherAssignment_ClassId",
            schema: "teachers",
            table: "TeacherAssignment",
            column: "ClassId");

        migrationBuilder.CreateIndex(
            name: "IX_TeacherAssignment_GroupSubject",
            schema: "teachers",
            table: "TeacherAssignment",
            columns: new[] { "SchoolId", "ClassId", "SectionId", "SubjectId" });

        migrationBuilder.CreateIndex(
            name: "IX_TeacherAssignment_SectionId1",
            schema: "teachers",
            table: "TeacherAssignment",
            column: "SectionId");

        migrationBuilder.CreateIndex(
            name: "IX_TeacherAssignment_SessionId",
            schema: "teachers",
            table: "TeacherAssignment",
            column: "SessionId");

        migrationBuilder.CreateIndex(
            name: "IX_TeacherAssignment_SubjectId1",
            schema: "teachers",
            table: "TeacherAssignment",
            column: "SubjectId");

        migrationBuilder.CreateIndex(
            name: "IX_TeacherAssignment_TeacherId",
            schema: "teachers",
            table: "TeacherAssignment",
            column: "TeacherId");

        migrationBuilder.CreateIndex(
            name: "UX_TeacherAssignment_ClassTeacher",
            schema: "teachers",
            table: "TeacherAssignment",
            columns: new[] { "SchoolId", "ClassId", "SectionId" },
            unique: true,
            filter: "\"IsClassTeacher\" = TRUE");

        migrationBuilder.CreateIndex(
            name: "UX_TeacherAssignment_Combination",
            schema: "teachers",
            table: "TeacherAssignment",
            columns: new[] { "SchoolId", "TeacherId", "ClassId", "SectionId", "SubjectId" },
            unique: true);

        migrationBuilder.AddForeignKey(
            name: "FK_AspNetUsers_Teacher_TeacherId",
            table: "AspNetUsers",
            column: "TeacherId",
            principalSchema: "teachers",
            principalTable: "Teacher",
            principalColumn: "Id",
            onDelete: ReferentialAction.SetNull);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropForeignKey(
            name: "FK_AspNetUsers_Teacher_TeacherId",
            table: "AspNetUsers");

        migrationBuilder.DropTable(
            name: "TeacherAssignment",
            schema: "teachers");

        migrationBuilder.DropTable(
            name: "Teacher",
            schema: "teachers");

        migrationBuilder.AddForeignKey(
            name: "FK_AspNetUsers_Teacher_TeacherId",
            table: "AspNetUsers",
            column: "TeacherId",
            principalTable: "Teacher",
            principalColumn: "Id",
            onDelete: ReferentialAction.SetNull);
    }
}
