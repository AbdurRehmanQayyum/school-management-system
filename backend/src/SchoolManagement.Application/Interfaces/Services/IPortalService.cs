using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Attendance;
using SchoolManagement.Application.DTOs.Exams;
using SchoolManagement.Application.DTOs.Fees;
using SchoolManagement.Application.DTOs.Homework;
using SchoolManagement.Application.DTOs.Portal;

namespace SchoolManagement.Application.Interfaces.Services;

public interface IPortalService
{
    Task<PortalOverviewDto> OverviewAsync(CancellationToken ct = default);
    Task<PagedResult<BillDto>> BillsAsync(PortalBillFilter filter, CancellationToken ct = default);
    Task<BillDetailDto> BillAsync(string id, CancellationToken ct = default);
    Task<StudentAttendanceSummaryDto> AttendanceAsync(int year, int month, CancellationToken ct = default);
    Task<PagedResult<ReportCardDto>> ReportCardsAsync(PageQuery page, CancellationToken ct = default);
    Task<ReportCardDto> ReportCardAsync(string examId, CancellationToken ct = default);
    Task<PagedResult<HomeworkDto>> HomeworkAsync(PortalHomeworkFilter filter, CancellationToken ct = default);
    Task<PagedResult<AnnouncementDto>> AnnouncementsAsync(PageQuery page, CancellationToken ct = default);
}
