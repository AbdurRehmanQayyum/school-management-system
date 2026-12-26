using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.Interfaces.Services;

namespace SchoolManagement.Api.Controllers;

[ApiController, Route("api/teachers/me"), Authorize(Roles = "TEACHER")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class TeacherMeController(ITeacherScopeResolver scope) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Me(CancellationToken ct) => Ok(await scope.MeAsync(ct));
    [HttpGet("students")]
    public async Task<IActionResult> Students([FromQuery] string classId, [FromQuery] string sectionId, int page = 1, int pageSize = 20, CancellationToken ct = default) => Ok(await scope.StudentsAsync(classId, sectionId, new PageQuery(page, pageSize), ct));
}
