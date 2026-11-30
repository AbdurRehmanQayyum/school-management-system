using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolManagement.Application.DTOs.Auth;
using SchoolManagement.Application.DTOs.Setup;
using SchoolManagement.Application.Interfaces.Services;

namespace SchoolManagement.Api.Controllers;

[ApiController]
[Route("api/auth")]
[Authorize]
public sealed class AuthController(ISetupService setup, IAuthService auth) : ControllerBase
{
    [HttpPost("setup")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponse>> Setup(SetupRequest request, CancellationToken cancellationToken) => Ok(await setup.SetupAsync(request, cancellationToken));

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request, CancellationToken cancellationToken)
    {
        var result = await auth.LoginAsync(request, cancellationToken);
        if (result is not null) return Ok(result);
        return Problem(statusCode: StatusCodes.Status401Unauthorized, title: "Invalid school code, username or password.");
    }

    [HttpGet("me")]
    public async Task<ActionResult<CurrentUserDto>> Me(CancellationToken cancellationToken)
    {
        var result = await auth.GetCurrentUserAsync(cancellationToken);
        return result is null ? Problem(statusCode: StatusCodes.Status401Unauthorized, title: "Authentication is required.") : Ok(result);
    }
}
