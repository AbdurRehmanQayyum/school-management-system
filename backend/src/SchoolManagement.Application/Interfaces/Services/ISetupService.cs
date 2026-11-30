using SchoolManagement.Application.DTOs.Auth;
using SchoolManagement.Application.DTOs.Setup;

namespace SchoolManagement.Application.Interfaces.Services;

public interface ISetupService
{
    Task<AuthResponse> SetupAsync(SetupRequest request, CancellationToken cancellationToken = default);
}
