using Microsoft.EntityFrameworkCore;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Infrastructure.Persistence.Repositories;

public sealed class CampusRepository(AppDbContext db) : ICampusRepository
{
    private IQueryable<Campus> Scoped(string schoolId) => db.Campuses.Where(x => x.SchoolId == schoolId);
    public async Task<PagedResult<Campus>> ListAsync(string schoolId, PageQuery page, CancellationToken cancellationToken = default)
    {
        page.Validate();
        var query = Scoped(schoolId).AsNoTracking();

        var total = await query.CountAsync(cancellationToken);
        var items = await query.OrderBy(x => x.Name).ThenBy(x => x.Id).Skip((page.Page - 1) * page.PageSize).Take(page.PageSize).ToListAsync(cancellationToken);
        return new(items, total, page.Page, page.PageSize);
    }
    public async Task<Campus?> GetAsync(string schoolId, string id, CancellationToken cancellationToken = default) => await Scoped(schoolId).SingleOrDefaultAsync(x => x.Id == id, cancellationToken);
    public async Task AddAsync(string schoolId, Campus entity, CancellationToken cancellationToken = default)
    {
        if (!(entity.SchoolId == schoolId)) throw new NotFoundException("Parent not found.");
        await db.Campuses.AddAsync(entity, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
    }
}
