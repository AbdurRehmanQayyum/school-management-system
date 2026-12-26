using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using SchoolManagement.Application.DTOs.Teachers;
using SchoolManagement.Application.Interfaces.Identity;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Exceptions;
using SchoolManagement.Infrastructure.Persistence;

namespace SchoolManagement.Infrastructure.Identity;

public sealed class TeacherAccountService(UserManager<ApplicationUser> users, AppDbContext db, ITeacherRepository teachers, ICurrentUserService current) : ITeacherAccountService
{
    private IQueryable<ApplicationUser> Accounts() => users.Users.Where(user => user.SchoolId == current.SchoolId && user.TeacherId != null && user.Teacher != null && user.Teacher.SchoolId == current.SchoolId &&
        db.UserRoles.Any(link => link.UserId == user.Id && db.Roles.Any(role => role.Id == link.RoleId && role.NormalizedName == "TEACHER")));
    private async Task<ApplicationUser> FindAsync(string id, CancellationToken ct) => await Accounts().FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Teacher account not found.");
    private Task<TeacherAccountDto> MapAsync(string id, CancellationToken ct) => Accounts().AsNoTracking().Where(user => user.Id == id)
        .Select(user => new TeacherAccountDto(user.Id, user.UserName!, user.TeacherId!, user.Teacher!.Name, user.IsActive, user.MustChangePassword, user.LastLoginAt)).FirstAsync(ct);
    public async Task<TeacherAccountDto> GetAsync(string teacherId, CancellationToken ct = default)
    {
        if (await teachers.GetAsync(current.SchoolId, teacherId, ct) is null) throw new NotFoundException("Teacher not found.");
        var account = await Accounts().FirstOrDefaultAsync(x => x.TeacherId == teacherId, ct) ?? throw new NotFoundException("Teacher account not found.");
        return await MapAsync(account.Id, ct);
    }
    public async Task<TeacherCredentialsDto> CreateAsync(string teacherId, TeacherAccountRequest request, CancellationToken ct = default)
    {
        var teacher = await teachers.GetAsync(current.SchoolId, teacherId, ct) ?? throw new NotFoundException("Teacher not found.");
        if (await teachers.HasAccountAsync(current.SchoolId, teacherId, ct)) throw new ConflictException("This teacher already has a user account.");
        var password = request.InitialPassword ?? ParentService.TemporaryPassword();
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        try
        {
            // Serialize account creation against profile deletion using the same optimistic
            // version as assignment replacement. No account can be orphaned by SET NULL.
            teacher.UpdatedAt = DateTime.UtcNow;
            db.Entry(teacher).Property(x => x.UpdatedAt).IsModified = true;
            await teachers.SaveAsync(ct);
            var user = new ApplicationUser { SchoolId = current.SchoolId, TeacherId = teacherId, UserName = request.Username.Trim(), IsActive = true, MustChangePassword = request.MustChangePassword, LockoutEnabled = true };
            Check(await users.CreateAsync(user, password));
            Check(await users.AddToRoleAsync(user, "TEACHER"));
            var dto = await MapAsync(user.Id, ct);
            await transaction.CommitAsync(ct);
            return new(dto, password);
        }
        catch (DbUpdateException exception) when (exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation, ConstraintName: "IX_AspNetUsers_SchoolId_NormalizedUserName" })
        {
            throw new ValidationException("Username is already in use in this school.");
        }
        catch (DbUpdateException exception) when (exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation, ConstraintName: "IX_AspNetUsers_TeacherId" })
        {
            throw new ConflictException("This teacher already has a user account.");
        }
    }
    public async Task<TeacherResetPasswordDto> ResetPasswordAsync(string accountId, CancellationToken ct = default)
    {
        var user = await FindAsync(accountId, ct); var password = ParentService.TemporaryPassword();
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var token = await users.GeneratePasswordResetTokenAsync(user);
        Check(await users.ResetPasswordAsync(user, token, password));
        user.MustChangePassword = true; user.AccessFailedCount = 0; user.LockoutEnd = null;
        Check(await users.UpdateAsync(user));
        await transaction.CommitAsync(ct);
        return new(user.Id, password);
    }
    public async Task<TeacherAccountDto> SetActiveAsync(string accountId, bool active, CancellationToken ct = default)
    {
        var user = await FindAsync(accountId, ct); user.IsActive = active;
        Check(await users.UpdateAsync(user)); return await MapAsync(user.Id, ct);
    }
    private static void Check(IdentityResult result)
    {
        if (!result.Succeeded) throw new ValidationException("Teacher account validation failed.", result.Errors.GroupBy(x => x.Code.StartsWith("Password", StringComparison.Ordinal) ? "initialPassword" : "username").ToDictionary(x => x.Key, x => x.Select(error => error.Description).ToArray()));
    }
}
