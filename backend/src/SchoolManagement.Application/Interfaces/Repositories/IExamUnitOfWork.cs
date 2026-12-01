namespace SchoolManagement.Application.Interfaces.Repositories;

public interface IExamUnitOfWork
{
    Task<T> ExecuteAsync<T>(string schoolId, Func<CancellationToken, Task<T>> operation, CancellationToken ct);
}
