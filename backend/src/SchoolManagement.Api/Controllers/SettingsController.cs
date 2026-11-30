using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolManagement.Application.DTOs.Settings;
using SchoolManagement.Application.Interfaces.Services;

namespace SchoolManagement.Api.Controllers;

[ApiController]
[Route("api/settings")]
[Authorize(Roles = "PRINCIPAL")]
public sealed class SettingsController(ISettingsService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<SettingsResponse>> Get(CancellationToken cancellationToken) => Ok(await service.GetAsync(cancellationToken));

    [HttpPatch]
    public async Task<ActionResult<SettingsResponse>> Update(UpdateSettingsRequest request, CancellationToken cancellationToken) => Ok(await service.UpdateAsync(request, cancellationToken));
}
