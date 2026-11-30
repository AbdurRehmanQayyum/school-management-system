using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Application.DTOs.Auth;

public sealed record LoginRequest(string SchoolCode, string Username, string Password);
public sealed record AuthUser(string Id, string Username, Role Role, string SchoolId, string SchoolName, bool MustChangePassword);
public sealed record AuthResponse(string Token, AuthUser User);
