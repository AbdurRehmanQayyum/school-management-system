using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http;
using SchoolManagement.Infrastructure.Exams;

namespace SchoolManagement.Infrastructure.Finance;

public sealed class FinanceRoleClaimsTransformation(IHttpContextAccessor context) : IClaimsTransformation
{
    public async Task<ClaimsPrincipal> TransformAsync(ClaimsPrincipal principal)
    {
        principal = await new ExamRoleClaimsTransformation(context).TransformAsync(principal);
        if (context.HttpContext?.Request.Path.StartsWithSegments("/api/finance") == true && principal.IsInRole("PRINCIPAL") && !principal.IsInRole("ADMIN") && principal.Identity is ClaimsIdentity identity)
        {
            var copy = new ClaimsIdentity(identity); copy.AddClaim(new Claim(copy.RoleClaimType, "ADMIN")); return new ClaimsPrincipal(copy);
        }
        return principal;
    }
}
