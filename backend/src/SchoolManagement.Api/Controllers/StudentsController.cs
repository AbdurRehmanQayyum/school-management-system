using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Students;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Api.Controllers;

[ApiController]
[Route("api/students")]
[Authorize(Roles = "PRINCIPAL")]
public sealed class StudentsController(IStudentService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResult<StudentResponse>>> List([FromQuery] string? sectionId = null, [FromQuery] StudentStatus? status = null, [FromQuery] string? search = null, [FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken cancellationToken = default) => Ok(await service.ListAsync(sectionId, status, search, new PageQuery(page, pageSize), cancellationToken));

    [HttpPost]
    public async Task<ActionResult<StudentResponse>> Create(CreateStudentRequest request, CancellationToken cancellationToken)
    {
        var result = await service.CreateAsync(request, cancellationToken);
        return CreatedAtAction(nameof(Get), new { id = result.Id }, result);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<StudentResponse>> Get(string id, CancellationToken cancellationToken) => Ok(await service.GetAsync(id, cancellationToken));

    [HttpPatch("{id}")]
    public async Task<ActionResult<StudentResponse>> Update(string id, UpdateStudentRequest request, CancellationToken cancellationToken) => Ok(await service.UpdateAsync(id, request, cancellationToken));
}
