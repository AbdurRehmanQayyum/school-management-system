using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Attendance;
using SchoolManagement.Application.DTOs.Teachers;
using SchoolManagement.Domain.Entities.Teaching;

namespace SchoolManagement.Application.Interfaces.Services;

public interface ITeacherScopeResolver
{
    bool IsTeacher { get; }
    Task<IReadOnlyList<TeacherAssignment>?> EffectiveAssignmentsAsync(CancellationToken ct = default);
    Task AssertGroupAsync(string classId, string sectionId, CancellationToken ct = default);
    Task AssertExamSubjectAsync(string examSubjectId, CancellationToken ct = default);
    Task AssertHomeworkComboAsync(string classId, string sectionId, string subjectId, CancellationToken ct = default);
    Task AssertExistingHomeworkAsync(string homeworkId, CancellationToken ct = default);
    Task<TeacherMeDto> MeAsync(CancellationToken ct = default);
    Task<PagedResult<AttendanceStudentDto>> StudentsAsync(string classId, string sectionId, PageQuery page, CancellationToken ct = default);
}
