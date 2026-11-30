using Microsoft.EntityFrameworkCore;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Infrastructure.Persistence.Repositories;

public sealed class SchoolRepository(AppDbContext db) : ISchoolRepository
{
    // Public bootstrap/login lookup: school code is the explicit tenant discriminator.
    public async Task<School?> FindByCodeAsync(string code, CancellationToken cancellationToken = default) => await db.Schools.SingleOrDefaultAsync(x => x.Code == code, cancellationToken);
    public async Task<School?> GetAsync(string schoolId, CancellationToken cancellationToken = default) => await db.Schools.SingleOrDefaultAsync(x => x.Id == schoolId, cancellationToken);
    public async Task CreateSetupAsync(School school, Campus campus, AcademicSession session, CancellationToken cancellationToken = default)
    {
        db.AddRange(school, campus, session);
        // SetupService's outer transaction also covers Identity's user and role writes.
        await db.SaveChangesAsync(cancellationToken);
    }
    public async Task SaveAsync(School school, CancellationToken cancellationToken = default)
    {
        if (!await db.Schools.AnyAsync(x => x.Id == school.Id, cancellationToken)) throw new NotFoundException("School not found.");
        await db.SaveChangesAsync(cancellationToken);
    }
}
