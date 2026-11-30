using SchoolManagement.Domain.Enums.Fees;

namespace SchoolManagement.Application.Interfaces.Repositories;

public interface IFeeUnitOfWork
{
    Task<T> ExecuteAsync<T>(string schoolId, Func<CancellationToken, Task<T>> operation, CancellationToken ct);
    Task<(string SchoolCode, int Sequence)> NextNumberAsync(string schoolId, CounterType type, CancellationToken ct);
}
