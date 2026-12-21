using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Homework;
using SchoolManagement.Domain.Entities.SchoolWork;

namespace SchoolManagement.Application.Interfaces.Repositories;

public interface IHomeworkRepository
{
    Task<PagedResult<Homework>> ListAsync(string schoolId, HomeworkFilter filter, bool dueDateOrder, CancellationToken ct);
    Task<Homework?> GetAsync(string schoolId, string id, CancellationToken ct);
    Task ValidateReferencesAsync(string schoolId, string? classId, string? sectionId, string? subjectId, CancellationToken ct);
    Task<bool> UserExistsAsync(string schoolId, string userId, CancellationToken ct);
    void Add(Homework homework);
    void Remove(Homework homework);
    Task SaveAsync(CancellationToken ct);
}
