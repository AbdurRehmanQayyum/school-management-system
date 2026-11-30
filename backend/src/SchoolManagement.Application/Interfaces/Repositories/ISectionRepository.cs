using SchoolManagement.Application.DTOs;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Application.Interfaces.Repositories;

public interface ISectionRepository
{
    Task<PagedResult<Section>> ListAsync(string schoolId, string classId, PageQuery page, CancellationToken cancellationToken = default);
    Task<Section?> GetAsync(string schoolId, string id, CancellationToken cancellationToken = default);
    Task AddAsync(string schoolId, Section entity, CancellationToken cancellationToken = default);
    Task SaveAsync(string schoolId, Section entity, CancellationToken cancellationToken = default);
    Task DeleteAsync(string schoolId, Section entity, CancellationToken cancellationToken = default);
    Task<bool> IsTeacherInCampusAsync(string schoolId, string teacherId, string campusId, CancellationToken cancellationToken = default);
}
