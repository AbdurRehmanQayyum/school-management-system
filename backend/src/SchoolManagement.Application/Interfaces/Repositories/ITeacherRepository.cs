using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Teachers;
using SchoolManagement.Domain.Entities.Teaching;

namespace SchoolManagement.Application.Interfaces.Repositories;

public interface ITeacherRepository
{
    Task<PagedResult<Teacher>> ListAsync(string schoolId, TeacherFilter filter, CancellationToken ct);
    Task<Teacher?> GetAsync(string schoolId, string id, CancellationToken ct);
    Task<bool> HasAccountAsync(string schoolId, string teacherId, CancellationToken ct);
    Task<bool> HasAssignmentsAsync(string schoolId, string teacherId, CancellationToken ct);
    Task ValidateReferencesAsync(string schoolId, TeacherAssignmentInput assignment, CancellationToken ct);
    Task ValidateGroupAsync(string schoolId, string classId, string sectionId, CancellationToken ct);
    Task<IReadOnlyList<TeacherAssignment>> AssignmentsAsync(string schoolId, string? teacherId, string? classId, string? sectionId, CancellationToken ct);
    Task<IReadOnlyList<TeacherAssignment>> ReplaceAssignmentsAsync(string schoolId, Teacher teacher, IReadOnlyList<TeacherAssignmentInput> items, CancellationToken ct);
    Task DeleteAssignmentAsync(string schoolId, Teacher teacher, string assignmentId, CancellationToken ct);
    void Add(Teacher teacher);
    void Remove(Teacher teacher);
    Task SaveAsync(CancellationToken ct);
}
