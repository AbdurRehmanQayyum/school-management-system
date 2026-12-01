using System.Text.Json.Serialization;

namespace SchoolManagement.Application.DTOs.Finance;

public sealed record ExpenseCategoryRequest(string Name, bool IsActive = true);
public sealed record ExpenseCategoryActiveRequest([property: JsonRequired] bool IsActive);
public sealed record ExpenseCategoryDto(string Id, string Name, bool IsActive, DateTime CreatedAt, DateTime UpdatedAt);
public sealed record ExpenseCategoryFilter(bool? IsActive = null, int Page = 1, int PageSize = 20);
public sealed record ExpenseRequest(string CategoryId, DateOnly? ExpenseDate, decimal Amount, string? Description = null, string? PaidTo = null);
public sealed record ExpenseDto(string Id, string CategoryId, string CategoryName, string VoucherNo, DateOnly ExpenseDate, decimal Amount, string? Description, string? PaidTo, string? CreatedByUserId, DateTime CreatedAt, DateTime UpdatedAt);
public sealed record ExpenseFilter(string? CategoryId = null, DateOnly? From = null, DateOnly? To = null, int Page = 1, int PageSize = 20);
public sealed record IncomeRecordRequest(string Source, DateOnly? IncomeDate, decimal Amount, string? Description = null);
public sealed record IncomeRecordDto(string Id, string IncomeNo, string Source, DateOnly IncomeDate, decimal Amount, string? Description, string? ReceivedByUserId, DateTime CreatedAt, DateTime UpdatedAt);
public sealed record IncomeRecordFilter(DateOnly? From = null, DateOnly? To = null, int Page = 1, int PageSize = 20);
public sealed record FinanceSummaryFilter(int? Year = null, int? Month = null, DateOnly? From = null, DateOnly? To = null);
public sealed record FinanceIncomeDto(decimal FeeCollection, decimal OtherIncome, decimal Total);
public sealed record FinanceCategoryTotalDto(string CategoryId, string Name, decimal Total);
public sealed record FinanceExpensesDto(decimal Total, IReadOnlyList<FinanceCategoryTotalDto> ByCategory);
public sealed record FinanceSummaryDto(DateOnly From, DateOnly To, FinanceIncomeDto Income, FinanceExpensesDto Expenses, decimal Net);
public sealed record FinanceMonthDto(int Month, decimal FeeCollection, decimal OtherIncome, decimal Expenses, decimal Net);
public sealed record FinanceTotalsDto(decimal FeeCollection, decimal OtherIncome, decimal Expenses, decimal Net);
public sealed record FinanceProfitLossDto(int Year, IReadOnlyList<FinanceMonthDto> Months, FinanceTotalsDto Totals);
public sealed record FinanceMonthAmount(int Month, decimal Amount);
public sealed record FinanceYearData(IReadOnlyList<FinanceMonthAmount> FeeCollection, IReadOnlyList<FinanceMonthAmount> OtherIncome, IReadOnlyList<FinanceMonthAmount> Expenses);
