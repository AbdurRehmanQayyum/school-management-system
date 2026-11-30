using Microsoft.EntityFrameworkCore;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Infrastructure.Persistence.Repositories;

public sealed class StudentRepository(AppDbContext db) : IStudentRepository
{
    private IQueryable<Student> Scoped(string schoolId) => db.Students.Where(x => x.Campus.SchoolId == schoolId && x.Section.Class.Campus.SchoolId == schoolId);
    public async Task<PagedResult<Student>> ListAsync(string schoolId, string? sectionId, StudentStatus? status, string? search, PageQuery page, CancellationToken cancellationToken = default)
    {
        page.Validate();
        var query = Scoped(schoolId).AsNoTracking();
        if (sectionId is not null) query = query.Where(x => x.SectionId == sectionId);
        if (status.HasValue) query = query.Where(x => x.Status == status.Value);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(x => x.Name.ToLower().Contains(term) || x.FatherName.ToLower().Contains(term) || x.AdmissionNo.ToLower().Contains(term));
        }
        var total = await query.CountAsync(cancellationToken);
        var items = await query.OrderBy(x => x.Name).ThenBy(x => x.Id).Skip((page.Page - 1) * page.PageSize).Take(page.PageSize).ToListAsync(cancellationToken);
        return new(items, total, page.Page, page.PageSize);
    }
    public async Task<Student?> GetAsync(string schoolId, string id, CancellationToken cancellationToken = default) => await Scoped(schoolId).SingleOrDefaultAsync(x => x.Id == id, cancellationToken);
    public async Task AddAsync(string schoolId, Student entity, CancellationToken cancellationToken = default)
    {
        if (!(await db.Sections.AnyAsync(x => x.Id == entity.SectionId && x.Class.CampusId == entity.CampusId && x.Class.Campus.SchoolId == schoolId, cancellationToken))) throw new NotFoundException("Parent not found.");
        await db.Students.AddAsync(entity, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
    }
    public async Task SaveAsync(string schoolId, Student entity, CancellationToken cancellationToken = default)
    {
        if (!await Scoped(schoolId).AnyAsync(x => x.Id == entity.Id, cancellationToken)) throw new NotFoundException("Student not found.");
        await db.SaveChangesAsync(cancellationToken);
    }
}
