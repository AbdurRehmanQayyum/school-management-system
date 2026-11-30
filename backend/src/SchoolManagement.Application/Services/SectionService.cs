using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Sections;
using SchoolManagement.Application.Interfaces.Identity;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Application.Services;

public sealed class SectionService(ISectionRepository sectiones, IClassRepository classes, ICurrentUserService current) : ISectionService
{
    public async Task<PagedResult<SectionResponse>> ListAsync(string classId, PageQuery page, CancellationToken cancellationToken = default)
    {
        page.Validate();
        if (await classes.GetAsync(current.SchoolId, classId, cancellationToken) is null)
            throw new NotFoundException("Class not found.");
        var result = await sectiones.ListAsync(current.SchoolId, classId, page, cancellationToken);
        return new(result.Items.Select(ResponseMapping.Map).ToList(), result.Total, result.Page, result.PageSize);
    }
    public async Task<SectionResponse> CreateAsync(CreateSectionRequest request, CancellationToken cancellationToken = default)
    {
        var parent = await classes.GetAsync(current.SchoolId, request.ClassId, cancellationToken) ?? throw new NotFoundException("Class not found.");
        if (request.ClassTeacherId is not null && !await sectiones.IsTeacherInCampusAsync(current.SchoolId, request.ClassTeacherId, parent.CampusId, cancellationToken))
            throw new NotFoundException("Teacher not found in this campus.");
        var entity = new Section { ClassId = request.ClassId, Name = request.Name.Trim(), ClassTeacherId = request.ClassTeacherId };
        await sectiones.AddAsync(current.SchoolId, entity, cancellationToken);
        return ResponseMapping.Map(entity);
    }
    public async Task<SectionResponse> GetAsync(string id, CancellationToken cancellationToken = default) => ResponseMapping.Map(await FindAsync(id, cancellationToken));
    public async Task<SectionResponse> UpdateAsync(string id, UpdateSectionRequest request, CancellationToken cancellationToken = default)
    {
        var entity = await FindAsync(id, cancellationToken);
        if (request.Name is not null) entity.Name = request.Name.Trim();
        if (request.ClassTeacherId is not null)
        {
            var parent = await classes.GetAsync(current.SchoolId, entity.ClassId, cancellationToken) ?? throw new NotFoundException("Class not found.");
            if (!await sectiones.IsTeacherInCampusAsync(current.SchoolId, request.ClassTeacherId, parent.CampusId, cancellationToken)) throw new NotFoundException("Teacher not found in this campus.");
            entity.ClassTeacherId = request.ClassTeacherId;
        }
        await sectiones.SaveAsync(current.SchoolId, entity, cancellationToken);
        return ResponseMapping.Map(entity);
    }
    public async Task DeleteAsync(string id, CancellationToken cancellationToken = default) => await sectiones.DeleteAsync(current.SchoolId, await FindAsync(id, cancellationToken), cancellationToken);
    private async Task<Section> FindAsync(string id, CancellationToken cancellationToken) => await sectiones.GetAsync(current.SchoolId, id, cancellationToken) ?? throw new NotFoundException("Section not found.");
}
