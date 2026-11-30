namespace SchoolManagement.Domain.Exceptions;

public sealed class ValidationException(string message, IReadOnlyDictionary<string, string[]>? errors = null) : DomainException(message)
{
    public IReadOnlyDictionary<string, string[]> Errors { get; } = errors ?? new Dictionary<string, string[]>();
}
