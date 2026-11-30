using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http;
using SchoolManagement.Infrastructure.Fees;

namespace SchoolManagement.Infrastructure.AttendanceTracking;

// Compose the existing W2 transformation unchanged, then apply its same alias
// only to Attendance. Identity's persisted roles and JWTs remain unchanged.
public sealed class AttendanceRoleClaimsTransformation(IHttpContextAccessor context) : IClaimsTransformation
{
    public async Task<ClaimsPrincipal> TransformAsync(ClaimsPrincipal principal)
    {
        principal = await new FeeRoleClaimsTransformation(context).TransformAsync(principal);
        if (context.HttpContext?.Request.Path.StartsWithSegments("/api/attendance") == true && principal.IsInRole("PRINCIPAL") && !principal.IsInRole("ADMIN") && principal.Identity is ClaimsIdentity identity)
        {
            var copy = new ClaimsIdentity(identity);
            copy.AddClaim(new Claim(copy.RoleClaimType, "ADMIN"));
            return new ClaimsPrincipal(copy);
        }
        return principal;
    }
}
