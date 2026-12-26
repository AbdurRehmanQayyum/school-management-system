using System.Text;
using System.Text.Json.Serialization;
using FluentValidation;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using SchoolManagement.Api.Middleware;
using SchoolManagement.Api.Validation;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Application.Services;
using SchoolManagement.Infrastructure;
using SchoolManagement.Infrastructure.Persistence;
using SchoolManagement.Infrastructure.Identity;

var builder = WebApplication.CreateBuilder(args);
builder.Logging.ClearProviders();
builder.Logging.AddConsole();
var services = builder.Services;
services.AddInfrastructureServices(builder.Configuration);

// Services (Application contracts)
services.AddScoped<ISetupService, SetupService>();
services.AddScoped<IAuthService, AuthService>();
services.AddScoped<ISessionService, SessionService>();
services.AddScoped<ICampusService, CampusService>();
services.AddScoped<IClassService, ClassService>();
services.AddScoped<ISectionService, SectionService>();
services.AddScoped<ISubjectService, SubjectService>();
services.AddScoped<IStudentService, StudentService>();
services.AddScoped<ISettingsService, SettingsService>();

services.AddValidatorsFromAssemblyContaining<SetupRequestValidator>();
services.AddScoped<ValidationFilter>();
services.AddControllers(options => options.Filters.Add<ValidationFilter>()).AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(allowIntegerValues: false)));
services.AddProblemDetails();
services.AddEndpointsApiExplorer();
services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo { Title = "School Management API", Version = "v1" });
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme { Type = SecuritySchemeType.Http, Scheme = "bearer", BearerFormat = "JWT" });
    options.AddSecurityRequirement(document => new OpenApiSecurityRequirement { [new OpenApiSecuritySchemeReference("Bearer", document)] = [] });
});

var secret = builder.Configuration["Jwt:Secret"];
if (string.IsNullOrWhiteSpace(secret) || Encoding.UTF8.GetByteCount(secret) < 32)
    throw new InvalidOperationException("Configure Jwt:Secret with at least 32 UTF-8 bytes using user secrets or environment variables.");
services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
}).AddJwtBearer(options =>
{
    options.MapInboundClaims = false;
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true, ValidIssuer = "SchoolManagement.Api",
        ValidateAudience = true, ValidAudience = "SchoolManagement.Client",
        ValidateIssuerSigningKey = true, IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret)),
        ValidateLifetime = true, ClockSkew = TimeSpan.Zero,
        ValidAlgorithms = [SecurityAlgorithms.HmacSha256], NameClaimType = "username", RoleClaimType = "role"
    };
    options.Events = new JwtBearerEvents
    {
        OnAuthenticationFailed = context =>
        {
            context.HttpContext.RequestServices.GetRequiredService<ILoggerFactory>().CreateLogger("Authentication").LogWarning("Bearer authentication failed. TraceId: {TraceId}", context.HttpContext.TraceIdentifier);
            return Task.CompletedTask;
        },
        OnChallenge = async context =>
        {
            context.HandleResponse();
            context.Response.StatusCode = 401;
            context.Response.Headers.WWWAuthenticate = "Bearer";
            await Results.Problem(statusCode: 401, title: "Authentication is required.").ExecuteAsync(context.HttpContext);
        },
        OnForbidden = context => Results.Problem(statusCode: 403, title: "Access is forbidden.").ExecuteAsync(context.HttpContext)
    };
});
services.AddAuthorization();
var origins = builder.Environment.IsDevelopment() ? new[] { "http://localhost:3000" } : builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
if (!builder.Environment.IsDevelopment() && (origins.Length == 0 || origins.Any(x => !Uri.TryCreate(x, UriKind.Absolute, out var uri) || uri.Scheme != "https" || x.Contains('*'))))
    throw new InvalidOperationException("Production requires explicit HTTPS frontend origins in Cors:AllowedOrigins.");
services.AddCors(options => options.AddDefaultPolicy(policy => policy.WithOrigins(origins).AllowAnyMethod().AllowAnyHeader().AllowCredentials()));

var app = builder.Build();
if (args.Contains("seed", StringComparer.OrdinalIgnoreCase))
{
    if (!app.Environment.IsDevelopment()) throw new InvalidOperationException("Demo seeding is allowed only in Development.");
    using var scope = app.Services.CreateScope();
    await DemoSeeder.SeedAsync(scope.ServiceProvider);
    return;
}
app.UseMiddleware<GlobalExceptionHandlerMiddleware>();
if (app.Environment.IsDevelopment()) { app.UseSwagger(); app.UseSwaggerUI(); }
app.UseCors();
app.UseAuthentication();
app.UseMiddleware<ParentStaffWallMiddleware>();
app.UseMiddleware<TeacherStaffWallMiddleware>();
app.UseAuthorization();
app.MapControllers();
app.Run();
