using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SchoolManagement.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class AddHomework : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropIndex(
            name: "IX_AspNetUsers_StudentId",
            table: "AspNetUsers");

        migrationBuilder.EnsureSchema(
            name: "homework");

        migrationBuilder.CreateTable(
            name: "Announcement",
            schema: "homework",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SchoolId = table.Column<string>(type: "text", nullable: false),
                ClassId = table.Column<string>(type: "text", nullable: true),
                Title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                Body = table.Column<string>(type: "character varying(4000)", maxLength: 4000, nullable: false),
                PublishedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                CreatedByUserId = table.Column<string>(type: "text", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Announcement", x => x.Id);
                table.ForeignKey(
                    name: "FK_Announcement_AspNetUsers_CreatedByUserId",
                    column: x => x.CreatedByUserId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_Announcement_Class_ClassId",
                    column: x => x.ClassId,
                    principalTable: "Class",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_Announcement_School_SchoolId",
                    column: x => x.SchoolId,
                    principalTable: "School",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "Homework",
            schema: "homework",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SchoolId = table.Column<string>(type: "text", nullable: false),
                ClassId = table.Column<string>(type: "text", nullable: false),
                SectionId = table.Column<string>(type: "text", nullable: false),
                SubjectId = table.Column<string>(type: "text", nullable: false),
                Title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                Description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                AssignedDate = table.Column<DateOnly>(type: "date", nullable: false),
                DueDate = table.Column<DateOnly>(type: "date", nullable: false),
                CreatedByUserId = table.Column<string>(type: "text", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Homework1", x => x.Id);
                table.CheckConstraint("CK_Homework_DueDate", "\"DueDate\" >= \"AssignedDate\"");
                table.ForeignKey(
                    name: "FK_Homework_AspNetUsers_CreatedByUserId",
                    column: x => x.CreatedByUserId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_Homework_Class_ClassId",
                    column: x => x.ClassId,
                    principalTable: "Class",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_Homework_School_SchoolId",
                    column: x => x.SchoolId,
                    principalTable: "School",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_Homework_Section_SectionId",
                    column: x => x.SectionId,
                    principalTable: "Section",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_Homework_Subject_SubjectId",
                    column: x => x.SubjectId,
                    principalTable: "Subject",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateIndex(
            name: "IX_AspNetUsers_StudentId",
            table: "AspNetUsers",
            column: "StudentId");

        migrationBuilder.CreateIndex(
            name: "IX_Announcement_ClassId",
            schema: "homework",
            table: "Announcement",
            column: "ClassId");

        migrationBuilder.CreateIndex(
            name: "IX_Announcement_CreatedByUserId",
            schema: "homework",
            table: "Announcement",
            column: "CreatedByUserId");

        migrationBuilder.CreateIndex(
            name: "IX_Announcement_SchoolId_ClassId_PublishedAt_Id",
            schema: "homework",
            table: "Announcement",
            columns: new[] { "SchoolId", "ClassId", "PublishedAt", "Id" });

        migrationBuilder.CreateIndex(
            name: "IX_Homework_ClassId",
            schema: "homework",
            table: "Homework",
            column: "ClassId");

        migrationBuilder.CreateIndex(
            name: "IX_Homework_CreatedByUserId",
            schema: "homework",
            table: "Homework",
            column: "CreatedByUserId");

        migrationBuilder.CreateIndex(
            name: "IX_Homework_SchoolId_ClassId_SectionId_AssignedDate",
            schema: "homework",
            table: "Homework",
            columns: new[] { "SchoolId", "ClassId", "SectionId", "AssignedDate" });

        migrationBuilder.CreateIndex(
            name: "IX_Homework_SchoolId_ClassId_SectionId_DueDate_Id",
            schema: "homework",
            table: "Homework",
            columns: new[] { "SchoolId", "ClassId", "SectionId", "DueDate", "Id" });

        migrationBuilder.CreateIndex(
            name: "IX_Homework_SchoolId_SubjectId_AssignedDate",
            schema: "homework",
            table: "Homework",
            columns: new[] { "SchoolId", "SubjectId", "AssignedDate" });

        migrationBuilder.CreateIndex(
            name: "IX_Homework_SectionId",
            schema: "homework",
            table: "Homework",
            column: "SectionId");

        migrationBuilder.CreateIndex(
            name: "IX_Homework_SubjectId1",
            schema: "homework",
            table: "Homework",
            column: "SubjectId");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "Announcement",
            schema: "homework");

        migrationBuilder.DropTable(
            name: "Homework",
            schema: "homework");

        migrationBuilder.DropIndex(
            name: "IX_AspNetUsers_StudentId",
            table: "AspNetUsers");

        migrationBuilder.CreateIndex(
            name: "IX_AspNetUsers_StudentId",
            table: "AspNetUsers",
            column: "StudentId",
            unique: true);
    }
}
