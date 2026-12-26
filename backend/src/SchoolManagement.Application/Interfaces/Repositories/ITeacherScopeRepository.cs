using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Attendance;
using SchoolManagement.Domain.Entities.Teaching;

namespace SchoolManagement.Application.Interfaces.Repositories;

public interface ITeacherScopeRepository
{
    Task<Teacher?> ResolveTeacherAsync(string schoolId, string userId, CancellationToken ct);
    Task<IReadOnlyList<TeacherAssignment>> AssignmentsAsync(string schoolId, string teacherId, CancellationToken ct);
    Task<(string ClassId, string SubjectId)?> ExamSubjectAsync(string schoolId, string id, CancellationToken ct);
    Task<(string ClassId, string SectionId, string SubjectId)?> HomeworkAsync(string schoolId, string id, CancellationToken ct);
    Task<PagedResult<AttendanceStudentDto>> StudentsAsync(string schoolId, string classId, string sectionId, PageQuery page, CancellationToken ct);
}
