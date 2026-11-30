using Microsoft.AspNetCore.Http;
using SchoolManagement.Application.Interfaces.Identity;
using SchoolManagement.Domain.Enums;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Infrastructure.Authentication;

public sealed class CurrentUserService(IHttpContextAccessor accessor) : ICurrentUserService
{
    private string Claim(string name) => accessor.HttpContext?.User.FindFirst(name)?.Value ?? throw new ForbiddenException("Authenticated user context is missing.");
    public string UserId => Claim("sub");
    public string SchoolId => Claim("schoolId");
    public Role Role => Enum.Parse<Role>(Claim("role"));
}
