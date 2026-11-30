using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Attendance;

namespace SchoolManagement.Application.Interfaces.Services;

public interface IAttendanceService
{
    Task<AttendanceDaySheetDto> GetDaySheetAsync(AttendanceDayQuery query, CancellationToken ct = default);
    Task<MarkAttendanceResult> MarkAsync(MarkAttendanceCommand command, CancellationToken ct = default);
    Task<AttendanceGridDto> GetGridAsync(AttendanceGridQuery query, CancellationToken ct = default);
    Task<PagedResult<AbsenteeDto>> GetAbsenteesAsync(AbsenteesQuery query, CancellationToken ct = default);
    Task<StudentAttendanceSummaryDto> GetStudentSummaryAsync(string studentId, StudentAttendanceSummaryQuery query, CancellationToken ct = default);
    Task<PagedResult<LowAttendanceDto>> GetLowAttendanceReportAsync(LowAttendanceQuery query, CancellationToken ct = default);
}
