using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolManagement.Application.DTOs.Homework;
using SchoolManagement.Application.Interfaces.Services;

namespace SchoolManagement.Api.Controllers;

[ApiController, Route("api/homework"), Authorize(Roles = "SUPER_ADMIN,ADMIN,PRINCIPAL,TEACHER")]
public sealed class HomeworkController(IHomeworkService service, ITeacherScopeResolver scope) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> List([FromQuery] HomeworkFilter filter, CancellationToken ct) => Ok(await service.ListAsync(filter, ct));
    [HttpPost]
    public async Task<IActionResult> Create(HomeworkRequest request, CancellationToken ct) { await scope.AssertHomeworkComboAsync(request.ClassId, request.SectionId, request.SubjectId, ct); return StatusCode(201, await service.CreateAsync(request, ct)); }
    [HttpPut("{id}")]
    public async Task<IActionResult> Update(string id, HomeworkRequest request, CancellationToken ct) { await scope.AssertExistingHomeworkAsync(id, ct); await scope.AssertHomeworkComboAsync(request.ClassId, request.SectionId, request.SubjectId, ct); return Ok(await service.UpdateAsync(id, request, ct)); }
    [HttpDelete("{id}"), Authorize(Roles = "SUPER_ADMIN,ADMIN,PRINCIPAL")]
    public async Task<IActionResult> Delete(string id, CancellationToken ct) { await service.DeleteAsync(id, ct); return Ok(new { deleted = true }); }
}
