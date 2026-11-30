using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Campuses;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Application.Interfaces.Services;

public interface ICampusService
{
    Task<PagedResult<CampusResponse>> ListAsync(PageQuery page, CancellationToken cancellationToken = default);
    Task<CampusResponse> CreateAsync(CreateCampusRequest request, CancellationToken cancellationToken = default);
}
