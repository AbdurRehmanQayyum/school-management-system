using Microsoft.EntityFrameworkCore;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Infrastructure.Persistence;

namespace SchoolManagement.Infrastructure.Exams;

public sealed class ExamSessionLookup(AppDbContext db) : IExamSessionLookup
{
    public async Task<IReadOnlyDictionary<DateOnly, string?>> ResolveAsync(string schoolId, IReadOnlyCollection<DateOnly> dates, CancellationToken ct)
    {
        if (dates.Count == 0) return new Dictionary<DateOnly, string?>();
        var first = dates.Min(); var last = dates.Max();
        var sessions = await db.AcademicSessions.AsNoTracking().Where(x => x.SchoolId == schoolId && x.StartDate <= last && x.EndDate >= first).OrderByDescending(x => x.StartDate).ThenBy(x => x.Id).Select(x => new { x.Name, x.StartDate, x.EndDate }).ToListAsync(ct);
        return dates.Distinct().ToDictionary(date => date, date => sessions.FirstOrDefault(session => session.StartDate <= date && session.EndDate >= date)?.Name);
    }
}
