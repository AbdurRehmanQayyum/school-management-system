using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace SchoolManagement.Infrastructure.Identity;

// The default UserValidator calls global FindByNameAsync, which is inappropriate
// when every school can have its own "admin". Keep validation and lookup scoped.
public sealed class SchoolUserValidator : IUserValidator<ApplicationUser>
{
    public async Task<IdentityResult> ValidateAsync(UserManager<ApplicationUser> manager, ApplicationUser user)
    {
        var errors = new List<IdentityError>();
        var username = await manager.GetUserNameAsync(user);
        if (string.IsNullOrWhiteSpace(username) || (!string.IsNullOrEmpty(manager.Options.User.AllowedUserNameCharacters) && username.Any(character => !manager.Options.User.AllowedUserNameCharacters.Contains(character))))
            errors.Add(manager.ErrorDescriber.InvalidUserName(username));
        else
        {
            var normalized = manager.NormalizeName(username);
            if (await manager.Users.AnyAsync(existing => existing.SchoolId == user.SchoolId && existing.NormalizedUserName == normalized && existing.Id != user.Id))
                errors.Add(manager.ErrorDescriber.DuplicateUserName(username));
        }
        if (string.IsNullOrWhiteSpace(user.SchoolId))
            errors.Add(new IdentityError { Code = "SchoolRequired", Description = "A school is required for every user." });
        return errors.Count == 0 ? IdentityResult.Success : IdentityResult.Failed(errors.ToArray());
    }
}
