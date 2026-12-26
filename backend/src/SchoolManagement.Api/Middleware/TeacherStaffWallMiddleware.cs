using System.Text.RegularExpressions;

namespace SchoolManagement.Api.Middleware;

public sealed class TeacherStaffWallMiddleware(RequestDelegate next)
{
    private const string Id = "[A-Za-z0-9_-]{1,100}";
    private static bool Allowed(string path, string method)
    {
        if (path.Equals("/api/auth/login", StringComparison.OrdinalIgnoreCase) || path.Equals("/api/auth/me", StringComparison.OrdinalIgnoreCase)) return true;
        if (method == "GET" && (path.Equals("/api/teachers/me", StringComparison.OrdinalIgnoreCase) || path.Equals("/api/teachers/me/students", StringComparison.OrdinalIgnoreCase) || path.Equals("/api/announcements", StringComparison.OrdinalIgnoreCase))) return true;
        if (method == "GET" && Regex.IsMatch(path, "^/api/attendance/(sheet|grid)/?$", RegexOptions.IgnoreCase)) return true;
        if (method == "POST" && path.Equals("/api/attendance/mark", StringComparison.OrdinalIgnoreCase)) return true;
        if ((method == "GET" || method == "POST") && Regex.IsMatch(path, "^/api/exams/" + Id + "/marks/?$", RegexOptions.IgnoreCase)) return true;
        if ((method == "GET" || method == "POST") && path.Equals("/api/homework", StringComparison.OrdinalIgnoreCase)) return true;
        return method == "PUT" && Regex.IsMatch(path, "^/api/homework/" + Id + "/?$", RegexOptions.IgnoreCase);
    }
    public async Task InvokeAsync(HttpContext context)
    {
        if (context.User.Identity?.IsAuthenticated == true && context.User.IsInRole("TEACHER") && context.Request.Path.StartsWithSegments("/api") &&
            !Allowed((context.Request.Path.Value ?? "").TrimEnd('/'), context.Request.Method))
        {
            await Results.Problem(statusCode: 403, title: "This route is outside teacher access.").ExecuteAsync(context);
            return;
        }
        await next(context);
    }
}
