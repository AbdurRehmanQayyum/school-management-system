using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Teachers;

namespace SchoolManagement.Application.Interfaces.Services;

public interface ITeacherService
{
    Task<PagedResult<TeacherDto>> ListAsync(TeacherFilter filter, CancellationToken ct = default);
    Task<TeacherDto> GetAsync(string id, CancellationToken ct = default);
    Task<TeacherDto> CreateAsync(TeacherRequest request, CancellationToken ct = default);
    Task<TeacherDto> UpdateAsync(string id, TeacherRequest request, CancellationToken ct = default);
    Task DeleteAsync(string id, CancellationToken ct = default);
    Task<IReadOnlyList<TeacherAssignmentDto>> AssignmentsAsync(string teacherId, CancellationToken ct = default);
    Task<IReadOnlyList<TeacherAssignmentDto>> GroupAssignmentsAsync(string classId, string sectionId, CancellationToken ct = default);
    Task<IReadOnlyList<TeacherAssignmentDto>> ReplaceAssignmentsAsync(string teacherId, ReplaceTeacherAssignmentsRequest request, CancellationToken ct = default);
    Task DeleteAssignmentAsync(string teacherId, string assignmentId, CancellationToken ct = default);
}
