using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Classes;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Api.Controllers;

[ApiController]
[Route("api/classes")]
[Authorize(Roles = "PRINCIPAL")]
public sealed class ClassesController(IClassService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResult<ClassResponse>>> List([FromQuery] string? campusId = null, [FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken cancellationToken = default) => Ok(await service.ListAsync(campusId, new PageQuery(page, pageSize), cancellationToken));

    [HttpPost]
    public async Task<ActionResult<ClassResponse>> Create(CreateClassRequest request, CancellationToken cancellationToken)
    {
        var result = await service.CreateAsync(request, cancellationToken);
        return CreatedAtAction(nameof(Get), new { id = result.Id }, result);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<ClassResponse>> Get(string id, CancellationToken cancellationToken) => Ok(await service.GetAsync(id, cancellationToken));

    [HttpPatch("{id}")]
    public async Task<ActionResult<ClassResponse>> Update(string id, UpdateClassRequest request, CancellationToken cancellationToken) => Ok(await service.UpdateAsync(id, request, cancellationToken));

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id, CancellationToken cancellationToken)
    {
        await service.DeleteAsync(id, cancellationToken);
        return Ok(new { deleted = true });
    }
}
