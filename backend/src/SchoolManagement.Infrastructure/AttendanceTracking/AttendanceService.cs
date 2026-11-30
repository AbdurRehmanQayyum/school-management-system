using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Attendance;
using SchoolManagement.Application.Interfaces.Identity;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Infrastructure.AttendanceTracking;

public sealed class AttendanceService(IAttendanceRepository repository, ICurrentUserService current) : IAttendanceService
{
    private string SchoolId => current.SchoolId;
    private static DateOnly RequiredDate(DateOnly? value) => value ?? throw new ValidationException("A date is required.");
    private static (DateOnly From, DateOnly To) Period(int year, int? month)
    {
        if (year is < 1 or > 9999 || month is < 1 or > 12) throw new ValidationException("Year must be 1–9999 and month must be 1–12.");
        return (new(year, month ?? 1, 1), new(year, month ?? 12, month.HasValue ? DateTime.DaysInMonth(year, month.Value) : 31));
    }
    private static AttendanceTotalsDto Totals(IEnumerable<StudentAttendance> rows)
    {
        var statuses = rows.GroupBy(x => x.Status).ToDictionary(x => x.Key, x => x.Count());
        return new(statuses.GetValueOrDefault(StudentAttendanceStatus.PRESENT), statuses.GetValueOrDefault(StudentAttendanceStatus.ABSENT), statuses.GetValueOrDefault(StudentAttendanceStatus.LEAVE), statuses.GetValueOrDefault(StudentAttendanceStatus.LATE));
    }
    private static List<AttendanceStudentDto> IncludeHistorical(IReadOnlyList<AttendanceStudentDto> roster, IReadOnlyList<StudentAttendance> rows) => roster.Concat(rows.Select(row => new AttendanceStudentDto(row.StudentId, row.Student.AdmissionNo, row.Student.Name, row.Student.RollNo, row.Student.FatherName, row.Student.Mobile, row.ClassId, row.Class.Name, row.SectionId, row.Section.Name))).DistinctBy(x => x.StudentId).OrderBy(x => x.RollNo ?? int.MaxValue).ThenBy(x => x.Name, StringComparer.Ordinal).ThenBy(x => x.StudentId, StringComparer.Ordinal).ToList();

    public async Task<AttendanceDaySheetDto> GetDaySheetAsync(AttendanceDayQuery query, CancellationToken ct = default)
    {
        var date = RequiredDate(query.Date);
        var group = await repository.GetGroupAsync(SchoolId, query.ClassId, query.SectionId, ct);
        var roster = await repository.GetRosterAsync(SchoolId, query.ClassId, query.SectionId, ct);
        var records = await repository.GetRecordsAsync(SchoolId, date, date, query.ClassId, query.SectionId, null, ct);
        var marks = records.ToDictionary(x => x.StudentId);
        return new(group.Class, group.Section, date, IncludeHistorical(roster, records).Select(student => { marks.TryGetValue(student.StudentId, out var mark); return new DaySheetStudentDto(student.StudentId, student.Name, student.RollNo, mark?.Status, mark?.Note, mark is not null); }).ToList());
    }
    public Task<MarkAttendanceResult> MarkAsync(MarkAttendanceCommand command, CancellationToken ct = default)
    {
        if (RequiredDate(command.Date) > DateOnly.FromDateTime(DateTime.UtcNow)) throw new ValidationException("Attendance cannot be marked for a future date.");
        if (command.Entries is null || command.Entries.Count == 0) throw new ValidationException("At least one attendance entry is required.");
        if (command.Entries.Any(x => x is null || string.IsNullOrWhiteSpace(x.StudentId) || !Enum.IsDefined(x.Status) || x.Note?.Length > 200)) throw new ValidationException("Each entry needs a student, a valid status and a note of at most 200 characters.");
        if (command.Entries.Select(x => x.StudentId).Distinct().Count() != command.Entries.Count) throw new ValidationException("Each student can occur only once in a marking request.");
        return repository.MarkAsync(SchoolId, current.UserId, command, ct);
    }
    public async Task<AttendanceGridDto> GetGridAsync(AttendanceGridQuery query, CancellationToken ct = default)
    {
        var (from, to) = Period(query.Year, query.Month);
        var group = await repository.GetGroupAsync(SchoolId, query.ClassId, query.SectionId, ct);
        var roster = await repository.GetRosterAsync(SchoolId, query.ClassId, query.SectionId, ct);
        var records = await repository.GetRecordsAsync(SchoolId, from, to, query.ClassId, query.SectionId, null, ct);
        var markedDates = records.Select(x => x.Date).ToHashSet();
        var days = Enumerable.Range(1, to.Day).Select(day => new AttendanceGridDayDto(day, new(query.Year, query.Month, day), markedDates.Contains(new(query.Year, query.Month, day)))).ToList();
        var byStudent = records.ToLookup(x => x.StudentId);
        var students = IncludeHistorical(roster, records).Select(student =>
        {
            var marks = byStudent[student.StudentId].ToDictionary(x => x.Date.Day, x => x.Status);
            var totals = Totals(byStudent[student.StudentId]);
            return new AttendanceGridStudentDto(student.StudentId, student.Name, student.RollNo, days.ToDictionary(x => x.Day, x => marks.TryGetValue(x.Day, out var status) ? (StudentAttendanceStatus?)status : null), totals, totals.Percentage);
        }).ToList();
        return new(group.Class, group.Section, query.Year, query.Month, days, students);
    }
    public async Task<PagedResult<AbsenteeDto>> GetAbsenteesAsync(AbsenteesQuery query, CancellationToken ct = default)
    {
        _ = RequiredDate(query.Date);
        new PageQuery(query.Page, query.PageSize).Validate();
        if (query.ClassId is not null) await repository.CheckClassAsync(SchoolId, query.ClassId, ct);
        return await repository.GetAbsenteesAsync(SchoolId, query, ct);
    }
    public async Task<StudentAttendanceSummaryDto> GetStudentSummaryAsync(string studentId, StudentAttendanceSummaryQuery query, CancellationToken ct = default)
    {
        var (from, to) = Period(query.Year, query.Month);
        var student = await repository.GetStudentAsync(SchoolId, studentId, ct) ?? throw new NotFoundException("Student not found.");
        var records = await repository.GetRecordsAsync(SchoolId, from, to, null, null, studentId, ct);
        var totals = Totals(records);
        return new(student, query.Year, query.Month, totals, totals.Percentage);
    }
    public async Task<PagedResult<LowAttendanceDto>> GetLowAttendanceReportAsync(LowAttendanceQuery query, CancellationToken ct = default)
    {
        if (RequiredDate(query.From) > RequiredDate(query.To)) throw new ValidationException("From must be on or before to.");
        if (query.Threshold is < 0 or > 100) throw new ValidationException("Threshold must be between 0 and 100.");
        new PageQuery(query.Page, query.PageSize).Validate();
        if (query.ClassId is not null) await repository.CheckClassAsync(SchoolId, query.ClassId, ct);
        return await repository.GetLowAttendanceAsync(SchoolId, query, ct);
    }
}
