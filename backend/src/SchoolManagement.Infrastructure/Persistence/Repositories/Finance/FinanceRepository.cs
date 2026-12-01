using System.Data;
using Microsoft.EntityFrameworkCore;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Finance;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Domain.Entities.Finance;
using Expense = SchoolManagement.Domain.Entities.Finance.Expense;
using Payment = SchoolManagement.Domain.Entities.Fees.Payment;

namespace SchoolManagement.Infrastructure.Persistence.Repositories.Finance;

public sealed class FinanceRepository(AppDbContext db) : IFinanceRepository
{
    private IQueryable<ExpenseCategory> Categories(string schoolId) => db.ExpenseCategories.Where(x => x.SchoolId == schoolId);
    private IQueryable<Expense> Expenses(string schoolId) => db.FinanceExpenses.Where(x => x.SchoolId == schoolId);
    private IQueryable<IncomeRecord> Incomes(string schoolId) => db.IncomeRecords.Where(x => x.SchoolId == schoolId);
    private IQueryable<Payment> Payments(string schoolId, DateOnly from, DateOnly to)
    {
        var start = from.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
        var query = db.FeePayments.AsNoTracking().Where(x => x.SchoolId == schoolId && x.PaidAt >= start);
        if (to != DateOnly.MaxValue)
        {
            var end = to.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
            query = query.Where(x => x.PaidAt < end);
        }
        return query;
    }
    public async Task<PagedResult<ExpenseCategory>> ListCategoriesAsync(string schoolId, ExpenseCategoryFilter filter, CancellationToken ct)
    {
        var query = Categories(schoolId).AsNoTracking();
        if (filter.IsActive.HasValue) query = query.Where(x => x.IsActive == filter.IsActive);
        return new(await query.OrderBy(x => x.Name).ThenBy(x => x.Id).Skip((filter.Page - 1) * filter.PageSize).Take(filter.PageSize).ToListAsync(ct), await query.CountAsync(ct), filter.Page, filter.PageSize);
    }
    public Task<ExpenseCategory?> GetCategoryAsync(string schoolId, string id, CancellationToken ct) => Categories(schoolId).SingleOrDefaultAsync(x => x.Id == id, ct);
    public Task<bool> CategoryUsedAsync(string schoolId, string id, CancellationToken ct) => Expenses(schoolId).AnyAsync(x => x.CategoryId == id, ct);
    public async Task AddCategoryAsync(string schoolId, ExpenseCategory category, CancellationToken ct) { category.SchoolId = schoolId; await db.ExpenseCategories.AddAsync(category, ct); }
    public void RemoveCategory(ExpenseCategory category) => db.ExpenseCategories.Remove(category);
    public async Task<PagedResult<Expense>> ListExpensesAsync(string schoolId, ExpenseFilter filter, CancellationToken ct)
    {
        var query = Expenses(schoolId).AsNoTracking();
        if (filter.CategoryId is not null) query = query.Where(x => x.CategoryId == filter.CategoryId);
        if (filter.From.HasValue) query = query.Where(x => x.ExpenseDate >= filter.From);
        if (filter.To.HasValue) query = query.Where(x => x.ExpenseDate <= filter.To);
        return new(await query.Include(x => x.Category).OrderByDescending(x => x.ExpenseDate).ThenByDescending(x => x.CreatedAt).ThenBy(x => x.Id).Skip((filter.Page - 1) * filter.PageSize).Take(filter.PageSize).ToListAsync(ct), await query.CountAsync(ct), filter.Page, filter.PageSize);
    }
    public Task<Expense?> GetExpenseAsync(string schoolId, string id, CancellationToken ct) => Expenses(schoolId).Include(x => x.Category).SingleOrDefaultAsync(x => x.Id == id, ct);
    public async Task AddExpenseAsync(string schoolId, Expense expense, CancellationToken ct) { expense.SchoolId = schoolId; await db.FinanceExpenses.AddAsync(expense, ct); }
    public void RemoveExpense(Expense expense) => db.FinanceExpenses.Remove(expense);
    public async Task<PagedResult<IncomeRecord>> ListIncomesAsync(string schoolId, IncomeRecordFilter filter, CancellationToken ct)
    {
        var query = Incomes(schoolId).AsNoTracking();
        if (filter.From.HasValue) query = query.Where(x => x.IncomeDate >= filter.From);
        if (filter.To.HasValue) query = query.Where(x => x.IncomeDate <= filter.To);
        return new(await query.OrderByDescending(x => x.IncomeDate).ThenByDescending(x => x.CreatedAt).ThenBy(x => x.Id).Skip((filter.Page - 1) * filter.PageSize).Take(filter.PageSize).ToListAsync(ct), await query.CountAsync(ct), filter.Page, filter.PageSize);
    }
    public Task<IncomeRecord?> GetIncomeAsync(string schoolId, string id, CancellationToken ct) => Incomes(schoolId).SingleOrDefaultAsync(x => x.Id == id, ct);
    public async Task AddIncomeAsync(string schoolId, IncomeRecord income, CancellationToken ct) { income.SchoolId = schoolId; await db.IncomeRecords.AddAsync(income, ct); }
    public void RemoveIncome(IncomeRecord income) => db.IncomeRecords.Remove(income);
    public Task<bool> UserExistsAsync(string schoolId, string userId, CancellationToken ct) => db.Users.AnyAsync(x => x.SchoolId == schoolId && x.Id == userId, ct);
    public async Task<FinanceSummaryDto> GetSummaryAsync(string schoolId, DateOnly from, DateOnly to, CancellationToken ct)
    {
        // One snapshot keeps fee, income and expense totals mutually consistent.
        await using var snapshot = await db.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead, ct);
        var fees = await Payments(schoolId, from, to).SumAsync(x => (decimal?)x.Amount, ct) ?? 0.00m;
        var other = await Incomes(schoolId).Where(x => x.IncomeDate >= from && x.IncomeDate <= to).SumAsync(x => (decimal?)x.Amount, ct) ?? 0.00m;
        var categories = await Expenses(schoolId).AsNoTracking().Where(x => x.ExpenseDate >= from && x.ExpenseDate <= to).GroupBy(x => new { x.CategoryId, x.Category.Name }).OrderBy(group => group.Key.Name).ThenBy(group => group.Key.CategoryId).Select(group => new FinanceCategoryTotalDto(group.Key.CategoryId, group.Key.Name, group.Sum(x => x.Amount))).ToListAsync(ct);
        await snapshot.CommitAsync(ct);
        var total = categories.Sum(x => x.Total);
        return new(from, to, new(fees, other, fees + other), new(total, categories), fees + other - total);
    }
    public async Task<FinanceYearData> GetYearDataAsync(string schoolId, int year, CancellationToken ct)
    {
        var from = new DateOnly(year, 1, 1); var to = new DateOnly(year, 12, 31);
        await using var snapshot = await db.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead, ct);
        var fees = await Payments(schoolId, from, to).GroupBy(x => x.PaidAt.Month).Select(group => new FinanceMonthAmount(group.Key, group.Sum(x => x.Amount))).ToListAsync(ct);
        var other = await Incomes(schoolId).AsNoTracking().Where(x => x.IncomeDate >= from && x.IncomeDate <= to).GroupBy(x => x.IncomeDate.Month).Select(group => new FinanceMonthAmount(group.Key, group.Sum(x => x.Amount))).ToListAsync(ct);
        var expenses = await Expenses(schoolId).AsNoTracking().Where(x => x.ExpenseDate >= from && x.ExpenseDate <= to).GroupBy(x => x.ExpenseDate.Month).Select(group => new FinanceMonthAmount(group.Key, group.Sum(x => x.Amount))).ToListAsync(ct);
        await snapshot.CommitAsync(ct);
        return new(fees, other, expenses);
    }
}
