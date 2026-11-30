using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Application.DTOs.Auth;

// A persistence-independent token subject keeps Identity out of Application/Domain.
public sealed record JwtUser(string Id, string SchoolId, Role Role, string Username);
