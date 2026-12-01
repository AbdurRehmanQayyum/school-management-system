namespace SchoolManagement.Application.Interfaces.Repositories;

public interface IExamSessionLookup
{
    Task<IReadOnlyDictionary<DateOnly, string?>> ResolveAsync(string schoolId, IReadOnlyCollection<DateOnly> dates, CancellationToken ct);
}
