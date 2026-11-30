using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Subjects;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Application.Interfaces.Services;

public interface ISubjectService
{
    Task<PagedResult<SubjectResponse>> ListAsync(string classId, PageQuery page, CancellationToken cancellationToken = default);
    Task<SubjectResponse> CreateAsync(CreateSubjectRequest request, CancellationToken cancellationToken = default);
    Task<SubjectResponse> GetAsync(string id, CancellationToken cancellationToken = default);
    Task<SubjectResponse> UpdateAsync(string id, UpdateSubjectRequest request, CancellationToken cancellationToken = default);
    Task DeleteAsync(string id, CancellationToken cancellationToken = default);
}
