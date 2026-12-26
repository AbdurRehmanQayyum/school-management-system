using Microsoft.EntityFrameworkCore;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Attendance;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Domain.Entities.Teaching;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Infrastructure.Persistence.Repositories.Teaching;

public sealed class TeacherScopeRepository(AppDbContext db) : ITeacherScopeRepository
{
    public Task<Teacher?> ResolveTeacherAsync(string schoolId, string userId, CancellationToken ct) =>
        db.Users.AsNoTracking().Where(user => user.SchoolId == schoolId && user.Id == userId && user.IsActive &&
            user.Teacher != null && user.Teacher.SchoolId == schoolId && user.Teacher.IsActive &&
            db.UserRoles.Any(link => link.UserId == user.Id && db.Roles.Any(role => role.Id == link.RoleId && role.NormalizedName == "TEACHER")))
            .Select(user => user.Teacher).FirstOrDefaultAsync(ct);
    public async Task<IReadOnlyList<TeacherAssignment>> AssignmentsAsync(string schoolId, string teacherId, CancellationToken ct) =>
        await db.TeachingAssignments.AsNoTracking().Include(x => x.Class).Include(x => x.Section).Include(x => x.Subject).Include(x => x.Session)
            .Where(x => x.SchoolId == schoolId && x.TeacherId == teacherId && x.Class.Campus.SchoolId == schoolId && x.Section.ClassId == x.ClassId && x.Subject.ClassId == x.ClassId)
            .OrderBy(x => x.Class.Name).ThenBy(x => x.Section.Name).ThenBy(x => x.Subject.Name).ThenBy(x => x.Id).ToListAsync(ct);
    public async Task<(string ClassId, string SubjectId)?> ExamSubjectAsync(string schoolId, string id, CancellationToken ct)
    {
        var row = await db.ExamSubjects.Where(x => x.SchoolId == schoolId && x.Id == id).Select(x => new { x.ClassId, x.SubjectId }).FirstOrDefaultAsync(ct);
        return row is null ? null : (row.ClassId, row.SubjectId);
    }
    public async Task<(string ClassId, string SectionId, string SubjectId)?> HomeworkAsync(string schoolId, string id, CancellationToken ct)
    {
        var row = await db.AssignedHomework.Where(x => x.SchoolId == schoolId && x.Id == id).Select(x => new { x.ClassId, x.SectionId, x.SubjectId }).FirstOrDefaultAsync(ct);
        return row is null ? null : (row.ClassId, row.SectionId, row.SubjectId);
    }
    public async Task<PagedResult<AttendanceStudentDto>> StudentsAsync(string schoolId, string classId, string sectionId, PageQuery page, CancellationToken ct)
    {
        var query = db.Students.AsNoTracking().Where(x => x.Campus.SchoolId == schoolId && x.Section.Class.Campus.SchoolId == schoolId && x.Section.ClassId == classId && x.SectionId == sectionId && x.Status == StudentStatus.ACTIVE);
        var rows = await query.OrderBy(x => x.RollNo ?? int.MaxValue).ThenBy(x => x.Name).ThenBy(x => x.Id).Skip((page.Page - 1) * page.PageSize).Take(page.PageSize)
            .Select(x => new AttendanceStudentDto(x.Id, x.AdmissionNo, x.Name, x.RollNo, x.FatherName, x.Mobile, x.Section.ClassId, x.Section.Class.Name, x.SectionId, x.Section.Name)).ToListAsync(ct);
        return new(rows, await query.CountAsync(ct), page.Page, page.PageSize);
    }
}
