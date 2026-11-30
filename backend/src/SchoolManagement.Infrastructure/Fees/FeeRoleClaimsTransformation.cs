using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http;

namespace SchoolManagement.Infrastructure.Fees;

// W1 uses PRINCIPAL. Preserve W1 tokens/roles and expose the ADMIN alias only
// while authorizing the new Fees routes. No persisted Identity roles change.
public sealed class FeeRoleClaimsTransformation(IHttpContextAccessor context) : IClaimsTransformation
{
    public Task<ClaimsPrincipal> TransformAsync(ClaimsPrincipal principal)
    {
        if (context.HttpContext?.Request.Path.StartsWithSegments("/api/fees") == true && principal.IsInRole("PRINCIPAL") && !principal.IsInRole("ADMIN") && principal.Identity is ClaimsIdentity identity)
        {
            var copy = new ClaimsIdentity(identity);
            copy.AddClaim(new Claim(copy.RoleClaimType, "ADMIN"));
            return Task.FromResult(new ClaimsPrincipal(copy));
        }
        return Task.FromResult(principal);
    }
}
