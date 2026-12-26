using Microsoft.EntityFrameworkCore;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Teachers;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Domain.Entities.Teaching;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Infrastructure.Persistence.Repositories.Teaching;

public sealed class TeacherRepository(AppDbContext db) : ITeacherRepository
{
    public async Task<PagedResult<Teacher>> ListAsync(string schoolId, TeacherFilter filter, CancellationToken ct)
    {
        var query = db.TeachingTeachers.AsNoTracking().Where(x => x.SchoolId == schoolId);
        if (!string.IsNullOrWhiteSpace(filter.Search)) { var search = filter.Search.Trim(); query = query.Where(x => x.Name.ToLower().Contains(search.ToLower())); }
        if (filter.IsActive.HasValue) query = query.Where(x => x.IsActive == filter.IsActive);
        return new(await query.OrderBy(x => x.Name).ThenBy(x => x.Id).Skip((filter.Page - 1) * filter.PageSize).Take(filter.PageSize).ToListAsync(ct), await query.CountAsync(ct), filter.Page, filter.PageSize);
    }
    public Task<Teacher?> GetAsync(string schoolId, string id, CancellationToken ct) => db.TeachingTeachers.FirstOrDefaultAsync(x => x.SchoolId == schoolId && x.Id == id, ct);
    public Task<bool> HasAccountAsync(string schoolId, string teacherId, CancellationToken ct) => db.Users.AnyAsync(x => x.SchoolId == schoolId && x.TeacherId == teacherId, ct);
    public Task<bool> HasAssignmentsAsync(string schoolId, string teacherId, CancellationToken ct) => db.TeachingAssignments.AnyAsync(x => x.SchoolId == schoolId && x.TeacherId == teacherId, ct);
    public async Task ValidateGroupAsync(string schoolId, string classId, string sectionId, CancellationToken ct)
    {
        if (!await db.Classes.AnyAsync(x => x.Id == classId && x.Campus.SchoolId == schoolId, ct)) throw new NotFoundException("Class not found.");
        var parent = await db.Sections.Where(x => x.Id == sectionId && x.Class.Campus.SchoolId == schoolId).Select(x => x.ClassId).FirstOrDefaultAsync(ct) ?? throw new NotFoundException("Section not found.");
        if (parent != classId) throw new ValidationException("Section must belong to the selected class.");
    }
    public async Task ValidateReferencesAsync(string schoolId, TeacherAssignmentInput row, CancellationToken ct)
    {
        if (!await db.Classes.AnyAsync(x => x.Id == row.ClassId && x.Campus.SchoolId == schoolId, ct)) throw new NotFoundException("Class not found.");
        var sectionClass = await db.Sections.Where(x => x.Id == row.SectionId && x.Class.Campus.SchoolId == schoolId).Select(x => x.ClassId).FirstOrDefaultAsync(ct) ?? throw new NotFoundException("Section not found.");
        var subjectClass = await db.Subjects.Where(x => x.Id == row.SubjectId && x.Class.Campus.SchoolId == schoolId).Select(x => x.ClassId).FirstOrDefaultAsync(ct) ?? throw new NotFoundException("Subject not found.");
        if (sectionClass != row.ClassId || subjectClass != row.ClassId) throw new ValidationException("Section and subject must belong to the selected class.");
        if (row.SessionId is not null && !await db.AcademicSessions.AnyAsync(x => x.Id == row.SessionId && x.SchoolId == schoolId, ct)) throw new NotFoundException("Session not found.");
    }
    public async Task<IReadOnlyList<TeacherAssignment>> AssignmentsAsync(string schoolId, string? teacherId, string? classId, string? sectionId, CancellationToken ct)
    {
        var query = db.TeachingAssignments.AsNoTracking().Where(x => x.SchoolId == schoolId);
        if (teacherId is not null) query = query.Where(x => x.TeacherId == teacherId);
        if (classId is not null) query = query.Where(x => x.ClassId == classId);
        if (sectionId is not null) query = query.Where(x => x.SectionId == sectionId);
        return await query.Include(x => x.Class).Include(x => x.Section).Include(x => x.Subject).Include(x => x.Session).OrderBy(x => x.Class.Name).ThenBy(x => x.Section.Name).ThenBy(x => x.Subject.Name).ThenBy(x => x.Id).ToListAsync(ct);
    }
    public async Task<IReadOnlyList<TeacherAssignment>> ReplaceAssignmentsAsync(string schoolId, Teacher teacher, IReadOnlyList<TeacherAssignmentInput> items, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var old = await db.TeachingAssignments.Where(x => x.SchoolId == schoolId && x.TeacherId == teacher.Id).ToListAsync(ct);
        var classTeachers = await db.TeachingAssignments.AsNoTracking().Where(x => x.SchoolId == schoolId && x.TeacherId != teacher.Id && x.IsClassTeacher).Select(x => new { x.ClassId, x.SectionId }).ToListAsync(ct);
        if (items.Where(x => x.IsClassTeacher).Any(row => classTeachers.Any(x => x.ClassId == row.ClassId && x.SectionId == row.SectionId))) throw new ConflictException("This class-section already has a class teacher.");
        // Updating the profile's concurrency token serializes competing replace-all commands
        // optimistically. A losing transaction rolls back every assignment change.
        teacher.UpdatedAt = DateTime.UtcNow; db.Entry(teacher).Property(x => x.UpdatedAt).IsModified = true;
        db.TeachingAssignments.RemoveRange(old);
        await SaveAsync(ct);
        db.TeachingAssignments.AddRange(items.Select(row => new TeacherAssignment { SchoolId = schoolId, TeacherId = teacher.Id, ClassId = row.ClassId, SectionId = row.SectionId, SubjectId = row.SubjectId, IsClassTeacher = row.IsClassTeacher, SessionId = row.SessionId }));
        await SaveAsync(ct);
        await transaction.CommitAsync(ct);
        return await AssignmentsAsync(schoolId, teacher.Id, null, null, ct);
    }
    public async Task DeleteAssignmentAsync(string schoolId, Teacher teacher, string assignmentId, CancellationToken ct)
    {
        var row = await db.TeachingAssignments.FirstOrDefaultAsync(x => x.SchoolId == schoolId && x.TeacherId == teacher.Id && x.Id == assignmentId, ct) ?? throw new NotFoundException("Assignment not found.");
        teacher.UpdatedAt = DateTime.UtcNow; db.Entry(teacher).Property(x => x.UpdatedAt).IsModified = true;
        db.TeachingAssignments.Remove(row); await SaveAsync(ct);
    }
    public void Add(Teacher teacher) => db.TeachingTeachers.Add(teacher);
    public void Remove(Teacher teacher) => db.TeachingTeachers.Remove(teacher);
    public async Task SaveAsync(CancellationToken ct)
    {
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateConcurrencyException) { throw new ConflictException("The teacher or assignments changed concurrently. Reload and try again."); }
    }
}
