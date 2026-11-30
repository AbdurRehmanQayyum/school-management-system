using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Attendance;
using SchoolManagement.Domain.Entities;

namespace SchoolManagement.Application.Interfaces.Repositories;

public interface IAttendanceRepository
{
    Task<AttendanceGroupDto> GetGroupAsync(string schoolId, string classId, string sectionId, CancellationToken ct);
    Task CheckClassAsync(string schoolId, string classId, CancellationToken ct);
    Task<AttendanceStudentDto?> GetStudentAsync(string schoolId, string studentId, CancellationToken ct);
    Task<IReadOnlyList<AttendanceStudentDto>> GetRosterAsync(string schoolId, string classId, string sectionId, CancellationToken ct);
    Task<IReadOnlyList<StudentAttendance>> GetRecordsAsync(string schoolId, DateOnly from, DateOnly to, string? classId, string? sectionId, string? studentId, CancellationToken ct);
    Task<MarkAttendanceResult> MarkAsync(string schoolId, string userId, MarkAttendanceCommand command, CancellationToken ct);
    Task<PagedResult<AbsenteeDto>> GetAbsenteesAsync(string schoolId, AbsenteesQuery query, CancellationToken ct);
    Task<PagedResult<LowAttendanceDto>> GetLowAttendanceAsync(string schoolId, LowAttendanceQuery query, CancellationToken ct);
}
