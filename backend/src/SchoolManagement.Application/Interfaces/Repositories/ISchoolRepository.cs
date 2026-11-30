using SchoolManagement.Domain.Entities;

namespace SchoolManagement.Application.Interfaces.Repositories;

public interface ISchoolRepository
{
    Task<School?> FindByCodeAsync(string code, CancellationToken cancellationToken = default);
    Task<School?> GetAsync(string schoolId, CancellationToken cancellationToken = default);
    Task CreateSetupAsync(School school, Campus campus, AcademicSession session, CancellationToken cancellationToken = default);
    Task SaveAsync(School school, CancellationToken cancellationToken = default);
}
