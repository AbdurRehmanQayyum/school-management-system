using Microsoft.EntityFrameworkCore;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Fees;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Domain.Entities.Fees;
using SchoolManagement.Domain.Enums.Fees;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Infrastructure.Persistence.Repositories.Fees;

public sealed class FeeHeadRepository(AppDbContext db) : IFeeHeadRepository
{
    public async Task<PagedResult<FeeHead>> ListAsync(string schoolId, bool? isActive, PageQuery page, CancellationToken ct)
    {
        var query = db.BillingFeeHeads.AsNoTracking().Where(x => x.SchoolId == schoolId);
        if (isActive.HasValue) query = query.Where(x => x.IsActive == isActive.Value);
        return new(await query.OrderBy(x => x.Name).ThenBy(x => x.Id).Skip((page.Page - 1) * page.PageSize).Take(page.PageSize).ToListAsync(ct), await query.CountAsync(ct), page.Page, page.PageSize);
    }
    public async Task<FeeHead?> GetAsync(string schoolId, string id, CancellationToken ct) => await db.BillingFeeHeads.SingleOrDefaultAsync(x => x.SchoolId == schoolId && x.Id == id, ct);
    public async Task AddAsync(string schoolId, FeeHead head, CancellationToken ct) { head.SchoolId = schoolId; await db.BillingFeeHeads.AddAsync(head, ct); }
    public async Task DeleteAsync(string schoolId, FeeHead head, CancellationToken ct)
    {
        var entity = await GetAsync(schoolId, head.Id, ct) ?? throw new Domain.Exceptions.NotFoundException("Fee head not found.");
        db.BillingFeeHeads.Remove(entity);
    }
    public async Task<bool> HasReferencesAsync(string schoolId, string id, CancellationToken ct) => await db.StudentFeePlans.AnyAsync(x => x.SchoolId == schoolId && x.FeeHeadId == id, ct) || await db.FeeBillItems.AnyAsync(x => x.Bill.SchoolId == schoolId && x.FeeHeadId == id, ct);
    public async Task<bool> HasIncompatiblePlansAsync(string schoolId, string headId, string classId, CancellationToken ct) => await db.StudentFeePlans.AnyAsync(x => x.SchoolId == schoolId && x.FeeHeadId == headId && x.Student.Section.ClassId != classId, ct);
    public async Task<FeeStudentDto?> GetStudentAsync(string schoolId, string studentId, CancellationToken ct) => await db.Students.Where(x => x.Id == studentId && x.Campus.SchoolId == schoolId && x.Section.Class.Campus.SchoolId == schoolId).Select(x => new FeeStudentDto(x.Id, x.AdmissionNo, x.Name, x.FatherName, x.Section.ClassId, x.Section.Class.Name, x.SectionId, x.Section.Name)).SingleOrDefaultAsync(ct);
    public async Task<bool> ClassExistsAsync(string schoolId, string classId, CancellationToken ct) => await db.Classes.AnyAsync(x => x.Id == classId && x.Campus.SchoolId == schoolId, ct);
    public async Task<List<StudentFeePlan>> GetPlansAsync(string schoolId, string studentId, CancellationToken ct) => await db.StudentFeePlans.Where(x => x.SchoolId == schoolId && x.StudentId == studentId && x.FeeHead.SchoolId == schoolId).Include(x => x.FeeHead).OrderBy(x => x.FeeHead.Code).ToListAsync(ct);
    public async Task ReplacePlansAsync(string schoolId, string studentId, IReadOnlyList<StudentFeePlan> plans, CancellationToken ct)
    {
        await db.StudentFeePlans.Where(x => x.SchoolId == schoolId && x.StudentId == studentId).ExecuteDeleteAsync(ct);
        foreach (var plan in plans) { plan.SchoolId = schoolId; plan.StudentId = studentId; }
        await db.StudentFeePlans.AddRangeAsync(plans, ct);
    }
    public async Task<List<StudentFeePlan>> GetGenerationPlansAsync(string schoolId, Domain.Enums.Fees.FeeFrequency frequency, string? classId, string? studentId, CancellationToken ct)
    {
        var query = db.StudentFeePlans.Where(x => x.SchoolId == schoolId && x.FeeHead.SchoolId == schoolId && x.Student.Campus.SchoolId == schoolId && x.Student.Section.Class.Campus.SchoolId == schoolId && x.Student.Status == StudentStatus.ACTIVE && x.FeeHead.IsActive && x.FeeHead.Frequency == frequency && (x.FeeHead.ClassId == null || x.FeeHead.ClassId == x.Student.Section.ClassId));
        if (classId is not null) query = query.Where(x => x.Student.Section.ClassId == classId);
        if (studentId is not null) query = query.Where(x => x.StudentId == studentId);
        return await query.Include(x => x.FeeHead).Include(x => x.Student).ThenInclude(x => x.Section).ThenInclude(x => x.Class).OrderBy(x => x.StudentId).ThenBy(x => x.FeeHead.Code).ToListAsync(ct);
    }
}
