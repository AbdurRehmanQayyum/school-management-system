using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Homework;

namespace SchoolManagement.Application.Interfaces.Services;

public interface IAnnouncementService
{
    Task<PagedResult<AnnouncementDto>> ListAsync(AnnouncementFilter filter, CancellationToken ct = default);
    Task<AnnouncementDto> CreateAsync(AnnouncementRequest request, CancellationToken ct = default);
    Task<AnnouncementDto> UpdateAsync(string id, AnnouncementRequest request, CancellationToken ct = default);
    Task DeleteAsync(string id, CancellationToken ct = default);
}
