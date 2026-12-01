using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Finance;
using SchoolManagement.Application.Interfaces.Identity;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Entities.Finance;
using SchoolManagement.Domain.Enums.Finance;
using SchoolManagement.Domain.Exceptions;
using Expense = SchoolManagement.Domain.Entities.Finance.Expense;

namespace SchoolManagement.Infrastructure.Finance;

public sealed class FinanceService(IFinanceRepository repository, IFinanceUnitOfWork work, ICurrentUserService current) : IFinanceService
{
    private string SchoolId => current.SchoolId;
    private async Task<ExpenseCategory> CategoryAsync(string id, CancellationToken ct) => await repository.GetCategoryAsync(SchoolId, id, ct) ?? throw new NotFoundException("Expense category not found.");
    private async Task<Expense> ExpenseAsync(string id, CancellationToken ct) => await repository.GetExpenseAsync(SchoolId, id, ct) ?? throw new NotFoundException("Expense not found.");
    private async Task<IncomeRecord> IncomeAsync(string id, CancellationToken ct) => await repository.GetIncomeAsync(SchoolId, id, ct) ?? throw new NotFoundException("Income record not found.");
    private static void ValidateRange(DateOnly? from, DateOnly? to) { if (from.HasValue && to.HasValue && from > to) throw new ValidationException("From date must be on or before to date."); }
    private static DateOnly ValidateEntry(decimal amount, DateOnly? date)
    {
        if (!FinanceMoney.IsPositiveAmount(amount)) throw new ValidationException("Amount must be positive with at most 16 integer digits and two decimal places.");
        if (!date.HasValue || date.Value > DateOnly.FromDateTime(DateTime.UtcNow)) throw new ValidationException("A date is required and cannot be in the future (UTC).");
        return date.Value;
    }
    private async Task CheckUserAsync(CancellationToken ct) { if (!await repository.UserExistsAsync(SchoolId, current.UserId, ct)) throw new NotFoundException("Recording user not found."); }
    public async Task<PagedResult<ExpenseCategoryDto>> GetCategoriesAsync(ExpenseCategoryFilter filter, CancellationToken ct = default)
    {
        new PageQuery(filter.Page, filter.PageSize).Validate(); var page = await repository.ListCategoriesAsync(SchoolId, filter, ct);
        return new(page.Items.Select(FinanceMapping.Category).ToList(), page.Total, page.Page, page.PageSize);
    }
    public async Task<ExpenseCategoryDto> CreateCategoryAsync(ExpenseCategoryRequest request, CancellationToken ct = default) => FinanceMapping.Category(await work.ExecuteAsync(SchoolId, async token => { var category = new ExpenseCategory { Name = request.Name.Trim(), IsActive = request.IsActive }; await repository.AddCategoryAsync(SchoolId, category, token); return category; }, ct));
    public async Task<ExpenseCategoryDto> UpdateCategoryAsync(string id, ExpenseCategoryRequest request, CancellationToken ct = default) => FinanceMapping.Category(await work.ExecuteAsync(SchoolId, async token => { var category = await CategoryAsync(id, token); category.Name = request.Name.Trim(); category.IsActive = request.IsActive; return category; }, ct));
    public async Task<ExpenseCategoryDto> SetCategoryActiveAsync(string id, bool isActive, CancellationToken ct = default) => FinanceMapping.Category(await work.ExecuteAsync(SchoolId, async token => { var category = await CategoryAsync(id, token); category.IsActive = isActive; return category; }, ct));
    public async Task DeleteCategoryAsync(string id, CancellationToken ct = default) => await work.ExecuteAsync(SchoolId, async token => { var category = await CategoryAsync(id, token); if (await repository.CategoryUsedAsync(SchoolId, id, token)) throw new ConflictException("This category is referenced by expenses. Deactivate it instead."); repository.RemoveCategory(category); return true; }, ct);
    public async Task<PagedResult<ExpenseDto>> GetExpensesAsync(ExpenseFilter filter, CancellationToken ct = default)
    {
        new PageQuery(filter.Page, filter.PageSize).Validate(); ValidateRange(filter.From, filter.To);
        if (filter.CategoryId is not null) await CategoryAsync(filter.CategoryId, ct);
        var page = await repository.ListExpensesAsync(SchoolId, filter, ct);
        return new(page.Items.Select(FinanceMapping.Expense).ToList(), page.Total, page.Page, page.PageSize);
    }
    public async Task<ExpenseDto> GetExpenseAsync(string id, CancellationToken ct = default) => FinanceMapping.Expense(await ExpenseAsync(id, ct));
    public async Task<ExpenseDto> CreateExpenseAsync(ExpenseRequest request, CancellationToken ct = default) => FinanceMapping.Expense(await work.ExecuteAsync(SchoolId, async token =>
    {
        var category = await CategoryAsync(request.CategoryId, token);
        var date = ValidateEntry(request.Amount, request.ExpenseDate);
        if (!category.IsActive) throw new ValidationException("Choose an active expense category.");
        await CheckUserAsync(token);
        var number = await work.NextNumberAsync(SchoolId, FinanceCounterType.VOUCHER, token);
        var expense = new Expense { CategoryId = category.Id, Category = category, VoucherNo = $"{number.SchoolCode}-V-{number.Sequence:D4}", ExpenseDate = date, Amount = request.Amount, Description = request.Description, PaidTo = request.PaidTo, CreatedByUserId = current.UserId };
        await repository.AddExpenseAsync(SchoolId, expense, token); return expense;
    }, ct));
    public async Task<ExpenseDto> UpdateExpenseAsync(string id, ExpenseRequest request, CancellationToken ct = default) => FinanceMapping.Expense(await work.ExecuteAsync(SchoolId, async token =>
    {
        var expense = await ExpenseAsync(id, token); var category = await CategoryAsync(request.CategoryId, token);
        var date = ValidateEntry(request.Amount, request.ExpenseDate);
        if (category.Id != expense.CategoryId && !category.IsActive) throw new ValidationException("Choose an active expense category.");
        expense.CategoryId = category.Id; expense.Category = category; expense.ExpenseDate = date; expense.Amount = request.Amount; expense.Description = request.Description; expense.PaidTo = request.PaidTo;
        return expense;
    }, ct));
    public async Task DeleteExpenseAsync(string id, CancellationToken ct = default) => await work.ExecuteAsync(SchoolId, async token => { repository.RemoveExpense(await ExpenseAsync(id, token)); return true; }, ct);
    public async Task<PagedResult<IncomeRecordDto>> GetIncomesAsync(IncomeRecordFilter filter, CancellationToken ct = default)
    {
        new PageQuery(filter.Page, filter.PageSize).Validate(); ValidateRange(filter.From, filter.To); var page = await repository.ListIncomesAsync(SchoolId, filter, ct);
        return new(page.Items.Select(FinanceMapping.Income).ToList(), page.Total, page.Page, page.PageSize);
    }
    public async Task<IncomeRecordDto> GetIncomeAsync(string id, CancellationToken ct = default) => FinanceMapping.Income(await IncomeAsync(id, ct));
    public async Task<IncomeRecordDto> CreateIncomeAsync(IncomeRecordRequest request, CancellationToken ct = default) => FinanceMapping.Income(await work.ExecuteAsync(SchoolId, async token =>
    {
        var date = ValidateEntry(request.Amount, request.IncomeDate); await CheckUserAsync(token);
        var number = await work.NextNumberAsync(SchoolId, FinanceCounterType.INCOME, token);
        var income = new IncomeRecord { IncomeNo = $"{number.SchoolCode}-I-{number.Sequence:D4}", Source = request.Source.Trim(), IncomeDate = date, Amount = request.Amount, Description = request.Description, ReceivedByUserId = current.UserId };
        await repository.AddIncomeAsync(SchoolId, income, token); return income;
    }, ct));
    public async Task<IncomeRecordDto> UpdateIncomeAsync(string id, IncomeRecordRequest request, CancellationToken ct = default) => FinanceMapping.Income(await work.ExecuteAsync(SchoolId, async token =>
    {
        var income = await IncomeAsync(id, token); income.IncomeDate = ValidateEntry(request.Amount, request.IncomeDate); income.Source = request.Source.Trim(); income.Amount = request.Amount; income.Description = request.Description; return income;
    }, ct));
    public async Task DeleteIncomeAsync(string id, CancellationToken ct = default) => await work.ExecuteAsync(SchoolId, async token => { repository.RemoveIncome(await IncomeAsync(id, token)); return true; }, ct);
    public Task<FinanceSummaryDto> GetSummaryAsync(FinanceSummaryFilter filter, CancellationToken ct = default)
    {
        DateOnly from, to;
        if (filter.Year.HasValue || filter.Month.HasValue)
        {
            if (filter.From.HasValue || filter.To.HasValue || filter.Year is not (>= 1 and <= 9999) || filter.Month is not (>= 1 and <= 12)) throw new ValidationException("Use year and month together, or from and to together.");
            from = new DateOnly(filter.Year.Value, filter.Month.Value, 1); to = new DateOnly(from.Year, from.Month, DateTime.DaysInMonth(from.Year, from.Month));
        }
        else
        {
            if (!filter.From.HasValue || !filter.To.HasValue) throw new ValidationException("Use year and month together, or from and to together.");
            from = filter.From.Value; to = filter.To.Value;
        }
        ValidateRange(from, to); return repository.GetSummaryAsync(SchoolId, from, to, ct);
    }
    public async Task<FinanceProfitLossDto> GetProfitLossAsync(int year, CancellationToken ct = default)
    {
        if (year is < 1 or > 9999) throw new ValidationException("Year must be between 1 and 9999.");
        var data = await repository.GetYearDataAsync(SchoolId, year, ct);
        var fees = data.FeeCollection.ToDictionary(x => x.Month, x => x.Amount); var other = data.OtherIncome.ToDictionary(x => x.Month, x => x.Amount); var costs = data.Expenses.ToDictionary(x => x.Month, x => x.Amount);
        var months = Enumerable.Range(1, 12).Select(month => { var fee = fees.GetValueOrDefault(month, 0.00m); var income = other.GetValueOrDefault(month, 0.00m); var expense = costs.GetValueOrDefault(month, 0.00m); return new FinanceMonthDto(month, fee, income, expense, fee + income - expense); }).ToList();
        return new(year, months, new(months.Sum(x => x.FeeCollection), months.Sum(x => x.OtherIncome), months.Sum(x => x.Expenses), months.Sum(x => x.Net)));
    }
}
