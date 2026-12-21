namespace SchoolManagement.Api.Middleware;

public sealed class ParentStaffWallMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext context)
    {
        var path = context.Request.Path;
        if (context.User.Identity?.IsAuthenticated == true && context.User.IsInRole("PARENT") &&
            path.StartsWithSegments("/api") && !path.StartsWithSegments("/api/portal") &&
            !path.Equals("/api/auth/login", StringComparison.OrdinalIgnoreCase) && !path.Equals("/api/auth/me", StringComparison.OrdinalIgnoreCase))
        {
            await Results.Problem(statusCode: 403, title: "Parent accounts may only access the parent portal.").ExecuteAsync(context);
            return;
        }
        await next(context);
    }
}
