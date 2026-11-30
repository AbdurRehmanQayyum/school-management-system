namespace SchoolManagement.Domain.Exceptions;

public sealed class NotFoundException(string message) : DomainException(message);
