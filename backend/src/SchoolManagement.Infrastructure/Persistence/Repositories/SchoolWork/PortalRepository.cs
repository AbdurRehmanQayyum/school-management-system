using Microsoft.EntityFrameworkCore;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums.Exams;
using SchoolManagement.Domain.Enums.Fees;

namespace SchoolManagement.Infrastructure.Persistence.Repositories.SchoolWork;

public sealed class PortalRepository(AppDbContext db) : IPortalRepository
{
    public async Task<Student?> ResolveChildAsync(string schoolId, string userId, CancellationToken ct)
    {
        // Resolve in the safe direction: unique JWT subject -> current user -> linked child.
        // Active status and current role are rechecked even for a previously issued token.
        var studentId = await db.Users.Where(user => user.Id == userId && user.SchoolId == schoolId && user.IsActive &&
            db.UserRoles.Any(link => link.UserId == user.Id && db.Roles.Any(role => role.Id == link.RoleId && role.NormalizedName == "PARENT")))
            .Select(x => x.StudentId).SingleOrDefaultAsync(ct);
        if (studentId is null) return null;
        return await db.Students.AsNoTracking().Include(x => x.Section).ThenInclude(x => x.Class)
            .SingleOrDefaultAsync(x => x.Id == studentId && x.Campus.SchoolId == schoolId && x.Section.Class.Campus.SchoolId == schoolId, ct);
    }
    public async Task<decimal> OutstandingFeesAsync(string schoolId, string studentId, CancellationToken ct) => await db.FeeBills.Where(x => x.SchoolId == schoolId && x.StudentId == studentId && (x.Status == BillStatus.UNPAID || x.Status == BillStatus.PARTIALLY_PAID)).SumAsync(x => (decimal?)(x.NetAmount - x.PaidAmount), ct) ?? 0m;
    public Task<bool> OwnsBillAsync(string schoolId, string studentId, string billId, CancellationToken ct) => db.FeeBills.AnyAsync(x => x.SchoolId == schoolId && x.StudentId == studentId && x.Id == billId, ct);
    private IQueryable<SchoolManagement.Domain.Entities.Exams.Exam> Published(string schoolId, string classId) => db.Examinations.AsNoTracking().Where(x => x.SchoolId == schoolId && x.Status == ExamStatus.PUBLISHED &&
        db.ExamSubjects.Any(subject => subject.SchoolId == schoolId && subject.ExamId == x.Id && subject.ClassId == classId));
    public async Task<PagedResult<string>> PublishedExamIdsAsync(string schoolId, string classId, PageQuery page, CancellationToken ct)
    {
        var query = Published(schoolId, classId);
        return new(await query.OrderByDescending(x => x.StartDate).ThenByDescending(x => x.CreatedAt).ThenBy(x => x.Id).Skip((page.Page - 1) * page.PageSize).Take(page.PageSize).Select(x => x.Id).ToListAsync(ct), await query.CountAsync(ct), page.Page, page.PageSize);
    }
    public Task<bool> PublishedExamAsync(string schoolId, string classId, string examId, CancellationToken ct) => Published(schoolId, classId).AnyAsync(x => x.Id == examId, ct);
}
