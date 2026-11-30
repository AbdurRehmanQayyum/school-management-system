namespace SchoolManagement.Domain.Exceptions;

public sealed class ConflictException(string message) : DomainException(message);
