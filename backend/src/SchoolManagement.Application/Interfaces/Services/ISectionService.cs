using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Sections;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Application.Interfaces.Services;

public interface ISectionService
{
    Task<PagedResult<SectionResponse>> ListAsync(string classId, PageQuery page, CancellationToken cancellationToken = default);
    Task<SectionResponse> CreateAsync(CreateSectionRequest request, CancellationToken cancellationToken = default);
    Task<SectionResponse> GetAsync(string id, CancellationToken cancellationToken = default);
    Task<SectionResponse> UpdateAsync(string id, UpdateSectionRequest request, CancellationToken cancellationToken = default);
    Task DeleteAsync(string id, CancellationToken cancellationToken = default);
}
