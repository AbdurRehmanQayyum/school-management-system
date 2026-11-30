using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Subjects;
using SchoolManagement.Application.Interfaces.Identity;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Application.Services;

public sealed class SubjectService(ISubjectRepository subjectes, IClassRepository classes, ICurrentUserService current) : ISubjectService
{
    public async Task<PagedResult<SubjectResponse>> ListAsync(string classId, PageQuery page, CancellationToken cancellationToken = default)
    {
        page.Validate();
        if (await classes.GetAsync(current.SchoolId, classId, cancellationToken) is null)
            throw new NotFoundException("Class not found.");
        var result = await subjectes.ListAsync(current.SchoolId, classId, page, cancellationToken);
        return new(result.Items.Select(ResponseMapping.Map).ToList(), result.Total, result.Page, result.PageSize);
    }
    public async Task<SubjectResponse> CreateAsync(CreateSubjectRequest request, CancellationToken cancellationToken = default)
    {
        var parent = await classes.GetAsync(current.SchoolId, request.ClassId, cancellationToken) ?? throw new NotFoundException("Class not found.");
        var entity = new Subject { ClassId = request.ClassId, Name = request.Name.Trim() };
        await subjectes.AddAsync(current.SchoolId, entity, cancellationToken);
        return ResponseMapping.Map(entity);
    }
    public async Task<SubjectResponse> GetAsync(string id, CancellationToken cancellationToken = default) => ResponseMapping.Map(await FindAsync(id, cancellationToken));
    public async Task<SubjectResponse> UpdateAsync(string id, UpdateSubjectRequest request, CancellationToken cancellationToken = default)
    {
        var entity = await FindAsync(id, cancellationToken);
        if (request.Name is not null) entity.Name = request.Name.Trim();
        await subjectes.SaveAsync(current.SchoolId, entity, cancellationToken);
        return ResponseMapping.Map(entity);
    }
    public async Task DeleteAsync(string id, CancellationToken cancellationToken = default) => await subjectes.DeleteAsync(current.SchoolId, await FindAsync(id, cancellationToken), cancellationToken);
    private async Task<Subject> FindAsync(string id, CancellationToken cancellationToken) => await subjectes.GetAsync(current.SchoolId, id, cancellationToken) ?? throw new NotFoundException("Subject not found.");
}
