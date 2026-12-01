using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http;
using SchoolManagement.Infrastructure.AttendanceTracking;

namespace SchoolManagement.Infrastructure.Exams;

public sealed class ExamRoleClaimsTransformation(IHttpContextAccessor context) : IClaimsTransformation
{
    public async Task<ClaimsPrincipal> TransformAsync(ClaimsPrincipal principal)
    {
        principal = await new AttendanceRoleClaimsTransformation(context).TransformAsync(principal);
        if (context.HttpContext?.Request.Path.StartsWithSegments("/api/exams") == true && principal.IsInRole("PRINCIPAL") && !principal.IsInRole("ADMIN") && principal.Identity is ClaimsIdentity identity)
        {
            var copy = new ClaimsIdentity(identity);
            copy.AddClaim(new Claim(copy.RoleClaimType, "ADMIN"));
            return new ClaimsPrincipal(copy);
        }
        return principal;
    }
}
