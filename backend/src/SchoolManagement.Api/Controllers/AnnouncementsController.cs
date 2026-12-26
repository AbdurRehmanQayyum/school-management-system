using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolManagement.Application.DTOs.Homework;
using SchoolManagement.Application.Interfaces.Services;

namespace SchoolManagement.Api.Controllers;

[ApiController, Route("api/announcements"), Authorize(Roles = "SUPER_ADMIN,ADMIN,PRINCIPAL,TEACHER")]
public sealed class AnnouncementsController(IAnnouncementService service) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> List([FromQuery] AnnouncementFilter filter, CancellationToken ct) => Ok(await service.ListAsync(filter, ct));
    [HttpPost, Authorize(Roles = "SUPER_ADMIN,ADMIN,PRINCIPAL")]
    public async Task<IActionResult> Create(AnnouncementRequest request, CancellationToken ct) => StatusCode(201, await service.CreateAsync(request, ct));
    [HttpPut("{id}"), Authorize(Roles = "SUPER_ADMIN,ADMIN,PRINCIPAL")]
    public async Task<IActionResult> Update(string id, AnnouncementRequest request, CancellationToken ct) => Ok(await service.UpdateAsync(id, request, ct));
    [HttpDelete("{id}"), Authorize(Roles = "SUPER_ADMIN,ADMIN,PRINCIPAL")]
    public async Task<IActionResult> Delete(string id, CancellationToken ct) { await service.DeleteAsync(id, ct); return Ok(new { deleted = true }); }
}
