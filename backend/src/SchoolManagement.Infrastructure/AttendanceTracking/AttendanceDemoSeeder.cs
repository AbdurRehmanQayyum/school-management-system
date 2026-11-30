using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;
using SchoolManagement.Infrastructure.Persistence;
using SchoolManagement.Infrastructure.Persistence.Repositories.AttendanceTracking;

namespace SchoolManagement.Infrastructure.AttendanceTracking;

public static class AttendanceDemoSeeder
{
    public static async Task SeedAsync(IServiceProvider services, string schoolId, CancellationToken ct)
    {
        var db = services.GetRequiredService<AppDbContext>();
        var userId = await db.Users.Where(x => x.SchoolId == schoolId && x.NormalizedUserName == "ADMIN").Select(x => x.Id).SingleAsync(ct);
        var students = await db.Students.AsNoTracking().Where(x => x.Campus.SchoolId == schoolId && x.Section.Class.Campus.SchoolId == schoolId && x.Status == StudentStatus.ACTIVE).OrderBy(x => x.AdmissionNo).ThenBy(x => x.Id).Select(x => new { x.Id, x.SectionId, x.Section.ClassId }).ToListAsync(ct);
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var now = DateTime.UtcNow;
        var rows = new List<StudentAttendance>();
        for (var date = new DateOnly(today.Year, today.Month, 1); date <= today; date = date.AddDays(1))
        {
            if (date.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday) continue;
            for (var index = 0; index < students.Count; index++)
            {
                var student = students[index];
                // On each weekday the 30-student demo has one absence and one
                // leave: (PRESENT + LATE) / marked = 28/30 = 93.3 percent.
                var cycle = (index + date.DayNumber) % 30;
                // Keep two deterministic follow-up cases below the default
                // 75% threshold, so the low-attendance report is useful too.
                var status = index == 12 ? StudentAttendanceStatus.ABSENT : index == 25 ? StudentAttendanceStatus.LEAVE : date.DayOfWeek == DayOfWeek.Monday && cycle % 5 == 0 ? StudentAttendanceStatus.LATE : StudentAttendanceStatus.PRESENT;
                rows.Add(new StudentAttendance { SchoolId = schoolId, StudentId = student.Id, ClassId = student.ClassId, SectionId = student.SectionId, Date = date, Status = status, MarkedByUserId = userId, MarkedAt = now, Note = status == StudentAttendanceStatus.ABSENT ? "Demo absence" : status == StudentAttendanceStatus.LEAVE ? "Demo approved leave" : null });
            }
        }
        if (rows.Count > 0) await new AttendanceRepository(db).SeedMissingAsync(schoolId, rows, ct);
    }
}
