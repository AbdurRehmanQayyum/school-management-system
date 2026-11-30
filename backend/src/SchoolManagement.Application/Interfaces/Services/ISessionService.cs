using SchoolManagement.Application.DTOs.Auth;

namespace SchoolManagement.Application.Interfaces.Services;

public interface ISessionService
{
    Task<SessionDto?> GetActiveAsync(string schoolId, CancellationToken cancellationToken = default);
}
