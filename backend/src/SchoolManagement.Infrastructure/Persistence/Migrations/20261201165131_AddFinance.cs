using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SchoolManagement.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class AddFinance : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.EnsureSchema(
            name: "finance");

        migrationBuilder.CreateTable(
            name: "ExpenseCategory",
            schema: "finance",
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
                table.PrimaryKey("PK_Finance_ExpenseCategory", x => x.Id);
                table.ForeignKey(
                    name: "FK_ExpenseCategory_School_SchoolId",
                    column: x => x.SchoolId,
                    principalTable: "School",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "FinanceCounter",
            schema: "finance",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SchoolId = table.Column<string>(type: "text", nullable: false),
                CounterType = table.Column<string>(type: "text", nullable: false),
                CurrentValue = table.Column<int>(type: "integer", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Finance_FinanceCounter", x => x.Id);
                table.ForeignKey(
                    name: "FK_FinanceCounter_School_SchoolId",
                    column: x => x.SchoolId,
                    principalTable: "School",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "IncomeRecord",
            schema: "finance",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SchoolId = table.Column<string>(type: "text", nullable: false),
                IncomeNo = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                Source = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                IncomeDate = table.Column<DateOnly>(type: "date", nullable: false),
                Amount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                Description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                ReceivedByUserId = table.Column<string>(type: "text", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Finance_IncomeRecord", x => x.Id);
                table.ForeignKey(
                    name: "FK_IncomeRecord_AspNetUsers_ReceivedByUserId",
                    column: x => x.ReceivedByUserId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_IncomeRecord_School_SchoolId",
                    column: x => x.SchoolId,
                    principalTable: "School",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "Expense",
            schema: "finance",
            columns: table => new
            {
                Id = table.Column<string>(type: "text", nullable: false),
                SchoolId = table.Column<string>(type: "text", nullable: false),
                CategoryId = table.Column<string>(type: "text", nullable: false),
                VoucherNo = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                ExpenseDate = table.Column<DateOnly>(type: "date", nullable: false),
                Amount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                Description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                PaidTo = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                CreatedByUserId = table.Column<string>(type: "text", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Finance_Expense", x => x.Id);
                table.ForeignKey(
                    name: "FK_Expense_AspNetUsers_CreatedByUserId",
                    column: x => x.CreatedByUserId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_Expense_ExpenseCategory_CategoryId",
                    column: x => x.CategoryId,
                    principalSchema: "finance",
                    principalTable: "ExpenseCategory",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_Expense_School_SchoolId",
                    column: x => x.SchoolId,
                    principalTable: "School",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateIndex(
            name: "IX_Expense_CategoryId",
            schema: "finance",
            table: "Expense",
            column: "CategoryId");

        migrationBuilder.CreateIndex(
            name: "IX_Expense_CreatedByUserId",
            schema: "finance",
            table: "Expense",
            column: "CreatedByUserId");

        migrationBuilder.CreateIndex(
            name: "IX_Expense_SchoolId_CategoryId_ExpenseDate",
            schema: "finance",
            table: "Expense",
            columns: new[] { "SchoolId", "CategoryId", "ExpenseDate" });

        migrationBuilder.CreateIndex(
            name: "IX_Expense_SchoolId_ExpenseDate",
            schema: "finance",
            table: "Expense",
            columns: new[] { "SchoolId", "ExpenseDate" });

        migrationBuilder.CreateIndex(
            name: "UX_Expense_School_Voucher",
            schema: "finance",
            table: "Expense",
            columns: new[] { "SchoolId", "VoucherNo" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "UX_ExpenseCategory_School_Name",
            schema: "finance",
            table: "ExpenseCategory",
            columns: new[] { "SchoolId", "Name" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "UX_FinanceCounter_School_Type",
            schema: "finance",
            table: "FinanceCounter",
            columns: new[] { "SchoolId", "CounterType" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_IncomeRecord_ReceivedByUserId",
            schema: "finance",
            table: "IncomeRecord",
            column: "ReceivedByUserId");

        migrationBuilder.CreateIndex(
            name: "IX_IncomeRecord_SchoolId_IncomeDate",
            schema: "finance",
            table: "IncomeRecord",
            columns: new[] { "SchoolId", "IncomeDate" });

        migrationBuilder.CreateIndex(
            name: "UX_IncomeRecord_School_Number",
            schema: "finance",
            table: "IncomeRecord",
            columns: new[] { "SchoolId", "IncomeNo" },
            unique: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "Expense",
            schema: "finance");

        migrationBuilder.DropTable(
            name: "FinanceCounter",
            schema: "finance");

        migrationBuilder.DropTable(
            name: "IncomeRecord",
            schema: "finance");

        migrationBuilder.DropTable(
            name: "ExpenseCategory",
            schema: "finance");
    }
}
