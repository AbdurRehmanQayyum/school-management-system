using Microsoft.EntityFrameworkCore;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Fees;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Domain.Entities.Fees;
using SchoolManagement.Domain.Enums.Fees;
using SchoolManagement.Infrastructure.Fees;

namespace SchoolManagement.Infrastructure.Persistence.Repositories.Fees;

public sealed class BillRepository(AppDbContext db) : IBillRepository
{
    private IQueryable<FeeBill> Scoped(string schoolId) => db.FeeBills.Where(x => x.SchoolId == schoolId);
    private static IQueryable<FeeBill> WithStudent(IQueryable<FeeBill> query) => query.Include(x => x.Student).ThenInclude(x => x.Section).ThenInclude(x => x.Class);
    public async Task<PagedResult<FeeBill>> ListAsync(string schoolId, BillFilter filters, CancellationToken ct)
    {
        var query = Scoped(schoolId).AsNoTracking();
        if (filters.StudentId is not null) query = query.Where(x => x.StudentId == filters.StudentId);
        if (filters.ClassId is not null) query = query.Where(x => x.Student.Section.ClassId == filters.ClassId);
        if (filters.Year.HasValue) query = query.Where(x => x.Year == filters.Year);
        if (filters.Month.HasValue) query = query.Where(x => x.Month == filters.Month);
        if (filters.Status.HasValue) query = query.Where(x => x.Status == filters.Status);
        var total = await query.CountAsync(ct);
        return new(await WithStudent(query).OrderByDescending(x => x.Year).ThenByDescending(x => x.Month).ThenBy(x => x.BillNo).Skip((filters.Page - 1) * filters.PageSize).Take(filters.PageSize).ToListAsync(ct), total, filters.Page, filters.PageSize);
    }
    public async Task<FeeBill?> GetAsync(string schoolId, string id, CancellationToken ct) => await WithStudent(Scoped(schoolId)).Include(x => x.Items).Include(x => x.Allocations).ThenInclude(x => x.Payment).AsSplitQuery().SingleOrDefaultAsync(x => x.Id == id, ct);
    public async Task<bool> ExistsAsync(string schoolId, string studentId, FeeFrequency frequency, int year, int month, CancellationToken ct) => await Scoped(schoolId).AnyAsync(x => x.StudentId == studentId && x.Frequency == frequency && (frequency == FeeFrequency.ONE_TIME || x.Year == year && x.Month == month), ct);
    public async Task AddAsync(string schoolId, FeeBill bill, CancellationToken ct) { bill.SchoolId = schoolId; await db.FeeBills.AddAsync(bill, ct); }
    public async Task<List<FeeBill>> GetOutstandingAsync(string schoolId, string studentId, CancellationToken ct) => await WithStudent(Scoped(schoolId)).Where(x => x.StudentId == studentId && (x.Status == BillStatus.UNPAID || x.Status == BillStatus.PARTIALLY_PAID) && x.NetAmount > x.PaidAmount).OrderBy(x => x.DueDate).ThenBy(x => x.CreatedAt).ThenBy(x => x.BillNo).ToListAsync(ct);
    public async Task<PagedResult<DefaulterDto>> DefaultersAsync(string schoolId, DefaulterFilter filters, CancellationToken ct)
    {
        var asOf = filters.AsOf ?? DateOnly.FromDateTime(DateTime.UtcNow);
        var query = Scoped(schoolId).AsNoTracking().Where(x => x.DueDate < asOf && (x.Status == BillStatus.UNPAID || x.Status == BillStatus.PARTIALLY_PAID));
        if (filters.ClassId is not null) query = query.Where(x => x.Student.Section.ClassId == filters.ClassId);
        if (filters.Year.HasValue) query = query.Where(x => x.Year == filters.Year);
        if (filters.Month.HasValue) query = query.Where(x => x.Month == filters.Month);
        var grouped = query.GroupBy(x => new { x.StudentId, x.Student.AdmissionNo, x.Student.Name, x.Student.FatherName, ClassId = x.Student.Section.ClassId, ClassName = x.Student.Section.Class.Name, x.Student.SectionId, SectionName = x.Student.Section.Name }).Select(group => new { group.Key, OverdueCount = group.Count(), TotalDue = group.Sum(x => x.NetAmount - x.PaidAmount), OldestDueDate = group.Min(x => x.DueDate) });
        var total = await grouped.CountAsync(ct);
        var rows = await grouped.OrderByDescending(x => x.TotalDue).ThenBy(x => x.Key.StudentId).Skip((filters.Page - 1) * filters.PageSize).Take(filters.PageSize).ToListAsync(ct);
        return new(rows.Select(x => new DefaulterDto(new FeeStudentDto(x.Key.StudentId, x.Key.AdmissionNo, x.Key.Name, x.Key.FatherName, x.Key.ClassId, x.Key.ClassName, x.Key.SectionId, x.Key.SectionName), x.OverdueCount, x.TotalDue, x.OldestDueDate)).ToList(), total, filters.Page, filters.PageSize);
    }
}
