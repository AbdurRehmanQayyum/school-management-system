using SchoolManagement.Application.DTOs;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Application.Interfaces.Repositories;

public interface ISubjectRepository
{
    Task<PagedResult<Subject>> ListAsync(string schoolId, string classId, PageQuery page, CancellationToken cancellationToken = default);
    Task<Subject?> GetAsync(string schoolId, string id, CancellationToken cancellationToken = default);
    Task AddAsync(string schoolId, Subject entity, CancellationToken cancellationToken = default);
    Task SaveAsync(string schoolId, Subject entity, CancellationToken cancellationToken = default);
    Task DeleteAsync(string schoolId, Subject entity, CancellationToken cancellationToken = default);
}
