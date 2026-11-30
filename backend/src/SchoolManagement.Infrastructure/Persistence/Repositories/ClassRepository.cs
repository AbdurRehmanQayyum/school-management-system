using Microsoft.EntityFrameworkCore;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Infrastructure.Persistence.Repositories;

public sealed class ClassRepository(AppDbContext db) : IClassRepository
{
    private IQueryable<Class> Scoped(string schoolId) => db.Classes.Where(x => x.Campus.SchoolId == schoolId);
    public async Task<PagedResult<Class>> ListAsync(string schoolId, string? campusId, PageQuery page, CancellationToken cancellationToken = default)
    {
        page.Validate();
        var query = Scoped(schoolId).AsNoTracking();
        if (campusId is not null) query = query.Where(x => x.CampusId == campusId);
        var total = await query.CountAsync(cancellationToken);
        var items = await query.OrderBy(x => x.Level).ThenBy(x => x.Id).Skip((page.Page - 1) * page.PageSize).Take(page.PageSize).ToListAsync(cancellationToken);
        return new(items, total, page.Page, page.PageSize);
    }
    public async Task<Class?> GetAsync(string schoolId, string id, CancellationToken cancellationToken = default) => await Scoped(schoolId).SingleOrDefaultAsync(x => x.Id == id, cancellationToken);
    public async Task AddAsync(string schoolId, Class entity, CancellationToken cancellationToken = default)
    {
        if (!(await db.Campuses.AnyAsync(x => x.Id == entity.CampusId && x.SchoolId == schoolId, cancellationToken))) throw new NotFoundException("Parent not found.");
        await db.Classes.AddAsync(entity, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
    }
    public async Task SaveAsync(string schoolId, Class entity, CancellationToken cancellationToken = default)
    {
        if (!await Scoped(schoolId).AnyAsync(x => x.Id == entity.Id, cancellationToken)) throw new NotFoundException("Class not found.");
        await db.SaveChangesAsync(cancellationToken);
    }
    public async Task DeleteAsync(string schoolId, Class entity, CancellationToken cancellationToken = default)
    {
        if (!await Scoped(schoolId).AnyAsync(x => x.Id == entity.Id, cancellationToken)) throw new NotFoundException("Class not found.");
        db.Classes.Remove(entity);
        await db.SaveChangesAsync(cancellationToken);
    }
}
