using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Homework;
using SchoolManagement.Application.Interfaces.Identity;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Entities.SchoolWork;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Infrastructure.SchoolWork;

public sealed class HomeworkService(IHomeworkRepository repository, ICurrentUserService current) : IHomeworkService
{
    private async Task<Homework> FindAsync(string id, CancellationToken ct) => await repository.GetAsync(current.SchoolId, id, ct) ?? throw new NotFoundException("Homework not found.");
    internal static void ValidateRange(DateOnly? from, DateOnly? to) { if (from > to) throw new ValidationException("From date must be on or before to date."); }
    public async Task<PagedResult<HomeworkDto>> ListAsync(HomeworkFilter filter, CancellationToken ct = default)
    {
        new PageQuery(filter.Page, filter.PageSize).Validate(); ValidateRange(filter.From, filter.To);
        await repository.ValidateReferencesAsync(current.SchoolId, filter.ClassId, filter.SectionId, filter.SubjectId, ct);
        var result = await repository.ListAsync(current.SchoolId, filter, false, ct);
        return new(result.Items.Select(SchoolWorkMapping.Homework).ToList(), result.Total, result.Page, result.PageSize);
    }
    private async Task ApplyAsync(Homework homework, HomeworkRequest request, CancellationToken ct)
    {
        if (!request.AssignedDate.HasValue || !request.DueDate.HasValue || request.DueDate < request.AssignedDate) throw new ValidationException("Assigned and due dates are required; due date must be on or after assigned date.");
        await repository.ValidateReferencesAsync(current.SchoolId, request.ClassId, request.SectionId, request.SubjectId, ct);
        homework.ClassId = request.ClassId; homework.SectionId = request.SectionId; homework.SubjectId = request.SubjectId;
        homework.Title = request.Title.Trim(); homework.Description = request.Description.Trim(); homework.AssignedDate = request.AssignedDate.Value; homework.DueDate = request.DueDate.Value;
    }
    public async Task<HomeworkDto> CreateAsync(HomeworkRequest request, CancellationToken ct = default)
    {
        if (!await repository.UserExistsAsync(current.SchoolId, current.UserId, ct)) throw new NotFoundException("Creating user not found.");
        var homework = new Homework { SchoolId = current.SchoolId, CreatedByUserId = current.UserId };
        await ApplyAsync(homework, request, ct); repository.Add(homework); await repository.SaveAsync(ct);
        return SchoolWorkMapping.Homework(homework);
    }
    public async Task<HomeworkDto> UpdateAsync(string id, HomeworkRequest request, CancellationToken ct = default)
    {
        var homework = await FindAsync(id, ct); await ApplyAsync(homework, request, ct); await repository.SaveAsync(ct); return SchoolWorkMapping.Homework(homework);
    }
    public async Task DeleteAsync(string id, CancellationToken ct = default) { repository.Remove(await FindAsync(id, ct)); await repository.SaveAsync(ct); }
}
