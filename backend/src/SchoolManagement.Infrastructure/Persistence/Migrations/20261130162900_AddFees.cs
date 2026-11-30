using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SchoolManagement.Infrastructure.Persistence.Migrations;
/// <inheritdoc />
public partial class AddFees : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.EnsureSchema(
            name: "fees");

        migrationBuilder.CreateTable(
            name: "FeeBill",
            schema: "fees",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SchoolId = table.Column<string>(type: "text", nullable: false),
                BillNo = table.Column<string>(type: "text", nullable: false),
                StudentId = table.Column<string>(type: "text", nullable: false),
                Frequency = table.Column<string>(type: "text", nullable: false),
                Year = table.Column<int>(type: "integer", nullable: false),
                Month = table.Column<int>(type: "integer", nullable: false),
                DueDate = table.Column<DateOnly>(type: "date", nullable: false),
                Status = table.Column<string>(type: "text", nullable: false),
                GrossAmount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                DiscountAmount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                NetAmount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                PaidAmount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Fees_FeeBill", x => x.Id);
                table.ForeignKey(
                    name: "FK_FeeBill_School_SchoolId",
                    column: x => x.SchoolId,
                    principalTable: "School",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_FeeBill_Student_StudentId",
                    column: x => x.StudentId,
                    principalTable: "Student",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "FeeCounter",
            schema: "fees",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SchoolId = table.Column<string>(type: "text", nullable: false),
                CounterType = table.Column<string>(type: "text", nullable: false),
                CurrentValue = table.Column<int>(type: "integer", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Fees_FeeCounter", x => x.Id);
                table.ForeignKey(
                    name: "FK_FeeCounter_School_SchoolId",
                    column: x => x.SchoolId,
                    principalTable: "School",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "FeeHead",
            schema: "fees",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SchoolId = table.Column<string>(type: "text", nullable: false),
                Name = table.Column<string>(type: "text", nullable: false),
                Code = table.Column<string>(type: "text", nullable: false),
                ClassId = table.Column<string>(type: "text", nullable: true),
                Amount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                Frequency = table.Column<string>(type: "text", nullable: false),
                IsActive = table.Column<bool>(type: "boolean", nullable: false),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Fees_FeeHead", x => x.Id);
                table.ForeignKey(
                    name: "FK_FeeHead_Class_ClassId",
                    column: x => x.ClassId,
                    principalTable: "Class",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_FeeHead_School_SchoolId",
                    column: x => x.SchoolId,
                    principalTable: "School",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "Payment",
            schema: "fees",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SchoolId = table.Column<string>(type: "text", nullable: false),
                ReceiptNo = table.Column<string>(type: "text", nullable: false),
                StudentId = table.Column<string>(type: "text", nullable: false),
                Amount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                Method = table.Column<string>(type: "text", nullable: false),
                PaidAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                ReceivedByUserId = table.Column<string>(type: "text", nullable: true),
                Note = table.Column<string>(type: "text", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Fees_Payment", x => x.Id);
                table.ForeignKey(
                    name: "FK_Payment_AspNetUsers_ReceivedByUserId",
                    column: x => x.ReceivedByUserId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_Payment_School_SchoolId",
                    column: x => x.SchoolId,
                    principalTable: "School",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_Payment_Student_StudentId",
                    column: x => x.StudentId,
                    principalTable: "Student",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "FeeBillItem",
            schema: "fees",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                BillId = table.Column<string>(type: "text", nullable: false),
                FeeHeadId = table.Column<string>(type: "text", nullable: false),
                HeadName = table.Column<string>(type: "text", nullable: false),
                HeadCode = table.Column<string>(type: "text", nullable: false),
                Amount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                DiscountAmount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                NetAmount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Fees_FeeBillItem", x => x.Id);
                table.ForeignKey(
                    name: "FK_FeeBillItem_FeeBill_BillId",
                    column: x => x.BillId,
                    principalSchema: "fees",
                    principalTable: "FeeBill",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_FeeBillItem_FeeHead_FeeHeadId",
                    column: x => x.FeeHeadId,
                    principalSchema: "fees",
                    principalTable: "FeeHead",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "StudentFeePlan",
            schema: "fees",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SchoolId = table.Column<string>(type: "text", nullable: false),
                StudentId = table.Column<string>(type: "text", nullable: false),
                FeeHeadId = table.Column<string>(type: "text", nullable: false),
                DiscountType = table.Column<string>(type: "text", nullable: false),
                DiscountValue = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                DiscountReason = table.Column<string>(type: "text", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Fees_StudentFeePlan", x => x.Id);
                table.ForeignKey(
                    name: "FK_StudentFeePlan_FeeHead_FeeHeadId",
                    column: x => x.FeeHeadId,
                    principalSchema: "fees",
                    principalTable: "FeeHead",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_StudentFeePlan_School_SchoolId",
                    column: x => x.SchoolId,
                    principalTable: "School",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_StudentFeePlan_Student_StudentId",
                    column: x => x.StudentId,
                    principalTable: "Student",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "PaymentAllocation",
            schema: "fees",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                PaymentId = table.Column<string>(type: "text", nullable: false),
                BillId = table.Column<string>(type: "text", nullable: false),
                Amount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Fees_PaymentAllocation", x => x.Id);
                table.ForeignKey(
                    name: "FK_PaymentAllocation_FeeBill_BillId",
                    column: x => x.BillId,
                    principalSchema: "fees",
                    principalTable: "FeeBill",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_PaymentAllocation_Payment_PaymentId",
                    column: x => x.PaymentId,
                    principalSchema: "fees",
                    principalTable: "Payment",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateIndex(
            name: "IX_FeeBill_SchoolId",
            schema: "fees",
            table: "FeeBill",
            column: "SchoolId");

        migrationBuilder.CreateIndex(
            name: "IX_FeeBill_SchoolId_BillNo",
            schema: "fees",
            table: "FeeBill",
            columns: new[] { "SchoolId", "BillNo" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_FeeBill_SchoolId_DueDate_Status",
            schema: "fees",
            table: "FeeBill",
            columns: new[] { "SchoolId", "DueDate", "Status" });

        migrationBuilder.CreateIndex(
            name: "IX_FeeBill_SchoolId_StudentId_Year_Month",
            schema: "fees",
            table: "FeeBill",
            columns: new[] { "SchoolId", "StudentId", "Year", "Month" },
            unique: true,
            filter: "\"Frequency\" = 'MONTHLY'");

        migrationBuilder.CreateIndex(
            name: "IX_FeeBill_StudentId",
            schema: "fees",
            table: "FeeBill",
            column: "StudentId");

        migrationBuilder.CreateIndex(
            name: "UX_FeeBill_OneTimeStudent",
            schema: "fees",
            table: "FeeBill",
            columns: new[] { "SchoolId", "StudentId" },
            unique: true,
            filter: "\"Frequency\" = 'ONE_TIME'");

        migrationBuilder.CreateIndex(
            name: "IX_FeeBillItem_BillId",
            schema: "fees",
            table: "FeeBillItem",
            column: "BillId");

        migrationBuilder.CreateIndex(
            name: "IX_FeeBillItem_FeeHeadId",
            schema: "fees",
            table: "FeeBillItem",
            column: "FeeHeadId");

        migrationBuilder.CreateIndex(
            name: "IX_FeeCounter_SchoolId",
            schema: "fees",
            table: "FeeCounter",
            column: "SchoolId");

        migrationBuilder.CreateIndex(
            name: "UX_FeeCounter_School_Type",
            schema: "fees",
            table: "FeeCounter",
            columns: new[] { "SchoolId", "CounterType" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_FeeHead_ClassId",
            schema: "fees",
            table: "FeeHead",
            column: "ClassId");

        migrationBuilder.CreateIndex(
            name: "IX_FeeHead_SchoolId",
            schema: "fees",
            table: "FeeHead",
            column: "SchoolId");

        migrationBuilder.CreateIndex(
            name: "IX_FeeHead_SchoolId_Code",
            schema: "fees",
            table: "FeeHead",
            columns: new[] { "SchoolId", "Code" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Payment_ReceivedByUserId",
            schema: "fees",
            table: "Payment",
            column: "ReceivedByUserId");

        migrationBuilder.CreateIndex(
            name: "IX_Payment_SchoolId",
            schema: "fees",
            table: "Payment",
            column: "SchoolId");

        migrationBuilder.CreateIndex(
            name: "IX_Payment_SchoolId_PaidAt",
            schema: "fees",
            table: "Payment",
            columns: new[] { "SchoolId", "PaidAt" });

        migrationBuilder.CreateIndex(
            name: "IX_Payment_SchoolId_ReceiptNo",
            schema: "fees",
            table: "Payment",
            columns: new[] { "SchoolId", "ReceiptNo" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Payment_StudentId",
            schema: "fees",
            table: "Payment",
            column: "StudentId");

        migrationBuilder.CreateIndex(
            name: "IX_PaymentAllocation_BillId",
            schema: "fees",
            table: "PaymentAllocation",
            column: "BillId");

        migrationBuilder.CreateIndex(
            name: "IX_PaymentAllocation_PaymentId_BillId",
            schema: "fees",
            table: "PaymentAllocation",
            columns: new[] { "PaymentId", "BillId" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_StudentFeePlan_FeeHeadId",
            schema: "fees",
            table: "StudentFeePlan",
            column: "FeeHeadId");

        migrationBuilder.CreateIndex(
            name: "IX_StudentFeePlan_SchoolId",
            schema: "fees",
            table: "StudentFeePlan",
            column: "SchoolId");

        migrationBuilder.CreateIndex(
            name: "IX_StudentFeePlan_StudentId_FeeHeadId",
            schema: "fees",
            table: "StudentFeePlan",
            columns: new[] { "StudentId", "FeeHeadId" },
            unique: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "FeeBillItem",
            schema: "fees");

        migrationBuilder.DropTable(
            name: "FeeCounter",
            schema: "fees");

        migrationBuilder.DropTable(
            name: "PaymentAllocation",
            schema: "fees");

        migrationBuilder.DropTable(
            name: "StudentFeePlan",
            schema: "fees");

        migrationBuilder.DropTable(
            name: "FeeBill",
            schema: "fees");

        migrationBuilder.DropTable(
            name: "Payment",
            schema: "fees");

        migrationBuilder.DropTable(
            name: "FeeHead",
            schema: "fees");
    }
}
