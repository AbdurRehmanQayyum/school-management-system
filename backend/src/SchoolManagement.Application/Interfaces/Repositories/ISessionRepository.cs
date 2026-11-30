using SchoolManagement.Domain.Entities;

namespace SchoolManagement.Application.Interfaces.Repositories;

public interface ISessionRepository
{
    Task<AcademicSession?> GetActiveAsync(string schoolId, CancellationToken cancellationToken = default);
}
