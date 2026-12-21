using System.Security.Claims;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Portal;
using SchoolManagement.Application.Interfaces.Identity;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Exceptions;
using SchoolManagement.Infrastructure.Persistence;

namespace SchoolManagement.Infrastructure.Identity;

public sealed class ParentService(UserManager<ApplicationUser> users, AppDbContext db, IParentRepository students, ICurrentUserService current) : IParentService
{
    internal const string DisplayNameClaim = "displayName";
    internal static string TemporaryPassword() => "pA7!" + Convert.ToHexString(RandomNumberGenerator.GetBytes(16)).ToLowerInvariant();
    private IQueryable<ApplicationUser> Parents() => users.Users.Where(user => user.SchoolId == current.SchoolId && db.UserRoles.Any(link => link.UserId == user.Id && db.Roles.Any(role => role.Id == link.RoleId && role.NormalizedName == "PARENT")));
    private async Task<ApplicationUser> FindAsync(string id, CancellationToken ct) => await Parents().SingleOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Parent account not found.");
    private IQueryable<ParentDto> Project(IQueryable<ApplicationUser> query) => query.Select(user => new ParentDto(user.Id, user.UserName!,
        db.UserClaims.Where(claim => claim.UserId == user.Id && claim.ClaimType == DisplayNameClaim).OrderBy(claim => claim.Id).Select(claim => claim.ClaimValue).FirstOrDefault() ?? user.UserName!,
        user.StudentId, user.Student != null && user.Student.Campus.SchoolId == current.SchoolId ? user.Student.Name : null, user.IsActive, user.MustChangePassword, user.LastLoginAt));
    public async Task<PagedResult<ParentDto>> ListAsync(ParentFilter filter, CancellationToken ct = default)
    {
        new PageQuery(filter.Page, filter.PageSize).Validate();
        if (filter.StudentId is not null && await students.GetStudentAsync(current.SchoolId, filter.StudentId, ct) is null) throw new NotFoundException("Student not found.");
        var query = Parents().AsNoTracking();
        if (filter.StudentId is not null) query = query.Where(x => x.StudentId == filter.StudentId);
        return new(await Project(query.OrderBy(x => x.UserName).ThenBy(x => x.Id).Skip((filter.Page - 1) * filter.PageSize).Take(filter.PageSize)).ToListAsync(ct), await query.CountAsync(ct), filter.Page, filter.PageSize);
    }
    private async Task<ParentDto> MapAsync(ApplicationUser user, CancellationToken ct) => await Project(Parents().AsNoTracking().Where(x => x.Id == user.Id)).SingleAsync(ct);
    public async Task<ParentCredentialsDto> CreateAsync(ParentRequest request, CancellationToken ct = default)
    {
        if (await students.GetStudentAsync(current.SchoolId, request.StudentId, ct) is null) throw new NotFoundException("Student not found.");
        var password = request.InitialPassword ?? TemporaryPassword();
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        try
        {
            var user = new ApplicationUser { SchoolId = current.SchoolId, StudentId = request.StudentId, UserName = request.Username.Trim(), IsActive = true, MustChangePassword = request.MustChangePassword, LockoutEnabled = true };
            Check(await users.CreateAsync(user, password));
            Check(await users.AddToRoleAsync(user, "PARENT"));
            Check(await users.AddClaimAsync(user, new Claim(DisplayNameClaim, request.DisplayName.Trim())));
            var dto = await MapAsync(user, ct);
            await transaction.CommitAsync(ct);
            return new(dto, password);
        }
        catch (DbUpdateException exception) when (exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation, ConstraintName: "IX_AspNetUsers_SchoolId_NormalizedUserName" })
        {
            throw new ValidationException("Username is already in use in this school.");
        }
    }
    public async Task<ParentPasswordDto> ResetPasswordAsync(string id, CancellationToken ct = default)
    {
        var user = await FindAsync(id, ct);
        var password = TemporaryPassword();
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var token = await users.GeneratePasswordResetTokenAsync(user);
        Check(await users.ResetPasswordAsync(user, token, password));
        user.MustChangePassword = true;
        user.AccessFailedCount = 0; user.LockoutEnd = null;
        Check(await users.UpdateAsync(user));
        await transaction.CommitAsync(ct);
        return new(user.Id, password);
    }
    public async Task<ParentDto> SetActiveAsync(string id, bool active, CancellationToken ct = default)
    {
        var user = await FindAsync(id, ct); user.IsActive = active;
        Check(await users.UpdateAsync(user));
        return await MapAsync(user, ct);
    }
    private static void Check(IdentityResult result)
    {
        if (!result.Succeeded) throw new ValidationException("Parent account validation failed.", result.Errors.GroupBy(x => x.Code.StartsWith("Password", StringComparison.Ordinal) ? "initialPassword" : "username").ToDictionary(x => x.Key, x => x.Select(error => error.Description).ToArray()));
    }
}
