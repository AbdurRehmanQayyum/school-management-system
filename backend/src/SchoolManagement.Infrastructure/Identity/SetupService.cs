using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using SchoolManagement.Application.DTOs.Auth;
using SchoolManagement.Application.DTOs.Setup;
using SchoolManagement.Application.Interfaces.Authentication;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;
using SchoolManagement.Domain.Exceptions;
using SchoolManagement.Infrastructure.Persistence;

namespace SchoolManagement.Infrastructure.Identity;

public sealed class SetupService(AppDbContext db, ISchoolRepository schools, UserManager<ApplicationUser> users, RoleManager<IdentityRole<string>> roles, IJwtTokenGenerator tokens) : ISetupService
{
    public async Task<AuthResponse> SetupAsync(SetupRequest request, CancellationToken cancellationToken = default)
    {
        var code = request.School.Code.Trim().ToUpperInvariant();
        if (await schools.FindByCodeAsync(code, cancellationToken) is not null)
            throw new ConflictException("School code is already registered.");
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await IdentityRoleSeeder.EnsureAsync(roles, db, cancellationToken);
        var school = new School { Name = request.School.Name.Trim(), Code = code, OwnerName = request.School.OwnerName ?? request.Principal.Name, Phone = request.School.Phone, Address = request.School.Address };
        var campus = new Campus { SchoolId = school.Id, Name = request.CampusName.Trim() };
        var session = new AcademicSession { SchoolId = school.Id, Name = request.Session.Name.Trim(), StartDate = request.Session.StartDate, EndDate = request.Session.EndDate, IsActive = true };
        await schools.CreateSetupAsync(school, campus, session, cancellationToken);
        var user = new ApplicationUser { SchoolId = school.Id, UserName = request.Principal.Username.Trim(), MustChangePassword = false, IsActive = true, LockoutEnabled = true };
        (await users.CreateAsync(user, request.Principal.Password)).EnsureSucceeded();
        (await users.AddToRoleAsync(user, nameof(Role.PRINCIPAL))).EnsureSucceeded();
        var token = tokens.Generate(new JwtUser(user.Id, school.Id, Role.PRINCIPAL, user.UserName!));
        await transaction.CommitAsync(cancellationToken);
        return new AuthResponse(token, new AuthUser(user.Id, user.UserName!, Role.PRINCIPAL, school.Id, school.Name, user.MustChangePassword));
    }
}
