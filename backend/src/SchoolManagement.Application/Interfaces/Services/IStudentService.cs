using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Students;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Application.Interfaces.Services;

public interface IStudentService
{
    Task<PagedResult<StudentResponse>> ListAsync(string? sectionId, StudentStatus? status, string? search, PageQuery page, CancellationToken cancellationToken = default);
    Task<StudentResponse> CreateAsync(CreateStudentRequest request, CancellationToken cancellationToken = default);
    Task<StudentResponse> GetAsync(string id, CancellationToken cancellationToken = default);
    Task<StudentResponse> UpdateAsync(string id, UpdateStudentRequest request, CancellationToken cancellationToken = default);
}
