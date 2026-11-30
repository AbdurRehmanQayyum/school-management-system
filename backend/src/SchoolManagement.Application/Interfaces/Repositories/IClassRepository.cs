using SchoolManagement.Application.DTOs;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Application.Interfaces.Repositories;

public interface IClassRepository
{
    Task<PagedResult<Class>> ListAsync(string schoolId, string? campusId, PageQuery page, CancellationToken cancellationToken = default);
    Task<Class?> GetAsync(string schoolId, string id, CancellationToken cancellationToken = default);
    Task AddAsync(string schoolId, Class entity, CancellationToken cancellationToken = default);
    Task SaveAsync(string schoolId, Class entity, CancellationToken cancellationToken = default);
    Task DeleteAsync(string schoolId, Class entity, CancellationToken cancellationToken = default);
}
