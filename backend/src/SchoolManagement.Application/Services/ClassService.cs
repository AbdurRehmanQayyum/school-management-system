using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Classes;
using SchoolManagement.Application.Interfaces.Identity;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Application.Services;

public sealed class ClassService(IClassRepository classes, ICampusRepository campuses, ICurrentUserService current) : IClassService
{
    public async Task<PagedResult<ClassResponse>> ListAsync(string? campusId, PageQuery page, CancellationToken cancellationToken = default)
    {
        page.Validate();
        if (campusId is not null && await campuses.GetAsync(current.SchoolId, campusId, cancellationToken) is null)
            throw new NotFoundException("Campus not found.");
        var result = await classes.ListAsync(current.SchoolId, campusId, page, cancellationToken);
        return new(result.Items.Select(ResponseMapping.Map).ToList(), result.Total, result.Page, result.PageSize);
    }
    public async Task<ClassResponse> CreateAsync(CreateClassRequest request, CancellationToken cancellationToken = default)
    {
        var parent = await campuses.GetAsync(current.SchoolId, request.CampusId, cancellationToken) ?? throw new NotFoundException("Campus not found.");
        var entity = new Class { CampusId = request.CampusId, Name = request.Name.Trim(), Level = request.Level };
        await classes.AddAsync(current.SchoolId, entity, cancellationToken);
        return ResponseMapping.Map(entity);
    }
    public async Task<ClassResponse> GetAsync(string id, CancellationToken cancellationToken = default) => ResponseMapping.Map(await FindAsync(id, cancellationToken));
    public async Task<ClassResponse> UpdateAsync(string id, UpdateClassRequest request, CancellationToken cancellationToken = default)
    {
        var entity = await FindAsync(id, cancellationToken);
        if (request.Name is not null) entity.Name = request.Name.Trim();
        if (request.Level.HasValue) entity.Level = request.Level.Value;
        await classes.SaveAsync(current.SchoolId, entity, cancellationToken);
        return ResponseMapping.Map(entity);
    }
    public async Task DeleteAsync(string id, CancellationToken cancellationToken = default) => await classes.DeleteAsync(current.SchoolId, await FindAsync(id, cancellationToken), cancellationToken);
    private async Task<Class> FindAsync(string id, CancellationToken cancellationToken) => await classes.GetAsync(current.SchoolId, id, cancellationToken) ?? throw new NotFoundException("Class not found.");
}
