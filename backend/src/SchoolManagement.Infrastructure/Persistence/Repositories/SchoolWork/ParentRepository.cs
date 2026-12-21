using Microsoft.EntityFrameworkCore;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Domain.Entities;

namespace SchoolManagement.Infrastructure.Persistence.Repositories.SchoolWork;

public sealed class ParentRepository(AppDbContext db) : IParentRepository
{
    public Task<Student?> GetStudentAsync(string schoolId, string studentId, CancellationToken ct) => db.Students.AsNoTracking().Include(x => x.Section).ThenInclude(x => x.Class).Where(x => x.Campus.SchoolId == schoolId && x.Section.Class.Campus.SchoolId == schoolId).SingleOrDefaultAsync(x => x.Id == studentId, ct);
}
