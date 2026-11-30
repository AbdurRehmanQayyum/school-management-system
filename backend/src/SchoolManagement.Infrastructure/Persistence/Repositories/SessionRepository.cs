using Microsoft.EntityFrameworkCore;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Infrastructure.Persistence.Repositories;

public sealed class SessionRepository(AppDbContext db) : ISessionRepository
{
    public async Task<AcademicSession?> GetActiveAsync(string schoolId, CancellationToken cancellationToken = default) => await db.AcademicSessions.Where(x => x.SchoolId == schoolId && x.IsActive).OrderByDescending(x => x.StartDate).FirstOrDefaultAsync(cancellationToken);
}
