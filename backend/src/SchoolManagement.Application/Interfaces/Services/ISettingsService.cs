using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Settings;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Application.Interfaces.Services;

public interface ISettingsService
{
    Task<SettingsResponse> GetAsync(CancellationToken cancellationToken = default);
    Task<SettingsResponse> UpdateAsync(UpdateSettingsRequest request, CancellationToken cancellationToken = default);
}
