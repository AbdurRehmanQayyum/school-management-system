using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using SchoolManagement.Domain.Enums;
using SchoolManagement.Infrastructure.Persistence;

namespace SchoolManagement.Infrastructure.Identity;

internal static class IdentityRoleSeeder
{
    // Call inside the caller's transaction: all bootstrap paths share this lock.
    internal static async Task EnsureAsync(RoleManager<IdentityRole<string>> roles, AppDbContext db, CancellationToken cancellationToken)
    {
        await db.Database.ExecuteSqlRawAsync("SELECT pg_advisory_xact_lock(735190242)", cancellationToken);
        foreach (var name in Enum.GetNames<Role>())
        {
            cancellationToken.ThrowIfCancellationRequested();
            if (!await roles.RoleExistsAsync(name))
                (await roles.CreateAsync(new IdentityRole<string>(name) { Id = Guid.NewGuid().ToString("N") })).EnsureSucceeded();
        }
    }
}
