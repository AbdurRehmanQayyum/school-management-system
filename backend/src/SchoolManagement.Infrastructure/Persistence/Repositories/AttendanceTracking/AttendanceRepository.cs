using System.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Attendance;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Infrastructure.Persistence.Repositories.AttendanceTracking;

public sealed class AttendanceRepository(AppDbContext db) : IAttendanceRepository
{
    private IQueryable<StudentAttendance> Scoped(string schoolId) => db.StudentAttendances.Where(x => x.SchoolId == schoolId);
    private IQueryable<Student> Students(string schoolId) => db.Students.Where(x => x.Campus.SchoolId == schoolId);
    private static IQueryable<StudentAttendance> WithDetails(IQueryable<StudentAttendance> query) => query.Include(x => x.Student).Include(x => x.Class).Include(x => x.Section);

    public async Task CheckClassAsync(string schoolId, string classId, CancellationToken ct)
    {
        if (!await db.Classes.AnyAsync(x => x.Id == classId && x.Campus.SchoolId == schoolId, ct)) throw new NotFoundException("Class not found.");
    }

    public async Task<AttendanceGroupDto> GetGroupAsync(string schoolId, string classId, string sectionId, CancellationToken ct)
    {
        var schoolClass = await db.Classes.Where(x => x.Id == classId && x.Campus.SchoolId == schoolId).Select(x => new AttendanceClassDto(x.Id, x.Name)).SingleOrDefaultAsync(ct) ?? throw new NotFoundException("Class not found.");
        var section = await db.Sections.Where(x => x.Id == sectionId && x.Class.Campus.SchoolId == schoolId).Select(x => new { x.Id, x.Name, x.ClassId }).SingleOrDefaultAsync(ct) ?? throw new NotFoundException("Section not found.");
        if (section.ClassId != classId) throw new ValidationException("The section does not belong to the selected class.");
        return new(schoolClass, new(section.Id, section.Name));
    }

    public Task<AttendanceStudentDto?> GetStudentAsync(string schoolId, string studentId, CancellationToken ct) => Students(schoolId).Where(x => x.Id == studentId).Select(x => new AttendanceStudentDto(x.Id, x.AdmissionNo, x.Name, x.RollNo, x.FatherName, x.Mobile, x.Section.ClassId, x.Section.Class.Name, x.SectionId, x.Section.Name)).SingleOrDefaultAsync(ct);

    public async Task<IReadOnlyList<AttendanceStudentDto>> GetRosterAsync(string schoolId, string classId, string sectionId, CancellationToken ct) => await Students(schoolId).Where(x => x.Status == StudentStatus.ACTIVE && x.SectionId == sectionId && x.Section.ClassId == classId).OrderBy(x => x.RollNo ?? int.MaxValue).ThenBy(x => x.Name).ThenBy(x => x.Id).Select(x => new AttendanceStudentDto(x.Id, x.AdmissionNo, x.Name, x.RollNo, x.FatherName, x.Mobile, classId, x.Section.Class.Name, sectionId, x.Section.Name)).ToListAsync(ct);

    public async Task<IReadOnlyList<StudentAttendance>> GetRecordsAsync(string schoolId, DateOnly from, DateOnly to, string? classId, string? sectionId, string? studentId, CancellationToken ct)
    {
        var query = Scoped(schoolId).AsNoTracking().Where(x => x.Date >= from && x.Date <= to);
        if (classId is not null) query = query.Where(x => x.ClassId == classId);
        if (sectionId is not null) query = query.Where(x => x.SectionId == sectionId);
        if (studentId is not null) query = query.Where(x => x.StudentId == studentId);
        return await WithDetails(query).OrderBy(x => x.Date).ThenBy(x => x.StudentId).ToListAsync(ct);
    }

    public Task<MarkAttendanceResult> MarkAsync(string schoolId, string userId, MarkAttendanceCommand command, CancellationToken ct) => WriteAsync(async token =>
    {
        await GetGroupAsync(schoolId, command.ClassId, command.SectionId, token);
        if (!await db.Users.AnyAsync(x => x.SchoolId == schoolId && x.Id == userId, token)) throw new NotFoundException("Marking user not found.");
        var ids = command.Entries.Select(x => x.StudentId).ToArray();
        var students = await Students(schoolId).Where(x => ids.Contains(x.Id)).Select(x => new { x.Id, x.SectionId, x.Section.ClassId }).ToListAsync(token);
        if (students.Count != ids.Length) throw new NotFoundException("Student not found.");
        var date = command.Date!.Value;
        var existing = await Scoped(schoolId).Where(x => x.Date == date && ids.Contains(x.StudentId)).OrderBy(x => x.StudentId).ToDictionaryAsync(x => x.StudentId, token);
        // A previously marked row is proof of historical membership, so it can
        // be edited in its original group after promotion. Never move that row.
        foreach (var student in students)
        {
            if (existing.TryGetValue(student.Id, out var row))
            {
                if (row.ClassId != command.ClassId || row.SectionId != command.SectionId) throw new ValidationException("Attendance already exists in a different class-section for this date. Edit its original group.");
            }
            else if (student.SectionId != command.SectionId || student.ClassId != command.ClassId) throw new ValidationException("Every student must belong to the selected class-section.");
        }
        var saved = 0;
        var updated = 0;
        var now = DateTime.UtcNow;
        foreach (var entry in command.Entries.OrderBy(x => x.StudentId, StringComparer.Ordinal))
        {
            if (!existing.TryGetValue(entry.StudentId, out var row))
            {
                row = new StudentAttendance { SchoolId = schoolId, StudentId = entry.StudentId, ClassId = command.ClassId, SectionId = command.SectionId, Date = date };
                db.StudentAttendances.Add(row);
                saved++;
            }
            else updated++;
            row.Status = entry.Status;
            row.Note = entry.Note;
            row.MarkedByUserId = userId;
            row.MarkedAt = now;
        }
        return new MarkAttendanceResult(saved, updated);
    }, ct);

