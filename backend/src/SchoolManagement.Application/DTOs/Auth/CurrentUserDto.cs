using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Application.DTOs.Auth;

public sealed record SessionDto(string Id, string Name);
public sealed record CurrentUserDto(string Id, string Username, Role Role, string SchoolId, string SchoolName, SessionDto? ActiveSession);
