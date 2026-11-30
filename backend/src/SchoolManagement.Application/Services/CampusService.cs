using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Campuses;
using SchoolManagement.Application.Interfaces.Identity;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Application.Services;

public sealed class CampusService(ICampusRepository campuses, ICurrentUserService current) : ICampusService
{
    public async Task<PagedResult<CampusResponse>> ListAsync(PageQuery page, CancellationToken cancellationToken = default)
    {
        page.Validate();
        var result = await campuses.ListAsync(current.SchoolId, page, cancellationToken);
        return new(result.Items.Select(ResponseMapping.Map).ToList(), result.Total, result.Page, result.PageSize);
    }
    public async Task<CampusResponse> CreateAsync(CreateCampusRequest request, CancellationToken cancellationToken = default)
    {
        var entity = new Campus { SchoolId = current.SchoolId, Name = request.Name.Trim(), Phone = request.Phone, Address = request.Address };
        await campuses.AddAsync(current.SchoolId, entity, cancellationToken);
        return ResponseMapping.Map(entity);
    }
}
