using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Portal;

namespace SchoolManagement.Application.Interfaces.Services;

public interface IParentService
{
    Task<PagedResult<ParentDto>> ListAsync(ParentFilter filter, CancellationToken ct = default);
    Task<ParentCredentialsDto> CreateAsync(ParentRequest request, CancellationToken ct = default);
    Task<ParentPasswordDto> ResetPasswordAsync(string id, CancellationToken ct = default);
    Task<ParentDto> SetActiveAsync(string id, bool active, CancellationToken ct = default);
}
