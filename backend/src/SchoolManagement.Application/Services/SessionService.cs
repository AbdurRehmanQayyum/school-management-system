using SchoolManagement.Application.DTOs.Auth;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Application.Interfaces.Services;

namespace SchoolManagement.Application.Services;

public sealed class SessionService(ISessionRepository sessions) : ISessionService
{
    public async Task<SessionDto?> GetActiveAsync(string schoolId, CancellationToken cancellationToken = default)
    {
        var session = await sessions.GetActiveAsync(schoolId, cancellationToken);
        return session is null ? null : new SessionDto(session.Id, session.Name);
    }
}
