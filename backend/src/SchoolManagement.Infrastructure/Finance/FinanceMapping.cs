using SchoolManagement.Application.DTOs.Finance;
using SchoolManagement.Domain.Entities.Finance;
using Expense = SchoolManagement.Domain.Entities.Finance.Expense;

namespace SchoolManagement.Infrastructure.Finance;

internal static class FinanceMapping
{
    public static ExpenseCategoryDto Category(ExpenseCategory x) => new(x.Id, x.Name, x.IsActive, x.CreatedAt, x.UpdatedAt);
    public static ExpenseDto Expense(Expense x) => new(x.Id, x.CategoryId, x.Category.Name, x.VoucherNo, x.ExpenseDate, x.Amount, x.Description, x.PaidTo, x.CreatedByUserId, x.CreatedAt, x.UpdatedAt);
    public static IncomeRecordDto Income(IncomeRecord x) => new(x.Id, x.IncomeNo, x.Source, x.IncomeDate, x.Amount, x.Description, x.ReceivedByUserId, x.CreatedAt, x.UpdatedAt);
}
