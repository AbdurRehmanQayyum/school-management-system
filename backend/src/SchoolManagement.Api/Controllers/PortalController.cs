using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Portal;
using SchoolManagement.Application.Interfaces.Services;

namespace SchoolManagement.Api.Controllers;

[ApiController, Route("api/portal"), Authorize(Roles = "PARENT")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class PortalController(IPortalService portal) : ControllerBase
{
    [HttpGet("overview")]
    public async Task<IActionResult> Overview(CancellationToken ct) => Ok(await portal.OverviewAsync(ct));
    [HttpGet("bills")]
    public async Task<IActionResult> Bills([FromQuery] PortalBillFilter filter, CancellationToken ct) => Ok(await portal.BillsAsync(filter, ct));
    [HttpGet("bills/{id}")]
    public async Task<IActionResult> Bill(string id, CancellationToken ct) => Ok(await portal.BillAsync(id, ct));
    [HttpGet("attendance")]
    public async Task<IActionResult> Attendance([FromQuery] int year, [FromQuery] int month, CancellationToken ct) => Ok(await portal.AttendanceAsync(year, month, ct));
    [HttpGet("report-cards")]
    public async Task<IActionResult> ReportCards([FromQuery] PageQuery paging, CancellationToken ct) => Ok(await portal.ReportCardsAsync(paging, ct));
    [HttpGet("report-cards/{examId}")]
    public async Task<IActionResult> ReportCard(string examId, CancellationToken ct) => Ok(await portal.ReportCardAsync(examId, ct));
    [HttpGet("homework")]
    public async Task<IActionResult> Homework([FromQuery] PortalHomeworkFilter filter, CancellationToken ct) => Ok(await portal.HomeworkAsync(filter, ct));
    [HttpGet("announcements")]
    public async Task<IActionResult> Announcements([FromQuery] PageQuery paging, CancellationToken ct) => Ok(await portal.AnnouncementsAsync(paging, ct));
}
