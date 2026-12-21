using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Homework;
using SchoolManagement.Domain.Entities.SchoolWork;

namespace SchoolManagement.Application.Interfaces.Repositories;

public interface IAnnouncementRepository
{
    Task<PagedResult<Announcement>> ListAsync(string schoolId, AnnouncementFilter filter, bool includeSchoolWide, CancellationToken ct);
    Task<Announcement?> GetAsync(string schoolId, string id, CancellationToken ct);
    void Add(Announcement announcement);
    void Remove(Announcement announcement);
    Task SaveAsync(CancellationToken ct);
}
