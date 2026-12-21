using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolManagement.Application.DTOs.Portal;
using SchoolManagement.Application.Interfaces.Services;

namespace SchoolManagement.Api.Controllers;

// Deliberately excludes PRINCIPAL: this route never receives a module ADMIN alias.
[ApiController, Route("api/parents"), Authorize(Roles = "SUPER_ADMIN,ADMIN")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class ParentsController(IParentService service) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> List([FromQuery] ParentFilter filter, CancellationToken ct) => Ok(await service.ListAsync(filter, ct));
    [HttpPost]
    public async Task<IActionResult> Create(ParentRequest request, CancellationToken ct) => StatusCode(201, await service.CreateAsync(request, ct));
    [HttpPost("{id}/reset-password")]
    public async Task<IActionResult> Reset(string id, CancellationToken ct) => Ok(await service.ResetPasswordAsync(id, ct));
    [HttpPost("{id}/activate")]
    public async Task<IActionResult> Activate(string id, CancellationToken ct) => Ok(await service.SetActiveAsync(id, true, ct));
    [HttpPost("{id}/deactivate")]
    public async Task<IActionResult> Deactivate(string id, CancellationToken ct) => Ok(await service.SetActiveAsync(id, false, ct));
}
