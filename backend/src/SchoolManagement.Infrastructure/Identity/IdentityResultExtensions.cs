using Microsoft.AspNetCore.Identity;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Infrastructure.Identity;

internal static class IdentityResultExtensions
{
    internal static void EnsureSucceeded(this IdentityResult result)
    {
        if (result.Succeeded) return;
        var errors = result.Errors.GroupBy(error => error.Code.StartsWith("Password", StringComparison.Ordinal) ? "principal.password" : error.Code.Contains("UserName", StringComparison.Ordinal) ? "principal.username" : "principal")
            .ToDictionary(group => group.Key, group => group.Select(error => error.Description).ToArray());
        throw new ValidationException("Identity validation failed.", errors);
    }
}
