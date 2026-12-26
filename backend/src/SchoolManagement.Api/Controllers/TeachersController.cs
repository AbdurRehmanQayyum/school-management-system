using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolManagement.Application.DTOs.Teachers;
using SchoolManagement.Application.Interfaces.Services;

namespace SchoolManagement.Api.Controllers;

[ApiController, Route("api/teachers"), Authorize(Roles = "SUPER_ADMIN,ADMIN,PRINCIPAL")]
public sealed class TeachersController(ITeacherService service) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> List([FromQuery] TeacherFilter filter, CancellationToken ct) => Ok(await service.ListAsync(filter, ct));
    [HttpGet("{id}")]
    public async Task<IActionResult> Get(string id, CancellationToken ct) => Ok(await service.GetAsync(id, ct));
    [HttpPost]
    public async Task<IActionResult> Create(TeacherRequest request, CancellationToken ct) => StatusCode(201, await service.CreateAsync(request, ct));
    [HttpPut("{id}")]
    public async Task<IActionResult> Update(string id, TeacherRequest request, CancellationToken ct) => Ok(await service.UpdateAsync(id, request, ct));
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id, CancellationToken ct) { await service.DeleteAsync(id, ct); return Ok(new { deleted = true }); }
    [HttpGet("{id}/assignments")]
    public async Task<IActionResult> Assignments(string id, CancellationToken ct) => Ok(await service.AssignmentsAsync(id, ct));
    [HttpGet("assignments")]
    public async Task<IActionResult> GroupAssignments([FromQuery] string classId, [FromQuery] string sectionId, CancellationToken ct) => Ok(await service.GroupAssignmentsAsync(classId, sectionId, ct));
    [HttpPut("{id}/assignments")]
    public async Task<IActionResult> ReplaceAssignments(string id, ReplaceTeacherAssignmentsRequest request, CancellationToken ct) => Ok(await service.ReplaceAssignmentsAsync(id, request, ct));
    [HttpDelete("{id}/assignments/{assignmentId}")]
    public async Task<IActionResult> DeleteAssignment(string id, string assignmentId, CancellationToken ct) { await service.DeleteAssignmentAsync(id, assignmentId, ct); return Ok(new { deleted = true }); }
}
