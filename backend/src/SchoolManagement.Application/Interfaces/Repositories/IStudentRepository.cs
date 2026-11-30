using SchoolManagement.Application.DTOs;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Application.Interfaces.Repositories;

public interface IStudentRepository
{
    Task<PagedResult<Student>> ListAsync(string schoolId, string? sectionId, StudentStatus? status, string? search, PageQuery page, CancellationToken cancellationToken = default);
    Task<Student?> GetAsync(string schoolId, string id, CancellationToken cancellationToken = default);
    Task AddAsync(string schoolId, Student entity, CancellationToken cancellationToken = default);
    Task SaveAsync(string schoolId, Student entity, CancellationToken cancellationToken = default);
}
