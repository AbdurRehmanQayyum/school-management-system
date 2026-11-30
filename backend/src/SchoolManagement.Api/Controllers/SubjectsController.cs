using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Subjects;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Api.Controllers;

[ApiController]
[Route("api/subjects")]
[Authorize(Roles = "PRINCIPAL")]
public sealed class SubjectsController(ISubjectService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResult<SubjectResponse>>> List([FromQuery] string classId, [FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken cancellationToken = default) => Ok(await service.ListAsync(classId, new PageQuery(page, pageSize), cancellationToken));

    [HttpPost]
    public async Task<ActionResult<SubjectResponse>> Create(CreateSubjectRequest request, CancellationToken cancellationToken)
    {
        var result = await service.CreateAsync(request, cancellationToken);
        return CreatedAtAction(nameof(Get), new { id = result.Id }, result);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<SubjectResponse>> Get(string id, CancellationToken cancellationToken) => Ok(await service.GetAsync(id, cancellationToken));

    [HttpPatch("{id}")]
    public async Task<ActionResult<SubjectResponse>> Update(string id, UpdateSubjectRequest request, CancellationToken cancellationToken) => Ok(await service.UpdateAsync(id, request, cancellationToken));

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id, CancellationToken cancellationToken)
    {
        await service.DeleteAsync(id, cancellationToken);
        return Ok(new { deleted = true });
    }
}
