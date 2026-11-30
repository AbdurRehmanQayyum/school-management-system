using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Sections;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Api.Controllers;

[ApiController]
[Route("api/sections")]
[Authorize(Roles = "PRINCIPAL")]
public sealed class SectionsController(ISectionService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResult<SectionResponse>>> List([FromQuery] string classId, [FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken cancellationToken = default) => Ok(await service.ListAsync(classId, new PageQuery(page, pageSize), cancellationToken));

    [HttpPost]
    public async Task<ActionResult<SectionResponse>> Create(CreateSectionRequest request, CancellationToken cancellationToken)
    {
        var result = await service.CreateAsync(request, cancellationToken);
        return CreatedAtAction(nameof(Get), new { id = result.Id }, result);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<SectionResponse>> Get(string id, CancellationToken cancellationToken) => Ok(await service.GetAsync(id, cancellationToken));

    [HttpPatch("{id}")]
    public async Task<ActionResult<SectionResponse>> Update(string id, UpdateSectionRequest request, CancellationToken cancellationToken) => Ok(await service.UpdateAsync(id, request, cancellationToken));

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id, CancellationToken cancellationToken)
    {
        await service.DeleteAsync(id, cancellationToken);
        return Ok(new { deleted = true });
    }
}
