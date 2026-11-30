using SchoolManagement.Application.DTOs;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Application.Interfaces.Repositories;

public interface ICampusRepository
{
    Task<PagedResult<Campus>> ListAsync(string schoolId, PageQuery page, CancellationToken cancellationToken = default);
    Task<Campus?> GetAsync(string schoolId, string id, CancellationToken cancellationToken = default);
    Task AddAsync(string schoolId, Campus entity, CancellationToken cancellationToken = default);
}
