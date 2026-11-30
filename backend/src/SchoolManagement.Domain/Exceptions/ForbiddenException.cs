namespace SchoolManagement.Domain.Exceptions;

public sealed class ForbiddenException(string message) : DomainException(message);
