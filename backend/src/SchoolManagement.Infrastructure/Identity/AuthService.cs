using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using SchoolManagement.Application.DTOs.Auth;
using SchoolManagement.Application.Interfaces.Authentication;
using SchoolManagement.Application.Interfaces.Identity;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Enums;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Infrastructure.Identity;

public sealed class AuthService(UserManager<ApplicationUser> users, SignInManager<ApplicationUser> signIn, ISchoolRepository schools, IJwtTokenGenerator tokens, ICurrentUserService current, ISessionService sessions) : IAuthService
{
    private static readonly ApplicationUser DummyUser = new();
    private static readonly Lazy<string> DummyHash = new(() => new PasswordHasher<ApplicationUser>().HashPassword(DummyUser, "Timing-only-password-123"));

    public async Task<AuthResponse?> LoginAsync(LoginRequest request, CancellationToken cancellationToken = default)
    {
        var school = await schools.FindByCodeAsync(request.SchoolCode.Trim().ToUpperInvariant(), cancellationToken);
        var normalized = users.NormalizeName(request.Username.Trim());
        var user = school is null ? null : await users.Users.SingleOrDefaultAsync(candidate => candidate.SchoolId == school.Id && candidate.NormalizedUserName == normalized, cancellationToken);
        if (user is null || !user.IsActive)
        {
            _ = users.PasswordHasher.VerifyHashedPassword(DummyUser, DummyHash.Value, request.Password);
            return null;
        }
        var result = await signIn.CheckPasswordSignInAsync(user, request.Password, lockoutOnFailure: true);
        if (!result.Succeeded) return null;
        var roles = await users.GetRolesAsync(user);
        var role = roles.Contains(nameof(Role.PARENT), StringComparer.Ordinal) ? Role.PARENT : roles.Contains(nameof(Role.TEACHER), StringComparer.Ordinal) ? Role.TEACHER : Role.PRINCIPAL;
        if (!roles.Contains(role.ToString(), StringComparer.Ordinal)) return null;
        user.LastLoginAt = DateTime.UtcNow;
        var update = await users.UpdateAsync(user);
        if (!update.Succeeded) return null;
        return new AuthResponse(tokens.Generate(new JwtUser(user.Id, user.SchoolId, role, user.UserName!)), new AuthUser(user.Id, user.UserName!, role, school!.Id, school.Name, user.MustChangePassword));
    }

    public async Task<CurrentUserDto?> GetCurrentUserAsync(CancellationToken cancellationToken = default)
    {
        var userId = current.UserId;
        var schoolId = current.SchoolId;
        var user = await users.Users.SingleOrDefaultAsync(candidate => candidate.Id == userId && candidate.SchoolId == schoolId && candidate.IsActive, cancellationToken);
        if (user is null) return null;
        var school = await schools.GetAsync(schoolId, cancellationToken);
        if (school is null) return null;
        var roles = await users.GetRolesAsync(user);
        var roleName = Enum.GetNames<Role>().FirstOrDefault(name => roles.Contains(name, StringComparer.Ordinal));
        if (!Enum.TryParse<Role>(roleName, out var role)) return null;
        return new CurrentUserDto(user.Id, user.UserName!, role, school.Id, school.Name, await sessions.GetActiveAsync(school.Id, cancellationToken));
    }
}
