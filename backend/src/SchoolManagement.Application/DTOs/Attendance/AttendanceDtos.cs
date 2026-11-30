using System.Text.Json.Serialization;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Application.DTOs.Attendance;

public sealed record AttendanceEntry(string StudentId, [property: JsonRequired] StudentAttendanceStatus Status, string? Note = null);
public sealed record MarkAttendanceCommand(string ClassId, string SectionId, DateOnly? Date, IReadOnlyList<AttendanceEntry> Entries);
public sealed record MarkAttendanceResult(int Saved, int Updated);
public sealed record AttendanceDayQuery(string ClassId, string SectionId, DateOnly? Date);
public sealed record AttendanceGridQuery(string ClassId, string SectionId, int Year, int Month);
public sealed record AbsenteesQuery(DateOnly? Date, string? ClassId = null, int Page = 1, int PageSize = 20);
public sealed record StudentAttendanceSummaryQuery(int Year, int? Month = null);
public sealed record LowAttendanceQuery(DateOnly? From, DateOnly? To, string? ClassId = null, decimal Threshold = 75, int Page = 1, int PageSize = 20);
public sealed record AttendanceClassDto(string Id, string Name);
public sealed record AttendanceSectionDto(string Id, string Name);
public sealed record AttendanceGroupDto(AttendanceClassDto Class, AttendanceSectionDto Section);
public sealed record AttendanceStudentDto(string StudentId, string AdmissionNo, string Name, int? RollNo, string FatherName, string? Phone, string ClassId, string ClassName, string SectionId, string SectionName);
public sealed record DaySheetStudentDto(string StudentId, string Name, int? RollNo, StudentAttendanceStatus? Status, string? Note, bool IsMarked);
public sealed record AttendanceDaySheetDto(AttendanceClassDto Class, AttendanceSectionDto Section, DateOnly Date, IReadOnlyList<DaySheetStudentDto> Students);
public sealed record AttendanceTotalsDto(int Present, int Absent, int Leave, int Late)
{
    public int MarkedDays => Present + Absent + Leave + Late;
    public decimal Percentage => MarkedDays == 0 ? 0 : Math.Round(100m * (Present + Late) / MarkedDays, 1, MidpointRounding.AwayFromZero);
}
public sealed record AttendanceGridDayDto(int Day, DateOnly Date, bool IsMarked);
public sealed record AttendanceGridStudentDto(string StudentId, string Name, int? RollNo, IReadOnlyDictionary<int, StudentAttendanceStatus?> Statuses, AttendanceTotalsDto Totals, decimal Percentage);
public sealed record AttendanceGridDto(AttendanceClassDto Class, AttendanceSectionDto Section, int Year, int Month, IReadOnlyList<AttendanceGridDayDto> Days, IReadOnlyList<AttendanceGridStudentDto> Students);
public sealed record AbsenteeDto(AttendanceStudentDto Student, string? Note);
public sealed record StudentAttendanceSummaryDto(AttendanceStudentDto Student, int Year, int? Month, AttendanceTotalsDto Totals, decimal Percentage);
public sealed record LowAttendanceDto(AttendanceStudentDto Student, AttendanceTotalsDto Totals, decimal Percentage);
