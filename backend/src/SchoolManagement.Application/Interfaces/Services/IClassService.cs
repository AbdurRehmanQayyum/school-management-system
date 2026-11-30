using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Classes;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Application.Interfaces.Services;

public interface IClassService
{
    Task<PagedResult<ClassResponse>> ListAsync(string? campusId, PageQuery page, CancellationToken cancellationToken = default);
    Task<ClassResponse> CreateAsync(CreateClassRequest request, CancellationToken cancellationToken = default);
    Task<ClassResponse> GetAsync(string id, CancellationToken cancellationToken = default);
    Task<ClassResponse> UpdateAsync(string id, UpdateClassRequest request, CancellationToken cancellationToken = default);
    Task DeleteAsync(string id, CancellationToken cancellationToken = default);
}
