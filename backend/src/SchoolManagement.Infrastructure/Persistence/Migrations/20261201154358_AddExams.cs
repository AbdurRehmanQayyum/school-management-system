using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SchoolManagement.Infrastructure.Persistence.Migrations;
/// <inheritdoc />
public partial class AddExams : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.EnsureSchema(
            name: "exams");

        migrationBuilder.CreateTable(
            name: "ExamType",
            schema: "exams",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SchoolId = table.Column<string>(type: "text", nullable: false),
                Name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                IsActive = table.Column<bool>(type: "boolean", nullable: false),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Exams_ExamType", x => x.Id);
                table.ForeignKey(
                    name: "FK_ExamType_School_SchoolId",
                    column: x => x.SchoolId,
                    principalTable: "School",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "GradeScale",
            schema: "exams",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SchoolId = table.Column<string>(type: "text", nullable: false),
                GradeName = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                MinPercent = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: false),
                MaxPercent = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: false),
                SortOrder = table.Column<int>(type: "integer", nullable: false),
                Remarks = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Exams_GradeScale", x => x.Id);
                table.ForeignKey(
                    name: "FK_GradeScale_School_SchoolId",
                    column: x => x.SchoolId,
                    principalTable: "School",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "Exam",
            schema: "exams",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SchoolId = table.Column<string>(type: "text", nullable: false),
                ExamTypeId = table.Column<string>(type: "text", nullable: false),
                Title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                StartDate = table.Column<DateOnly>(type: "date", nullable: false),
                EndDate = table.Column<DateOnly>(type: "date", nullable: true),
                Status = table.Column<string>(type: "text", nullable: false),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Exams_Exam", x => x.Id);
                table.ForeignKey(
                    name: "FK_Exam_ExamType_ExamTypeId",
                    column: x => x.ExamTypeId,
                    principalSchema: "exams",
                    principalTable: "ExamType",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_Exam_School_SchoolId",
                    column: x => x.SchoolId,
                    principalTable: "School",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "ExamSubject",
            schema: "exams",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SchoolId = table.Column<string>(type: "text", nullable: false),
                ExamId = table.Column<string>(type: "text", nullable: false),
                ClassId = table.Column<string>(type: "text", nullable: false),
                SubjectId = table.Column<string>(type: "text", nullable: false),
                TotalMarks = table.Column<int>(type: "integer", nullable: false),
                PassingMarks = table.Column<int>(type: "integer", nullable: false),
                ExamDate = table.Column<DateOnly>(type: "date", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Exams_ExamSubject", x => x.Id);
                table.ForeignKey(
                    name: "FK_ExamSubject_Class_ClassId",
                    column: x => x.ClassId,
                    principalTable: "Class",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_ExamSubject_Exam_ExamId",
                    column: x => x.ExamId,
                    principalSchema: "exams",
                    principalTable: "Exam",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_ExamSubject_School_SchoolId",
                    column: x => x.SchoolId,
                    principalTable: "School",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_ExamSubject_Subject_SubjectId",
                    column: x => x.SubjectId,
                    principalTable: "Subject",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "ExamMark",
            schema: "exams",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SchoolId = table.Column<string>(type: "text", nullable: false),
                ExamId = table.Column<string>(type: "text", nullable: false),
                ExamSubjectId = table.Column<string>(type: "text", nullable: false),
                StudentId = table.Column<string>(type: "text", nullable: false),
                MarksObtained = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: false),
                IsAbsent = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                Remarks = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                EnteredByUserId = table.Column<string>(type: "text", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Exams_ExamMark", x => x.Id);
                table.ForeignKey(
                    name: "FK_ExamMark_AspNetUsers_EnteredByUserId",
                    column: x => x.EnteredByUserId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_ExamMark_ExamSubject_ExamSubjectId",
                    column: x => x.ExamSubjectId,
                    principalSchema: "exams",
                    principalTable: "ExamSubject",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_ExamMark_Exam_ExamId",
                    column: x => x.ExamId,
                    principalSchema: "exams",
                    principalTable: "Exam",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_ExamMark_School_SchoolId",
                    column: x => x.SchoolId,
                    principalTable: "School",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_ExamMark_Student_StudentId",
                    column: x => x.StudentId,
                    principalTable: "Student",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_Exam_ExamTypeId1",
            schema: "exams",
            table: "Exam",
            column: "ExamTypeId");

        migrationBuilder.CreateIndex(
            name: "IX_Exam_SchoolId_Status_StartDate",
            schema: "exams",
            table: "Exam",
            columns: new[] { "SchoolId", "Status", "StartDate" });

        migrationBuilder.CreateIndex(
            name: "UX_Exam_School_Type_Title",
            schema: "exams",
            table: "Exam",
            columns: new[] { "SchoolId", "ExamTypeId", "Title" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_ExamMark_EnteredByUserId",
            schema: "exams",
            table: "ExamMark",
            column: "EnteredByUserId");

        migrationBuilder.CreateIndex(
            name: "IX_ExamMark_ExamId",
            schema: "exams",
            table: "ExamMark",
            column: "ExamId");

        migrationBuilder.CreateIndex(
            name: "IX_ExamMark_SchoolId_ExamId_StudentId",
            schema: "exams",
            table: "ExamMark",
            columns: new[] { "SchoolId", "ExamId", "StudentId" });

        migrationBuilder.CreateIndex(
            name: "IX_ExamMark_StudentId",
            schema: "exams",
            table: "ExamMark",
            column: "StudentId");

        migrationBuilder.CreateIndex(
            name: "UX_ExamMark_Subject_Student",
            schema: "exams",
            table: "ExamMark",
            columns: new[] { "ExamSubjectId", "StudentId" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_ExamSubject_ClassId",
            schema: "exams",
            table: "ExamSubject",
            column: "ClassId");

        migrationBuilder.CreateIndex(
            name: "IX_ExamSubject_SchoolId_ExamId_ClassId",
            schema: "exams",
            table: "ExamSubject",
            columns: new[] { "SchoolId", "ExamId", "ClassId" });

        migrationBuilder.CreateIndex(
            name: "IX_ExamSubject_SubjectId",
            schema: "exams",
            table: "ExamSubject",
            column: "SubjectId");

        migrationBuilder.CreateIndex(
            name: "UX_ExamSubject_Exam_Class_Subject",
            schema: "exams",
            table: "ExamSubject",
            columns: new[] { "ExamId", "ClassId", "SubjectId" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "UX_ExamType_School_Name",
            schema: "exams",
            table: "ExamType",
            columns: new[] { "SchoolId", "Name" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "UX_GradeScale_School_Name",
            schema: "exams",
            table: "GradeScale",
            columns: new[] { "SchoolId", "GradeName" },
            unique: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "ExamMark",
            schema: "exams");

        migrationBuilder.DropTable(
            name: "GradeScale",
            schema: "exams");

        migrationBuilder.DropTable(
            name: "ExamSubject",
            schema: "exams");

        migrationBuilder.DropTable(
            name: "Exam",
            schema: "exams");

        migrationBuilder.DropTable(
            name: "ExamType",
            schema: "exams");
    }
}
