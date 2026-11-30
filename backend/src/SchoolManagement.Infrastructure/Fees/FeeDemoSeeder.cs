using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using SchoolManagement.Application.DTOs.Fees;
using SchoolManagement.Application.Interfaces.Identity;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Domain.Enums.Fees;
using SchoolManagement.Infrastructure.Persistence;

namespace SchoolManagement.Infrastructure.Fees;

public static class FeeDemoSeeder
{
    public static async Task SeedAsync(IServiceProvider services, string schoolId, CancellationToken ct)
    {
        var db = services.GetRequiredService<AppDbContext>();
        var userId = await db.Users.Where(x => x.SchoolId == schoolId && x.NormalizedUserName == "ADMIN").Select(x => x.Id).SingleAsync(ct);
        var service = new FeeService(services.GetRequiredService<IFeeHeadRepository>(), services.GetRequiredService<IBillRepository>(), services.GetRequiredService<IPaymentRepository>(), services.GetRequiredService<IFeeUnitOfWork>(), new SeedUser(schoolId, userId));
        var definitions = new[] { new FeeHeadRequest("Admission", "ADMISSION", null, 15000m, FeeFrequency.ONE_TIME), new FeeHeadRequest("Tuition", "TUITION", null, 3500m, FeeFrequency.MONTHLY), new FeeHeadRequest("Exam Fee", "EXAM", null, 500m, FeeFrequency.MONTHLY), new FeeHeadRequest("Transport", "TRANSPORT", null, 1000m, FeeFrequency.MONTHLY) };
        var ids = new Dictionary<string, string>();
        foreach (var definition in definitions)
        {
            var existing = await db.BillingFeeHeads.AsNoTracking().Where(x => x.SchoolId == schoolId && x.Code == definition.Code).Select(x => x.Id).SingleOrDefaultAsync(ct);
            ids[definition.Code] = existing ?? (await service.CreateHeadAsync(definition, ct)).Id;
        }
        var students = await db.Students.Where(x => x.Campus.SchoolId == schoolId).OrderBy(x => x.AdmissionNo).Select(x => x.Id).ToListAsync(ct);
        for (var index = 0; index < students.Count; index++)
        {
            if (await db.StudentFeePlans.AnyAsync(x => x.SchoolId == schoolId && x.StudentId == students[index], ct)) continue;
            var items = new List<FeePlanItemRequest> { new(ids["TUITION"]), new(ids["EXAM"]), new(ids["TRANSPORT"], index % 5 == 0 ? DiscountType.PERCENT : DiscountType.NONE, index % 5 == 0 ? 10m : 0m, index % 5 == 0 ? "Demo transport concession" : null) };
            if (index < 2) items.Add(new(ids["ADMISSION"]));
            await service.ReplaceStudentPlanAsync(students[index], new ReplaceFeePlanRequest(items), ct);
        }
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        // Make the report useful even when seeding before the default due day.
        var due = today.Day > 10 ? new DateOnly(today.Year, today.Month, 10) : today.AddDays(-1);
        await service.GenerateBillsAsync(new GenerateBillsRequest(FeeFrequency.MONTHLY, today.Year, today.Month, DueDate: due), ct);
        for (var index = 0; index < Math.Min(2, students.Count); index++)
        {
            var marker = $"DEMO seed {(index == 0 ? "full" : "partial")} {today.Year:D4}{today.Month:D2}";
            if (await db.FeePayments.AnyAsync(x => x.SchoolId == schoolId && x.Note == marker, ct)) continue;
            var bill = await db.FeeBills.AsNoTracking().Where(x => x.SchoolId == schoolId && x.StudentId == students[index] && x.Frequency == FeeFrequency.MONTHLY && x.Year == today.Year && x.Month == today.Month).SingleOrDefaultAsync(ct);
            if (bill is null || bill.PaidAmount != 0 || bill.Status == BillStatus.WAIVED || bill.NetAmount == 0) continue;
            var amount = index == 0 ? bill.NetAmount : Domain.Entities.Fees.FeeMoney.Round(bill.NetAmount / 2);
            await service.RecordPaymentAsync(new RecordPaymentRequest(students[index], amount, FeePaymentMethod.CASH, marker, [new AllocationRequest(bill.Id, amount)]), ct);
        }
    }
    private sealed class SeedUser(string schoolId, string userId) : ICurrentUserService
    {
        public string UserId => userId;
        public string SchoolId => schoolId;
        public Domain.Enums.Role Role => Domain.Enums.Role.PRINCIPAL;
    }
}
