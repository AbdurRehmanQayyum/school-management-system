using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Finance;
using SchoolManagement.Domain.Entities.Finance;

namespace SchoolManagement.Application.Interfaces.Repositories;

public interface IFinanceRepository
{
    Task<PagedResult<ExpenseCategory>> ListCategoriesAsync(string schoolId, ExpenseCategoryFilter filter, CancellationToken ct);
    Task<ExpenseCategory?> GetCategoryAsync(string schoolId, string id, CancellationToken ct);
    Task<bool> CategoryUsedAsync(string schoolId, string id, CancellationToken ct);
    Task AddCategoryAsync(string schoolId, ExpenseCategory category, CancellationToken ct);
    void RemoveCategory(ExpenseCategory category);
    Task<PagedResult<Expense>> ListExpensesAsync(string schoolId, ExpenseFilter filter, CancellationToken ct);
    Task<Expense?> GetExpenseAsync(string schoolId, string id, CancellationToken ct);
    Task AddExpenseAsync(string schoolId, Expense expense, CancellationToken ct);
    void RemoveExpense(Expense expense);
    Task<PagedResult<IncomeRecord>> ListIncomesAsync(string schoolId, IncomeRecordFilter filter, CancellationToken ct);
    Task<IncomeRecord?> GetIncomeAsync(string schoolId, string id, CancellationToken ct);
    Task AddIncomeAsync(string schoolId, IncomeRecord income, CancellationToken ct);
    void RemoveIncome(IncomeRecord income);
    Task<bool> UserExistsAsync(string schoolId, string userId, CancellationToken ct);
    Task<FinanceSummaryDto> GetSummaryAsync(string schoolId, DateOnly from, DateOnly to, CancellationToken ct);
    Task<FinanceYearData> GetYearDataAsync(string schoolId, int year, CancellationToken ct);
}
