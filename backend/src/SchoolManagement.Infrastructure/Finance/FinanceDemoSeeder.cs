using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Domain.Entities.Finance;
using SchoolManagement.Domain.Enums.Finance;
using SchoolManagement.Infrastructure.Persistence;
using Expense = SchoolManagement.Domain.Entities.Finance.Expense;

namespace SchoolManagement.Infrastructure.Finance;

public static class FinanceDemoSeeder
{
    public static async Task SeedAsync(IServiceProvider services, string schoolId, CancellationToken ct)
    {
        var db = services.GetRequiredService<AppDbContext>();
        var work = services.GetRequiredService<IFinanceUnitOfWork>();
        await work.ExecuteAsync(schoolId, async token =>
        {
            var adminId = await db.Users.Where(x => x.SchoolId == schoolId && x.NormalizedUserName == "ADMIN").Select(x => x.Id).SingleAsync(token);
            var categories = await db.ExpenseCategories.Where(x => x.SchoolId == schoolId).ToListAsync(token);
            string[] names = ["Salaries", "Utilities", "Maintenance", "Stationery", "Transport", "Misc"];
            foreach (var name in names)
                if (!categories.Any(x => x.Name == name)) { var category = new ExpenseCategory { SchoolId = schoolId, Name = name }; db.ExpenseCategories.Add(category); categories.Add(category); }
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var currentMonth = new DateOnly(today.Year, today.Month, 1);
            var saved = 0;
            for (var offset = 2; offset >= 0; offset--)
            {
                var date = currentMonth.AddMonths(-offset);
                decimal[] amounts = [150000m, 20000m + offset * 750m, 2500m + offset * 200m, 1250m + offset * 50m, 3000m + offset * 100m, 750m + offset * 25m];
                for (var index = 0; index < names.Length; index++)
                {
                    var category = categories.Single(x => x.Name == names[index]);
                    if (!category.IsActive || await db.FinanceExpenses.AnyAsync(x => x.SchoolId == schoolId && x.CategoryId == category.Id && x.ExpenseDate == date, token)) continue;
                    var number = await work.NextNumberAsync(schoolId, FinanceCounterType.VOUCHER, token);
                    db.FinanceExpenses.Add(new Expense { SchoolId = schoolId, CategoryId = category.Id, Category = category, VoucherNo = $"{number.SchoolCode}-V-{number.Sequence:D4}", ExpenseDate = date, Amount = amounts[index], Description = $"DEMO finance {date:yyyy-MM}: {category.Name}", PaidTo = category.Name == "Salaries" ? "School staff" : "Demo supplier", CreatedByUserId = adminId });
                    saved++;
                }
            }
            (string Source, decimal Amount, DateOnly Date)[] income = [("Donation", 25000m, currentMonth), ("Hall Rent", 15000m, currentMonth.AddMonths(-1))];
            foreach (var row in income)
            {
                if (await db.IncomeRecords.AnyAsync(x => x.SchoolId == schoolId && x.Source == row.Source && x.IncomeDate == row.Date, token)) continue;
                var number = await work.NextNumberAsync(schoolId, FinanceCounterType.INCOME, token);
                db.IncomeRecords.Add(new IncomeRecord { SchoolId = schoolId, IncomeNo = $"{number.SchoolCode}-I-{number.Sequence:D4}", Source = row.Source, IncomeDate = row.Date, Amount = row.Amount, Description = $"DEMO finance {row.Date:yyyy-MM}: {row.Source}", ReceivedByUserId = adminId });
                saved++;
            }
            return saved;
        }, ct);
    }
}
