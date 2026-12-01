using SchoolManagement.Domain.Enums.Finance;

namespace SchoolManagement.Application.Interfaces.Repositories;

public interface IFinanceUnitOfWork
{
    Task<T> ExecuteAsync<T>(string schoolId, Func<CancellationToken, Task<T>> operation, CancellationToken ct);
    Task<(string SchoolCode, int Sequence)> NextNumberAsync(string schoolId, FinanceCounterType type, CancellationToken ct);
}
