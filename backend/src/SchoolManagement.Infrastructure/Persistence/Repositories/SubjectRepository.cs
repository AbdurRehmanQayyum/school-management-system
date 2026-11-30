using Microsoft.EntityFrameworkCore;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Infrastructure.Persistence.Repositories;

public sealed class SubjectRepository(AppDbContext db) : ISubjectRepository
{
    private IQueryable<Subject> Scoped(string schoolId) => db.Subjects.Where(x => x.Class.Campus.SchoolId == schoolId);
    public async Task<PagedResult<Subject>> ListAsync(string schoolId, string classId, PageQuery page, CancellationToken cancellationToken = default)
    {
        page.Validate();
        var query = Scoped(schoolId).AsNoTracking();
        query = query.Where(x => x.ClassId == classId);
        var total = await query.CountAsync(cancellationToken);
        var items = await query.OrderBy(x => x.Name).ThenBy(x => x.Id).Skip((page.Page - 1) * page.PageSize).Take(page.PageSize).ToListAsync(cancellationToken);
        return new(items, total, page.Page, page.PageSize);
    }
    public async Task<Subject?> GetAsync(string schoolId, string id, CancellationToken cancellationToken = default) => await Scoped(schoolId).SingleOrDefaultAsync(x => x.Id == id, cancellationToken);
    public async Task AddAsync(string schoolId, Subject entity, CancellationToken cancellationToken = default)
    {
        if (!(await db.Classes.AnyAsync(x => x.Id == entity.ClassId && x.Campus.SchoolId == schoolId, cancellationToken))) throw new NotFoundException("Parent not found.");
        await db.Subjects.AddAsync(entity, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
    }
    public async Task SaveAsync(string schoolId, Subject entity, CancellationToken cancellationToken = default)
    {
        if (!await Scoped(schoolId).AnyAsync(x => x.Id == entity.Id, cancellationToken)) throw new NotFoundException("Subject not found.");
        await db.SaveChangesAsync(cancellationToken);
    }
    public async Task DeleteAsync(string schoolId, Subject entity, CancellationToken cancellationToken = default)
    {
        if (!await Scoped(schoolId).AnyAsync(x => x.Id == entity.Id, cancellationToken)) throw new NotFoundException("Subject not found.");
        db.Subjects.Remove(entity);
        await db.SaveChangesAsync(cancellationToken);
    }
}
