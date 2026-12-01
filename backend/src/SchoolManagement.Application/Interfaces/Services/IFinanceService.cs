using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Finance;

namespace SchoolManagement.Application.Interfaces.Services;

public interface IFinanceService
{
    Task<PagedResult<ExpenseCategoryDto>> GetCategoriesAsync(ExpenseCategoryFilter filter, CancellationToken ct = default);
    Task<ExpenseCategoryDto> CreateCategoryAsync(ExpenseCategoryRequest request, CancellationToken ct = default);
    Task<ExpenseCategoryDto> UpdateCategoryAsync(string id, ExpenseCategoryRequest request, CancellationToken ct = default);
    Task<ExpenseCategoryDto> SetCategoryActiveAsync(string id, bool isActive, CancellationToken ct = default);
    Task DeleteCategoryAsync(string id, CancellationToken ct = default);
    Task<PagedResult<ExpenseDto>> GetExpensesAsync(ExpenseFilter filter, CancellationToken ct = default);
    Task<ExpenseDto> GetExpenseAsync(string id, CancellationToken ct = default);
    Task<ExpenseDto> CreateExpenseAsync(ExpenseRequest request, CancellationToken ct = default);
    Task<ExpenseDto> UpdateExpenseAsync(string id, ExpenseRequest request, CancellationToken ct = default);
    Task DeleteExpenseAsync(string id, CancellationToken ct = default);
    Task<PagedResult<IncomeRecordDto>> GetIncomesAsync(IncomeRecordFilter filter, CancellationToken ct = default);
    Task<IncomeRecordDto> GetIncomeAsync(string id, CancellationToken ct = default);
    Task<IncomeRecordDto> CreateIncomeAsync(IncomeRecordRequest request, CancellationToken ct = default);
    Task<IncomeRecordDto> UpdateIncomeAsync(string id, IncomeRecordRequest request, CancellationToken ct = default);
    Task DeleteIncomeAsync(string id, CancellationToken ct = default);
    Task<FinanceSummaryDto> GetSummaryAsync(FinanceSummaryFilter filter, CancellationToken ct = default);
    Task<FinanceProfitLossDto> GetProfitLossAsync(int year, CancellationToken ct = default);
}
