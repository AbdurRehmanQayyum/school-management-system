using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Homework;
using SchoolManagement.Application.Interfaces.Identity;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Entities.SchoolWork;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Infrastructure.SchoolWork;

public sealed class AnnouncementService(IAnnouncementRepository repository, IHomeworkRepository references, ICurrentUserService current) : IAnnouncementService
{
    private async Task<Announcement> FindAsync(string id, CancellationToken ct) => await repository.GetAsync(current.SchoolId, id, ct) ?? throw new NotFoundException("Announcement not found.");
    public async Task<PagedResult<AnnouncementDto>> ListAsync(AnnouncementFilter filter, CancellationToken ct = default)
    {
        new PageQuery(filter.Page, filter.PageSize).Validate();
        await references.ValidateReferencesAsync(current.SchoolId, filter.ClassId, null, null, ct);
        var result = await repository.ListAsync(current.SchoolId, filter, false, ct);
        return new(result.Items.Select(SchoolWorkMapping.Announcement).ToList(), result.Total, result.Page, result.PageSize);
    }
    private async Task ApplyAsync(Announcement announcement, AnnouncementRequest request, CancellationToken ct)
    {
        await references.ValidateReferencesAsync(current.SchoolId, request.ClassId, null, null, ct);
        announcement.Title = request.Title.Trim(); announcement.Body = request.Body.Trim(); announcement.ClassId = request.ClassId;
    }
    public async Task<AnnouncementDto> CreateAsync(AnnouncementRequest request, CancellationToken ct = default)
    {
        if (!await references.UserExistsAsync(current.SchoolId, current.UserId, ct)) throw new NotFoundException("Creating user not found.");
        var announcement = new Announcement { SchoolId = current.SchoolId, CreatedByUserId = current.UserId };
        await ApplyAsync(announcement, request, ct); repository.Add(announcement); await repository.SaveAsync(ct);
        return SchoolWorkMapping.Announcement(announcement);
    }
    public async Task<AnnouncementDto> UpdateAsync(string id, AnnouncementRequest request, CancellationToken ct = default)
    {
        var announcement = await FindAsync(id, ct); await ApplyAsync(announcement, request, ct); await repository.SaveAsync(ct); return SchoolWorkMapping.Announcement(announcement);
    }
    public async Task DeleteAsync(string id, CancellationToken ct = default) { repository.Remove(await FindAsync(id, ct)); await repository.SaveAsync(ct); }
}