    public async Task<PagedResult<AbsenteeDto>> GetAbsenteesAsync(string schoolId, AbsenteesQuery filters, CancellationToken ct)
    {
        var query = Scoped(schoolId).AsNoTracking().Where(x => x.Date == filters.Date!.Value && x.Status == StudentAttendanceStatus.ABSENT);
        if (filters.ClassId is not null) query = query.Where(x => x.ClassId == filters.ClassId);
        var total = await query.CountAsync(ct);
        var rows = await WithDetails(query).OrderBy(x => x.Class.Name).ThenBy(x => x.Section.Name).ThenBy(x => x.Student.RollNo ?? int.MaxValue).ThenBy(x => x.Student.Name).ThenBy(x => x.StudentId).Skip((filters.Page - 1) * filters.PageSize).Take(filters.PageSize).ToListAsync(ct);
        return new(rows.Select(x => new AbsenteeDto(SnapshotStudent(x), x.Note)).ToList(), total, filters.Page, filters.PageSize);
    }

    public async Task<PagedResult<LowAttendanceDto>> GetLowAttendanceAsync(string schoolId, LowAttendanceQuery filters, CancellationToken ct)
    {
        var range = Scoped(schoolId).AsNoTracking().Where(x => x.Date >= filters.From!.Value && x.Date <= filters.To!.Value);
        if (filters.ClassId is not null) range = range.Where(x => x.ClassId == filters.ClassId);
        var counts = range.GroupBy(x => x.StudentId).Select(group => new
        {
            StudentId = group.Key,
            Present = group.Count(x => x.Status == StudentAttendanceStatus.PRESENT),
            Absent = group.Count(x => x.Status == StudentAttendanceStatus.ABSENT),
            Leave = group.Count(x => x.Status == StudentAttendanceStatus.LEAVE),
            Late = group.Count(x => x.Status == StudentAttendanceStatus.LATE),
            MarkedDays = group.Count()
        });
        // Decimal round translates to PostgreSQL numeric round, which rounds
        // midpoint ties away from zero, matching the DTO's percentage formula.
        var eligible = counts.Select(x => new { Counts = x, Percentage = Math.Round(100m * (x.Present + x.Late) / x.MarkedDays, 1) }).Where(x => x.Percentage < filters.Threshold);
        var total = await eligible.CountAsync(ct);
        var page = await eligible.OrderBy(x => x.Percentage).ThenBy(x => x.Counts.StudentId).Skip((filters.Page - 1) * filters.PageSize).Take(filters.PageSize).ToListAsync(ct);
        var ids = page.Select(x => x.Counts.StudentId).ToArray();
        // One row per student: use the last snapshot in the selected period,
        // not today's class membership. No N+1 lookup or unbounded report load.
        var latest = await WithDetails(range.Where(x => ids.Contains(x.StudentId) && !range.Any(other => other.StudentId == x.StudentId && other.Date > x.Date))).ToDictionaryAsync(x => x.StudentId, ct);
        return new(page.Select(x => new LowAttendanceDto(SnapshotStudent(latest[x.Counts.StudentId]), new(x.Counts.Present, x.Counts.Absent, x.Counts.Leave, x.Counts.Late), x.Percentage)).ToList(), total, filters.Page, filters.PageSize);
    }

    private static AttendanceStudentDto SnapshotStudent(StudentAttendance row) => new(row.StudentId, row.Student.AdmissionNo, row.Student.Name, row.Student.RollNo, row.Student.FatherName, row.Student.Mobile, row.ClassId, row.Class.Name, row.SectionId, row.Section.Name);

    // Also used by the demo extension so repeat/concurrent seeding never
    // overwrites a mark entered by an administrator.
    public Task<int> SeedMissingAsync(string schoolId, IReadOnlyList<StudentAttendance> rows, CancellationToken ct) => WriteAsync(async token =>
    {
        if (rows.Any(x => x.SchoolId != schoolId)) throw new InvalidOperationException("Seed school mismatch.");
        var from = rows.Min(x => x.Date);
        var to = rows.Max(x => x.Date);
        var keys = (await Scoped(schoolId).Where(x => x.Date >= from && x.Date <= to).Select(x => new { x.StudentId, x.Date }).ToListAsync(token)).Select(x => (x.StudentId, x.Date)).ToHashSet();
        var missing = rows.Where(x => !keys.Contains((x.StudentId, x.Date))).ToList();
        db.StudentAttendances.AddRange(missing);
        return missing.Count;
    }, ct);

    private async Task<T> WriteAsync<T>(Func<CancellationToken, Task<T>> operation, CancellationToken ct)
    {
        for (var attempt = 0; ; attempt++)
        {
            await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
            try
            {
                var result = await operation(ct);
                await db.SaveChangesAsync(ct);
                await transaction.CommitAsync(ct);
                return result;
            }
            catch (Exception exception)
            {
                await transaction.RollbackAsync(CancellationToken.None);
                db.ChangeTracker.Clear();
                var postgres = exception.GetBaseException() as PostgresException;
                var retryable = postgres?.SqlState is PostgresErrorCodes.SerializationFailure or PostgresErrorCodes.DeadlockDetected || postgres is { SqlState: PostgresErrorCodes.UniqueViolation, ConstraintName: "UX_StudentAttendance_School_Student_Date" };
                if (!retryable) throw;
                if (attempt >= 7) throw new ConflictException("Attendance changed concurrently. Please retry the operation.");
                await Task.Delay(TimeSpan.FromMilliseconds(15 * (attempt + 1)), ct);
            }
        }
    }
}
