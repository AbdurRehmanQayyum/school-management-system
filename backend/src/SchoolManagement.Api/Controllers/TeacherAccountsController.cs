using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolManagement.Application.DTOs.Teachers;
using SchoolManagement.Application.Interfaces.Services;

namespace SchoolManagement.Api.Controllers;

// No PRINCIPAL alias on these account-management routes.
[ApiController, Route("api/teachers"), Authorize(Roles = "SUPER_ADMIN,ADMIN")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class TeacherAccountsController(ITeacherAccountService service) : ControllerBase
{
    [HttpGet("{id}/account")]
    public async Task<IActionResult> Account(string id, CancellationToken ct) => Ok(await service.GetAsync(id, ct));
    [HttpPost("{id}/account")]
    public async Task<IActionResult> Create(string id, TeacherAccountRequest request, CancellationToken ct) => StatusCode(201, await service.CreateAsync(id, request, ct));
    [HttpPost("{accountId}/reset-password")]
    public async Task<IActionResult> Reset(string accountId, CancellationToken ct) => Ok(await service.ResetPasswordAsync(accountId, ct));
    [HttpPost("{accountId}/activate")]
    public async Task<IActionResult> Activate(string accountId, CancellationToken ct) => Ok(await service.SetActiveAsync(accountId, true, ct));
    [HttpPost("{accountId}/deactivate")]
    public async Task<IActionResult> Deactivate(string accountId, CancellationToken ct) => Ok(await service.SetActiveAsync(accountId, false, ct));
}
