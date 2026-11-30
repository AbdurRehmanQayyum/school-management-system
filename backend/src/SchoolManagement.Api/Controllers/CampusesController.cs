using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Campuses;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Api.Controllers;

[ApiController]
[Route("api/campuses")]
[Authorize(Roles = "PRINCIPAL")]
public sealed class CampusesController(ICampusService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResult<CampusResponse>>> List([FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken cancellationToken = default) => Ok(await service.ListAsync(new PageQuery(page, pageSize), cancellationToken));

    [HttpPost]
    public async Task<ActionResult<CampusResponse>> Create(CreateCampusRequest request, CancellationToken cancellationToken)
    {
        var result = await service.CreateAsync(request, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, result);
    }
}
