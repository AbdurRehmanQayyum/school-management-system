using Microsoft.EntityFrameworkCore;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Homework;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Entities.SchoolWork;

namespace SchoolManagement.Infrastructure.Persistence.Repositories.SchoolWork;

public sealed class AnnouncementRepository(AppDbContext db, ITeacherScopeResolver scope) : IAnnouncementRepository
{
    public async Task<PagedResult<Announcement>> ListAsync(string schoolId, AnnouncementFilter filter, bool includeSchoolWide, CancellationToken ct)
    {
        var query = db.SchoolAnnouncements.AsNoTracking().Where(x => x.SchoolId == schoolId);
        var assignments = await scope.EffectiveAssignmentsAsync(ct);
        if (assignments is not null)
        {
            var classes = assignments.Select(x => x.ClassId).Distinct().ToArray();
            query = query.Where(x => x.ClassId == null || classes.Contains(x.ClassId));
        }
        if (filter.ClassId is not null) query = query.Where(x => x.ClassId == filter.ClassId || (includeSchoolWide && x.ClassId == null));
        return new(await query.OrderByDescending(x => x.PublishedAt).ThenByDescending(x => x.CreatedAt).ThenBy(x => x.Id).Skip((filter.Page - 1) * filter.PageSize).Take(filter.PageSize).ToListAsync(ct), await query.CountAsync(ct), filter.Page, filter.PageSize);
    }
    public Task<Announcement?> GetAsync(string schoolId, string id, CancellationToken ct) => db.SchoolAnnouncements.SingleOrDefaultAsync(x => x.SchoolId == schoolId && x.Id == id, ct);
    public void Add(Announcement announcement) => db.SchoolAnnouncements.Add(announcement);
    public void Remove(Announcement announcement) => db.SchoolAnnouncements.Remove(announcement);
    public async Task SaveAsync(CancellationToken ct) => await db.SaveChangesAsync(ct);
}
