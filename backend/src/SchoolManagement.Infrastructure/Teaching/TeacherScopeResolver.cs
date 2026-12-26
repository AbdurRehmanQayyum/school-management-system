using Microsoft.AspNetCore.Http;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Attendance;
using SchoolManagement.Application.DTOs.Teachers;
using SchoolManagement.Application.Interfaces.Identity;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Entities.Teaching;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Infrastructure.Teaching;

public sealed class TeacherScopeResolver(ITeacherScopeRepository repository, ICurrentUserService current, IHttpContextAccessor http) : ITeacherScopeResolver
{
    public bool IsTeacher => http.HttpContext?.User.IsInRole("TEACHER") == true;
    private Task<Teacher>? _teacher;
    private Task<IReadOnlyList<TeacherAssignment>>? _assignments;
    private Task<Teacher> TeacherAsync(CancellationToken ct) => _teacher ??= ResolveAsync(ct);
    private async Task<Teacher> ResolveAsync(CancellationToken ct) => await repository.ResolveTeacherAsync(current.SchoolId, current.UserId, ct) ?? throw new ForbiddenException("An active teacher account linked to an active teacher in this school is required.");
    private async Task<IReadOnlyList<TeacherAssignment>> AllAssignmentsAsync(CancellationToken ct)
    {
        var teacher = await TeacherAsync(ct);
        return await repository.AssignmentsAsync(current.SchoolId, teacher.Id, ct);
    }
    public async Task<IReadOnlyList<TeacherAssignment>?> EffectiveAssignmentsAsync(CancellationToken ct = default)
    {
        if (!IsTeacher) return null;
        var rows = await (_assignments ??= AllAssignmentsAsync(ct));
        return rows.Where(x => x.SessionId is null || x.Session is { IsActive: true } && x.Session.SchoolId == current.SchoolId).ToList();
    }
    public async Task AssertGroupAsync(string classId, string sectionId, CancellationToken ct = default)
    {
        var rows = await EffectiveAssignmentsAsync(ct);
        if (rows is not null && !rows.Any(x => x.ClassId == classId && x.SectionId == sectionId)) throw new ForbiddenException("This class-section is outside your teaching assignments.");
    }
    public async Task AssertExamSubjectAsync(string examSubjectId, CancellationToken ct = default)
    {
        var rows = await EffectiveAssignmentsAsync(ct);
        if (rows is null) return;
        var subject = await repository.ExamSubjectAsync(current.SchoolId, examSubjectId, ct);
        if (subject is null || !rows.Any(x => x.ClassId == subject.Value.ClassId && x.SubjectId == subject.Value.SubjectId)) throw new ForbiddenException("This class-subject is outside your teaching assignments.");
    }
    public async Task AssertHomeworkComboAsync(string classId, string sectionId, string subjectId, CancellationToken ct = default)
    {
        var rows = await EffectiveAssignmentsAsync(ct);
        if (rows is not null && !rows.Any(x => x.ClassId == classId && x.SectionId == sectionId && x.SubjectId == subjectId)) throw new ForbiddenException("This class-section-subject is outside your teaching assignments.");
    }
    public async Task AssertExistingHomeworkAsync(string homeworkId, CancellationToken ct = default)
    {
        if (!IsTeacher) return;
        var row = await repository.HomeworkAsync(current.SchoolId, homeworkId, ct) ?? throw new ForbiddenException("This homework is outside your teaching assignments.");
        await AssertHomeworkComboAsync(row.ClassId, row.SectionId, row.SubjectId, ct);
    }
    public async Task<TeacherMeDto> MeAsync(CancellationToken ct = default)
    {
        if (!IsTeacher) throw new ForbiddenException("Teacher access is required.");
        var teacher = await TeacherAsync(ct);
        return new(TeacherMapping.Teacher(teacher), (await (_assignments ??= AllAssignmentsAsync(ct))).Select(TeacherMapping.Assignment).ToList());
    }
    public async Task<PagedResult<AttendanceStudentDto>> StudentsAsync(string classId, string sectionId, PageQuery page, CancellationToken ct = default)
    {
        if (!IsTeacher) throw new ForbiddenException("Teacher access is required.");
        page.Validate(); await AssertGroupAsync(classId, sectionId, ct);
        return await repository.StudentsAsync(current.SchoolId, classId, sectionId, page, ct);
    }
}
