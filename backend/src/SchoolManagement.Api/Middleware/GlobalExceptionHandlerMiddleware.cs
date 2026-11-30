using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Api.Middleware;

public sealed class GlobalExceptionHandlerMiddleware(RequestDelegate next, ILogger<GlobalExceptionHandlerMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
            if (context.Response.StatusCode == 401 && context.Request.Path.Equals("/api/auth/login"))
                logger.LogWarning("Authentication failed. TraceId: {TraceId}", context.TraceIdentifier);
        }
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested) { }
        catch (Exception exception)
        {
            var status = exception switch
            {
                NotFoundException => 404,
                ConflictException => 409,
                ValidationException => 400,
                ForbiddenException => 403,
                DomainException => 400,
                DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } } => 409,
                DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.ForeignKeyViolation } } => 409,
                DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.RestrictViolation } } => 409,
                _ => 500
            };
            if (status >= 500) logger.LogError(exception, "Unhandled request failure. TraceId: {TraceId}", context.TraceIdentifier);
            var title = status == 500 ? "An unexpected error occurred." : exception is DbUpdateException ? "The operation conflicts with an existing or related record." : exception.Message;
            ProblemDetails problem = exception is ValidationException validation
                ? new ValidationProblemDetails(validation.Errors.ToDictionary(x => x.Key, x => x.Value))
                : new ProblemDetails();
            problem.Status = status;
            problem.Title = title;
            problem.Type = $"https://httpstatuses.com/{status}";
            problem.Instance = context.Request.Path;
            problem.Extensions["traceId"] = context.TraceIdentifier;
            context.Response.StatusCode = status;
            await context.Response.WriteAsJsonAsync(problem, problem.GetType(), options: null, contentType: "application/problem+json", cancellationToken: context.RequestAborted);
        }
    }
}
