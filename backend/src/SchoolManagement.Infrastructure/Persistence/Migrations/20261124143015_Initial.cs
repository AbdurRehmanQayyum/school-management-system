using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace SchoolManagement.Infrastructure.Persistence.Migrations;
/// <inheritdoc />
public partial class Initial : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "AspNetRoles",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                Name = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                NormalizedName = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                ConcurrencyStamp = table.Column<string>(type: "text", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AspNetRoles", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "School",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                Name = table.Column<string>(type: "text", nullable: false),
                Code = table.Column<string>(type: "text", nullable: false),
                OwnerName = table.Column<string>(type: "text", nullable: true),
                Phone = table.Column<string>(type: "text", nullable: true),
                Address = table.Column<string>(type: "text", nullable: true),
                LogoUrl = table.Column<string>(type: "text", nullable: true),
                FeeDueDay = table.Column<int>(type: "integer", nullable: false, defaultValue: 10),
                LateFine = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                PassingPercentage = table.Column<int>(type: "integer", nullable: false, defaultValue: 50),
                BankName = table.Column<string>(type: "text", nullable: true),
                AccountTitle = table.Column<string>(type: "text", nullable: true),
                AccountNumber = table.Column<string>(type: "text", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_School", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "AspNetRoleClaims",
            columns: table => new
            {
                Id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                RoleId = table.Column<string>(type: "text", nullable: false),
                ClaimType = table.Column<string>(type: "text", nullable: true),
                ClaimValue = table.Column<string>(type: "text", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AspNetRoleClaims", x => x.Id);
                table.ForeignKey(
                    name: "FK_AspNetRoleClaims_AspNetRoles_RoleId",
                    column: x => x.RoleId,
                    principalTable: "AspNetRoles",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AcademicSession",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SchoolId = table.Column<string>(type: "text", nullable: false),
                Name = table.Column<string>(type: "text", nullable: false),
                StartDate = table.Column<DateOnly>(type: "date", nullable: false),
                EndDate = table.Column<DateOnly>(type: "date", nullable: false),
                IsActive = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AcademicSession", x => x.Id);
                table.ForeignKey(
                    name: "FK_AcademicSession_School_SchoolId",
                    column: x => x.SchoolId,
                    principalTable: "School",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Campus",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SchoolId = table.Column<string>(type: "text", nullable: false),
                Name = table.Column<string>(type: "text", nullable: false),
                Phone = table.Column<string>(type: "text", nullable: true),
                Address = table.Column<string>(type: "text", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Campus", x => x.Id);
                table.ForeignKey(
                    name: "FK_Campus_School_SchoolId",
                    column: x => x.SchoolId,
                    principalTable: "School",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "ExamType",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SchoolId = table.Column<string>(type: "text", nullable: false),
                Name = table.Column<string>(type: "text", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ExamType", x => x.Id);
                table.ForeignKey(
                    name: "FK_ExamType_School_SchoolId",
                    column: x => x.SchoolId,
                    principalTable: "School",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Class",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                CampusId = table.Column<string>(type: "text", nullable: false),
                Name = table.Column<string>(type: "text", nullable: false),
                Level = table.Column<int>(type: "integer", nullable: false),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Class", x => x.Id);
                table.ForeignKey(
                    name: "FK_Class_Campus_CampusId",
                    column: x => x.CampusId,
                    principalTable: "Campus",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Teacher",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                CampusId = table.Column<string>(type: "text", nullable: false),
                EmployeeNo = table.Column<string>(type: "text", nullable: false),
                Name = table.Column<string>(type: "text", nullable: false),
                FatherName = table.Column<string>(type: "text", nullable: true),
                Cnic = table.Column<string>(type: "text", nullable: true),
                Mobile = table.Column<string>(type: "text", nullable: true),
                Designation = table.Column<string>(type: "text", nullable: true),
                Qualification = table.Column<string>(type: "text", nullable: true),
                JoiningDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                Salary = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                Status = table.Column<string>(type: "text", nullable: false, defaultValue: "ACTIVE"),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Teacher", x => x.Id);
                table.ForeignKey(
                    name: "FK_Teacher_Campus_CampusId",
                    column: x => x.CampusId,
                    principalTable: "Campus",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Exam",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SessionId = table.Column<string>(type: "text", nullable: false),
                ExamTypeId = table.Column<string>(type: "text", nullable: false),
                Title = table.Column<string>(type: "text", nullable: true),
                HeldOn = table.Column<DateOnly>(type: "date", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Exam", x => x.Id);
                table.ForeignKey(
                    name: "FK_Exam_AcademicSession_SessionId",
                    column: x => x.SessionId,
                    principalTable: "AcademicSession",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_Exam_ExamType_ExamTypeId",
                    column: x => x.ExamTypeId,
                    principalTable: "ExamType",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "FeeHead",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                ClassId = table.Column<string>(type: "text", nullable: false),
                Name = table.Column<string>(type: "text", nullable: false),
                Amount = table.Column<int>(type: "integer", nullable: false),
                Frequency = table.Column<string>(type: "text", nullable: false, defaultValue: "MONTHLY"),
                IsActive = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_FeeHead", x => x.Id);
                table.ForeignKey(
                    name: "FK_FeeHead_Class_ClassId",
                    column: x => x.ClassId,
                    principalTable: "Class",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Subject",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                ClassId = table.Column<string>(type: "text", nullable: false),
                Name = table.Column<string>(type: "text", nullable: false),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Subject", x => x.Id);
                table.ForeignKey(
                    name: "FK_Subject_Class_ClassId",
                    column: x => x.ClassId,
                    principalTable: "Class",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Section",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                ClassId = table.Column<string>(type: "text", nullable: false),
                Name = table.Column<string>(type: "text", nullable: false),
                ClassTeacherId = table.Column<string>(type: "text", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Section", x => x.Id);
                table.ForeignKey(
                    name: "FK_Section_Class_ClassId",
                    column: x => x.ClassId,
                    principalTable: "Class",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_Section_Teacher_ClassTeacherId",
                    column: x => x.ClassTeacherId,
                    principalTable: "Teacher",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.SetNull);
            });

        migrationBuilder.CreateTable(
            name: "Homework",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SessionId = table.Column<string>(type: "text", nullable: false),
                SectionId = table.Column<string>(type: "text", nullable: false),
                SubjectId = table.Column<string>(type: "text", nullable: false),
                TeacherId = table.Column<string>(type: "text", nullable: false),
                Title = table.Column<string>(type: "text", nullable: false),
                Description = table.Column<string>(type: "text", nullable: false),
                AssignedDate = table.Column<DateOnly>(type: "date", nullable: false),
                DueDate = table.Column<DateOnly>(type: "date", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Homework", x => x.Id);
                table.ForeignKey(
                    name: "FK_Homework_AcademicSession_SessionId",
                    column: x => x.SessionId,
                    principalTable: "AcademicSession",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_Homework_Section_SectionId",
                    column: x => x.SectionId,
                    principalTable: "Section",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_Homework_Subject_SubjectId",
                    column: x => x.SubjectId,
                    principalTable: "Subject",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_Homework_Teacher_TeacherId",
                    column: x => x.TeacherId,
                    principalTable: "Teacher",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Student",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                CampusId = table.Column<string>(type: "text", nullable: false),
                SectionId = table.Column<string>(type: "text", nullable: false),
                AdmissionNo = table.Column<string>(type: "text", nullable: false),
                RollNo = table.Column<int>(type: "integer", nullable: true),
                Name = table.Column<string>(type: "text", nullable: false),
                FatherName = table.Column<string>(type: "text", nullable: false),
                DateOfBirth = table.Column<DateOnly>(type: "date", nullable: true),
                Gender = table.Column<string>(type: "text", nullable: true),
                CnicBForm = table.Column<string>(type: "text", nullable: true),
                Mobile = table.Column<string>(type: "text", nullable: true),
                Address = table.Column<string>(type: "text", nullable: true),
                PhotoUrl = table.Column<string>(type: "text", nullable: true),
                AdmissionDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                MonthlyDiscount = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                Status = table.Column<string>(type: "text", nullable: false, defaultValue: "ACTIVE"),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Student", x => x.Id);
                table.ForeignKey(
                    name: "FK_Student_Campus_CampusId",
                    column: x => x.CampusId,
                    principalTable: "Campus",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_Student_Section_SectionId",
                    column: x => x.SectionId,
                    principalTable: "Section",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "TeacherAssignment",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                TeacherId = table.Column<string>(type: "text", nullable: false),
                SectionId = table.Column<string>(type: "text", nullable: false),
                SubjectId = table.Column<string>(type: "text", nullable: false),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_TeacherAssignment", x => x.Id);
                table.ForeignKey(
                    name: "FK_TeacherAssignment_Section_SectionId",
                    column: x => x.SectionId,
                    principalTable: "Section",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_TeacherAssignment_Subject_SubjectId",
                    column: x => x.SubjectId,
                    principalTable: "Subject",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_TeacherAssignment_Teacher_TeacherId",
                    column: x => x.TeacherId,
                    principalTable: "Teacher",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AspNetUsers",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SchoolId = table.Column<string>(type: "text", nullable: false),
                TeacherId = table.Column<string>(type: "text", nullable: true),
                StudentId = table.Column<string>(type: "text", nullable: true),
                MustChangePassword = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                IsActive = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                LastLoginAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                UserName = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: false),
                NormalizedUserName = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: false),
                Email = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                NormalizedEmail = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                EmailConfirmed = table.Column<bool>(type: "boolean", nullable: false),
                PasswordHash = table.Column<string>(type: "text", nullable: true),
                SecurityStamp = table.Column<string>(type: "text", nullable: true),
                ConcurrencyStamp = table.Column<string>(type: "text", nullable: true),
                PhoneNumber = table.Column<string>(type: "text", nullable: true),
                PhoneNumberConfirmed = table.Column<bool>(type: "boolean", nullable: false),
                TwoFactorEnabled = table.Column<bool>(type: "boolean", nullable: false),
                LockoutEnd = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                LockoutEnabled = table.Column<bool>(type: "boolean", nullable: false),
                AccessFailedCount = table.Column<int>(type: "integer", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AspNetUsers", x => x.Id);
                table.ForeignKey(
                    name: "FK_AspNetUsers_School_SchoolId",
                    column: x => x.SchoolId,
                    principalTable: "School",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_AspNetUsers_Student_StudentId",
                    column: x => x.StudentId,
                    principalTable: "Student",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_AspNetUsers_Teacher_TeacherId",
                    column: x => x.TeacherId,
                    principalTable: "Teacher",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.SetNull);
            });

        migrationBuilder.CreateTable(
            name: "FeeChallan",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                ChallanNo = table.Column<string>(type: "text", nullable: false),
                StudentId = table.Column<string>(type: "text", nullable: false),
                SessionId = table.Column<string>(type: "text", nullable: false),
                Month = table.Column<DateOnly>(type: "date", nullable: false),
                DueDate = table.Column<DateOnly>(type: "date", nullable: false),
                GrossAmount = table.Column<int>(type: "integer", nullable: false),
                Discount = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                LateFine = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                NetAmount = table.Column<int>(type: "integer", nullable: false),
                Status = table.Column<string>(type: "text", nullable: false, defaultValue: "UNPAID"),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_FeeChallan", x => x.Id);
                table.ForeignKey(
                    name: "FK_FeeChallan_AcademicSession_SessionId",
                    column: x => x.SessionId,
                    principalTable: "AcademicSession",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_FeeChallan_Student_StudentId",
                    column: x => x.StudentId,
                    principalTable: "Student",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "MarksEntry",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                ExamId = table.Column<string>(type: "text", nullable: false),
                StudentId = table.Column<string>(type: "text", nullable: false),
                SubjectId = table.Column<string>(type: "text", nullable: false),
                ObtainedMarks = table.Column<int>(type: "integer", nullable: false),
                TotalMarks = table.Column<int>(type: "integer", nullable: false, defaultValue: 100),
                Remarks = table.Column<string>(type: "text", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_MarksEntry", x => x.Id);
                table.ForeignKey(
                    name: "FK_MarksEntry_Exam_ExamId",
                    column: x => x.ExamId,
                    principalTable: "Exam",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_MarksEntry_Student_StudentId",
                    column: x => x.StudentId,
                    principalTable: "Student",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_MarksEntry_Subject_SubjectId",
                    column: x => x.SubjectId,
                    principalTable: "Subject",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AspNetUserClaims",
            columns: table => new
            {
                Id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                UserId = table.Column<string>(type: "text", nullable: false),
                ClaimType = table.Column<string>(type: "text", nullable: true),
                ClaimValue = table.Column<string>(type: "text", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AspNetUserClaims", x => x.Id);
                table.ForeignKey(
                    name: "FK_AspNetUserClaims_AspNetUsers_UserId",
                    column: x => x.UserId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AspNetUserLogins",
            columns: table => new
            {
                LoginProvider = table.Column<string>(type: "text", nullable: false),
                ProviderKey = table.Column<string>(type: "text", nullable: false),
                ProviderDisplayName = table.Column<string>(type: "text", nullable: true),
                UserId = table.Column<string>(type: "text", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AspNetUserLogins", x => new { x.LoginProvider, x.ProviderKey });
                table.ForeignKey(
                    name: "FK_AspNetUserLogins_AspNetUsers_UserId",
                    column: x => x.UserId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AspNetUserRoles",
            columns: table => new
            {
                UserId = table.Column<string>(type: "text", nullable: false),
                RoleId = table.Column<string>(type: "text", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AspNetUserRoles", x => new { x.UserId, x.RoleId });
                table.ForeignKey(
                    name: "FK_AspNetUserRoles_AspNetRoles_RoleId",
                    column: x => x.RoleId,
                    principalTable: "AspNetRoles",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_AspNetUserRoles_AspNetUsers_UserId",
                    column: x => x.UserId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AspNetUserTokens",
            columns: table => new
            {
                UserId = table.Column<string>(type: "text", nullable: false),
                LoginProvider = table.Column<string>(type: "text", nullable: false),
                Name = table.Column<string>(type: "text", nullable: false),
                Value = table.Column<string>(type: "text", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AspNetUserTokens", x => new { x.UserId, x.LoginProvider, x.Name });
                table.ForeignKey(
                    name: "FK_AspNetUserTokens_AspNetUsers_UserId",
                    column: x => x.UserId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AttendanceSheet",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SectionId = table.Column<string>(type: "text", nullable: false),
                Date = table.Column<DateOnly>(type: "date", nullable: false),
                Status = table.Column<string>(type: "text", nullable: false, defaultValue: "DRAFT"),
                MarkedById = table.Column<string>(type: "text", nullable: true),
                SubmittedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AttendanceSheet", x => x.Id);
                table.ForeignKey(
                    name: "FK_AttendanceSheet_AspNetUsers_MarkedById",
                    column: x => x.MarkedById,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_AttendanceSheet_Section_SectionId",
                    column: x => x.SectionId,
                    principalTable: "Section",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Expense",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                CampusId = table.Column<string>(type: "text", nullable: false),
                Category = table.Column<string>(type: "text", nullable: false),
                Amount = table.Column<int>(type: "integer", nullable: false),
                Date = table.Column<DateOnly>(type: "date", nullable: false),
                Note = table.Column<string>(type: "text", nullable: true),
                CreatedById = table.Column<string>(type: "text", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Expense", x => x.Id);
                table.ForeignKey(
                    name: "FK_Expense_AspNetUsers_CreatedById",
                    column: x => x.CreatedById,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_Expense_Campus_CampusId",
                    column: x => x.CampusId,
                    principalTable: "Campus",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Notification",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                UserId = table.Column<string>(type: "text", nullable: false),
                Title = table.Column<string>(type: "text", nullable: false),
                Message = table.Column<string>(type: "text", nullable: false),
                Link = table.Column<string>(type: "text", nullable: true),
                IsRead = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Notification", x => x.Id);
                table.ForeignKey(
                    name: "FK_Notification_AspNetUsers_UserId",
                    column: x => x.UserId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "SalaryPayment",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                TeacherId = table.Column<string>(type: "text", nullable: false),
                Month = table.Column<DateOnly>(type: "date", nullable: false),
                Amount = table.Column<int>(type: "integer", nullable: false),
                Method = table.Column<string>(type: "text", nullable: false, defaultValue: "CASH"),
                Note = table.Column<string>(type: "text", nullable: true),
                PaidAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                PaidById = table.Column<string>(type: "text", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_SalaryPayment", x => x.Id);
                table.ForeignKey(
                    name: "FK_SalaryPayment_AspNetUsers_PaidById",
                    column: x => x.PaidById,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_SalaryPayment_Teacher_TeacherId",
                    column: x => x.TeacherId,
                    principalTable: "Teacher",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "FeeChallanItem",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                ChallanId = table.Column<string>(type: "text", nullable: false),
                Label = table.Column<string>(type: "text", nullable: false),
                Amount = table.Column<int>(type: "integer", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_FeeChallanItem", x => x.Id);
                table.ForeignKey(
                    name: "FK_FeeChallanItem_FeeChallan_ChallanId",
                    column: x => x.ChallanId,
                    principalTable: "FeeChallan",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Payment",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                ChallanId = table.Column<string>(type: "text", nullable: false),
                ReceiptNo = table.Column<string>(type: "text", nullable: false),
                Amount = table.Column<int>(type: "integer", nullable: false),
                Method = table.Column<string>(type: "text", nullable: false, defaultValue: "CASH"),
                Note = table.Column<string>(type: "text", nullable: true),
                ReceivedById = table.Column<string>(type: "text", nullable: true),
                PaidAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Payment", x => x.Id);
                table.ForeignKey(
                    name: "FK_Payment_AspNetUsers_ReceivedById",
                    column: x => x.ReceivedById,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_Payment_FeeChallan_ChallanId",
                    column: x => x.ChallanId,
                    principalTable: "FeeChallan",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Attendance",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SheetId = table.Column<string>(type: "text", nullable: false),
                StudentId = table.Column<string>(type: "text", nullable: false),
                Status = table.Column<string>(type: "text", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Attendance", x => x.Id);
                table.ForeignKey(
                    name: "FK_Attendance_AttendanceSheet_SheetId",
                    column: x => x.SheetId,
                    principalTable: "AttendanceSheet",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_Attendance_Student_StudentId",
                    column: x => x.StudentId,
                    principalTable: "Student",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_AcademicSession_SchoolId_Name",
            table: "AcademicSession",
            columns: new[] { "SchoolId", "Name" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_AspNetRoleClaims_RoleId",
            table: "AspNetRoleClaims",
            column: "RoleId");

        migrationBuilder.CreateIndex(
            name: "RoleNameIndex",
            table: "AspNetRoles",
            column: "NormalizedName",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_AspNetUserClaims_UserId",
            table: "AspNetUserClaims",
            column: "UserId");

        migrationBuilder.CreateIndex(
            name: "IX_AspNetUserLogins_UserId",
            table: "AspNetUserLogins",
            column: "UserId");

        migrationBuilder.CreateIndex(
            name: "IX_AspNetUserRoles_RoleId",
            table: "AspNetUserRoles",
            column: "RoleId");

        migrationBuilder.CreateIndex(
            name: "EmailIndex",
            table: "AspNetUsers",
            column: "NormalizedEmail");

        migrationBuilder.CreateIndex(
            name: "IX_AspNetUsers_SchoolId_NormalizedUserName",
            table: "AspNetUsers",
            columns: new[] { "SchoolId", "NormalizedUserName" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_AspNetUsers_StudentId",
            table: "AspNetUsers",
            column: "StudentId",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_AspNetUsers_TeacherId",
            table: "AspNetUsers",
            column: "TeacherId",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "UserNameIndex",
            table: "AspNetUsers",
            column: "NormalizedUserName");

        migrationBuilder.CreateIndex(
            name: "IX_Attendance_SheetId_StudentId",
            table: "Attendance",
            columns: new[] { "SheetId", "StudentId" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Attendance_StudentId",
            table: "Attendance",
            column: "StudentId");

        migrationBuilder.CreateIndex(
            name: "IX_AttendanceSheet_MarkedById",
            table: "AttendanceSheet",
            column: "MarkedById");

        migrationBuilder.CreateIndex(
            name: "IX_AttendanceSheet_SectionId_Date",
            table: "AttendanceSheet",
            columns: new[] { "SectionId", "Date" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Campus_SchoolId_Name",
            table: "Campus",
            columns: new[] { "SchoolId", "Name" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Class_CampusId_Name",
            table: "Class",
            columns: new[] { "CampusId", "Name" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Exam_ExamTypeId",
            table: "Exam",
            column: "ExamTypeId");

        migrationBuilder.CreateIndex(
            name: "IX_Exam_SessionId_ExamTypeId",
            table: "Exam",
            columns: new[] { "SessionId", "ExamTypeId" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_ExamType_SchoolId_Name",
            table: "ExamType",
            columns: new[] { "SchoolId", "Name" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Expense_CampusId_Date",
            table: "Expense",
            columns: new[] { "CampusId", "Date" });

        migrationBuilder.CreateIndex(
            name: "IX_Expense_CreatedById",
            table: "Expense",
            column: "CreatedById");

        migrationBuilder.CreateIndex(
            name: "IX_FeeChallan_ChallanNo",
            table: "FeeChallan",
            column: "ChallanNo",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_FeeChallan_SessionId",
            table: "FeeChallan",
            column: "SessionId");

        migrationBuilder.CreateIndex(
            name: "IX_FeeChallan_Status",
            table: "FeeChallan",
            column: "Status");

        migrationBuilder.CreateIndex(
            name: "IX_FeeChallan_StudentId_SessionId_Month",
            table: "FeeChallan",
            columns: new[] { "StudentId", "SessionId", "Month" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_FeeChallanItem_ChallanId",
            table: "FeeChallanItem",
            column: "ChallanId");

        migrationBuilder.CreateIndex(
            name: "IX_FeeHead_ClassId_Name",
            table: "FeeHead",
            columns: new[] { "ClassId", "Name" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Homework_SectionId_AssignedDate",
            table: "Homework",
            columns: new[] { "SectionId", "AssignedDate" });

        migrationBuilder.CreateIndex(
            name: "IX_Homework_SessionId",
            table: "Homework",
            column: "SessionId");

        migrationBuilder.CreateIndex(
            name: "IX_Homework_SubjectId",
            table: "Homework",
            column: "SubjectId");

        migrationBuilder.CreateIndex(
            name: "IX_Homework_TeacherId",
            table: "Homework",
            column: "TeacherId");

        migrationBuilder.CreateIndex(
            name: "IX_MarksEntry_ExamId_StudentId_SubjectId",
            table: "MarksEntry",
            columns: new[] { "ExamId", "StudentId", "SubjectId" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_MarksEntry_StudentId",
            table: "MarksEntry",
            column: "StudentId");

        migrationBuilder.CreateIndex(
            name: "IX_MarksEntry_SubjectId",
            table: "MarksEntry",
            column: "SubjectId");

        migrationBuilder.CreateIndex(
            name: "IX_Notification_UserId_IsRead",
            table: "Notification",
            columns: new[] { "UserId", "IsRead" });

        migrationBuilder.CreateIndex(
            name: "IX_Payment_ChallanId",
            table: "Payment",
            column: "ChallanId");

        migrationBuilder.CreateIndex(
            name: "IX_Payment_ReceiptNo",
            table: "Payment",
            column: "ReceiptNo",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Payment_ReceivedById",
            table: "Payment",
            column: "ReceivedById");

        migrationBuilder.CreateIndex(
            name: "IX_SalaryPayment_PaidById",
            table: "SalaryPayment",
            column: "PaidById");

        migrationBuilder.CreateIndex(
            name: "IX_SalaryPayment_TeacherId_Month",
            table: "SalaryPayment",
            columns: new[] { "TeacherId", "Month" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_School_Code",
            table: "School",
            column: "Code",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Section_ClassId_Name",
            table: "Section",
            columns: new[] { "ClassId", "Name" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Section_ClassTeacherId",
            table: "Section",
            column: "ClassTeacherId");

        migrationBuilder.CreateIndex(
            name: "IX_Student_CampusId_AdmissionNo",
            table: "Student",
            columns: new[] { "CampusId", "AdmissionNo" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Student_SectionId_RollNo",
            table: "Student",
            columns: new[] { "SectionId", "RollNo" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Student_Status",
            table: "Student",
            column: "Status");

        migrationBuilder.CreateIndex(
            name: "IX_Subject_ClassId_Name",
            table: "Subject",
            columns: new[] { "ClassId", "Name" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Teacher_CampusId",
            table: "Teacher",
            column: "CampusId");

        migrationBuilder.CreateIndex(
            name: "IX_TeacherAssignment_SectionId",
            table: "TeacherAssignment",
            column: "SectionId");

        migrationBuilder.CreateIndex(
            name: "IX_TeacherAssignment_SubjectId",
            table: "TeacherAssignment",
            column: "SubjectId");

        migrationBuilder.CreateIndex(
            name: "IX_TeacherAssignment_TeacherId_SectionId_SubjectId",
            table: "TeacherAssignment",
            columns: new[] { "TeacherId", "SectionId", "SubjectId" },
            unique: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "AspNetRoleClaims");

        migrationBuilder.DropTable(
            name: "AspNetUserClaims");

        migrationBuilder.DropTable(
            name: "AspNetUserLogins");

        migrationBuilder.DropTable(
            name: "AspNetUserRoles");

        migrationBuilder.DropTable(
            name: "AspNetUserTokens");

        migrationBuilder.DropTable(
            name: "Attendance");

        migrationBuilder.DropTable(
            name: "Expense");

        migrationBuilder.DropTable(
            name: "FeeChallanItem");

        migrationBuilder.DropTable(
            name: "FeeHead");

        migrationBuilder.DropTable(
            name: "Homework");

        migrationBuilder.DropTable(
            name: "MarksEntry");

        migrationBuilder.DropTable(
            name: "Notification");

        migrationBuilder.DropTable(
            name: "Payment");

        migrationBuilder.DropTable(
            name: "SalaryPayment");

        migrationBuilder.DropTable(
            name: "TeacherAssignment");

        migrationBuilder.DropTable(
            name: "AspNetRoles");

        migrationBuilder.DropTable(
            name: "AttendanceSheet");

        migrationBuilder.DropTable(
            name: "Exam");

        migrationBuilder.DropTable(
            name: "FeeChallan");

        migrationBuilder.DropTable(
            name: "Subject");

        migrationBuilder.DropTable(
            name: "AspNetUsers");

        migrationBuilder.DropTable(
            name: "ExamType");

        migrationBuilder.DropTable(
            name: "AcademicSession");

        migrationBuilder.DropTable(
            name: "Student");

        migrationBuilder.DropTable(
            name: "Section");

        migrationBuilder.DropTable(
            name: "Class");

        migrationBuilder.DropTable(
            name: "Teacher");

        migrationBuilder.DropTable(
            name: "Campus");

        migrationBuilder.DropTable(
            name: "School");
    }
}
