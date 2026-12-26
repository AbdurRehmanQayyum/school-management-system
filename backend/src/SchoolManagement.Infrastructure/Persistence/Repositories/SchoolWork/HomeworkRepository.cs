using Microsoft.EntityFrameworkCore;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Homework;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Entities.SchoolWork;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Infrastructure.Persistence.Repositories.SchoolWork;

public sealed class HomeworkRepository(AppDbContext db, ITeacherScopeResolver scope) : IHomeworkRepository
{
    public async Task<PagedResult<Homework>> ListAsync(string schoolId, HomeworkFilter filter, bool dueDateOrder, CancellationToken ct)
    {
        var query = db.AssignedHomework.AsNoTracking().Where(x => x.SchoolId == schoolId);
        var assignments = await scope.EffectiveAssignmentsAsync(ct);
        if (assignments is not null)
        {
            var groups = assignments.Select(x => x.ClassId + "|" + x.SectionId).Distinct().ToArray();
            query = query.Where(x => groups.Contains(x.ClassId + "|" + x.SectionId));
        }
        if (filter.ClassId is not null) query = query.Where(x => x.ClassId == filter.ClassId);
        if (filter.SectionId is not null) query = query.Where(x => x.SectionId == filter.SectionId);
        if (filter.SubjectId is not null) query = query.Where(x => x.SubjectId == filter.SubjectId);
        if (filter.From.HasValue) query = query.Where(x => x.AssignedDate >= filter.From);
        if (filter.To.HasValue) query = query.Where(x => x.AssignedDate <= filter.To);
        var ordered = dueDateOrder ? query.OrderBy(x => x.DueDate).ThenBy(x => x.Id) : query.OrderByDescending(x => x.AssignedDate).ThenByDescending(x => x.CreatedAt).ThenBy(x => x.Id);
        return new(await ordered.Skip((filter.Page - 1) * filter.PageSize).Take(filter.PageSize).ToListAsync(ct), await query.CountAsync(ct), filter.Page, filter.PageSize);
    }
    public Task<Homework?> GetAsync(string schoolId, string id, CancellationToken ct) => db.AssignedHomework.SingleOrDefaultAsync(x => x.SchoolId == schoolId && x.Id == id, ct);
    public async Task ValidateReferencesAsync(string schoolId, string? classId, string? sectionId, string? subjectId, CancellationToken ct)
    {
        if (classId is not null && !await db.Classes.AnyAsync(x => x.Id == classId && x.Campus.SchoolId == schoolId, ct)) throw new NotFoundException("Class not found.");
        if (sectionId is not null)
        {
            var section = await db.Sections.Where(x => x.Id == sectionId && x.Class.Campus.SchoolId == schoolId).Select(x => new { x.ClassId }).SingleOrDefaultAsync(ct) ?? throw new NotFoundException("Section not found.");
            if (classId is not null && section.ClassId != classId) throw new ValidationException("Section must belong to the selected class.");
        }
        if (subjectId is not null)
        {
            var subject = await db.Subjects.Where(x => x.Id == subjectId && x.Class.Campus.SchoolId == schoolId).Select(x => new { x.ClassId }).SingleOrDefaultAsync(ct) ?? throw new NotFoundException("Subject not found.");
            if (classId is not null && subject.ClassId != classId) throw new ValidationException("Subject must belong to the selected class.");
        }
    }
    public Task<bool> UserExistsAsync(string schoolId, string userId, CancellationToken ct) => db.Users.AnyAsync(x => x.SchoolId == schoolId && x.Id == userId && x.IsActive, ct);
    public void Add(Homework homework) => db.AssignedHomework.Add(homework);
    public void Remove(Homework homework) => db.AssignedHomework.Remove(homework);
    public async Task SaveAsync(CancellationToken ct) => await db.SaveChangesAsync(ct);
}
