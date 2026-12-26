using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolManagement.Application.DTOs.Attendance;
using SchoolManagement.Application.Interfaces.Services;

namespace SchoolManagement.Api.Controllers;

[ApiController]
[Route("api/attendance")]
[Authorize]
public sealed class AttendanceController(IAttendanceService attendance, ITeacherScopeResolver scope) : ControllerBase
{
    [HttpPost("mark"), Authorize(Roles = "SUPER_ADMIN,ADMIN,TEACHER")]
    public async Task<IActionResult> Mark(MarkAttendanceCommand command, CancellationToken ct) { await scope.AssertGroupAsync(command.ClassId, command.SectionId, ct); return Ok(await attendance.MarkAsync(command, ct)); }

    [HttpGet("sheet")]
    public async Task<IActionResult> Sheet([FromQuery] AttendanceDayQuery query, CancellationToken ct) { await scope.AssertGroupAsync(query.ClassId, query.SectionId, ct); return Ok(await attendance.GetDaySheetAsync(query, ct)); }

    [HttpGet("grid")]
    public async Task<IActionResult> Grid([FromQuery] AttendanceGridQuery query, CancellationToken ct) { await scope.AssertGroupAsync(query.ClassId, query.SectionId, ct); return Ok(await attendance.GetGridAsync(query, ct)); }

    [HttpGet("absentees")]
    public async Task<IActionResult> Absentees([FromQuery] AbsenteesQuery query, CancellationToken ct) => Ok(await attendance.GetAbsenteesAsync(query, ct));

    [HttpGet("students/{studentId}/summary")]
    public async Task<IActionResult> Summary(string studentId, [FromQuery] StudentAttendanceSummaryQuery query, CancellationToken ct) => Ok(await attendance.GetStudentSummaryAsync(studentId, query, ct));

    [HttpGet("reports/low")]
    public async Task<IActionResult> Low([FromQuery] LowAttendanceQuery query, CancellationToken ct) => Ok(await attendance.GetLowAttendanceReportAsync(query, ct));
}
