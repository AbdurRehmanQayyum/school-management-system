using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Attendance;
using SchoolManagement.Application.DTOs.Exams;
using SchoolManagement.Application.DTOs.Fees;
using SchoolManagement.Application.DTOs.Homework;
using SchoolManagement.Application.DTOs.Portal;
using SchoolManagement.Application.Interfaces.Identity;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Infrastructure.SchoolWork;

public sealed class PortalService(IPortalRepository repository, IHomeworkRepository homework, IAnnouncementRepository announcements, IFeeService fees, IAttendanceService attendance, IExamService exams, ICurrentUserService current) : IPortalService
{
    private async Task<Student> ChildAsync(CancellationToken ct) => await repository.ResolveChildAsync(current.SchoolId, current.UserId, ct) ?? throw new ForbiddenException("An active parent account linked to a student in this school is required.");
    private async Task<ReportCardDto> CardAsync(Student student, string examId, CancellationToken ct)
    {
        if (!await repository.PublishedExamAsync(current.SchoolId, student.Section.ClassId, examId, ct)) throw new NotFoundException("Published report card not found.");
        return await exams.GetReportCardAsync(examId, student.Id, ct);
    }
    public async Task<PortalOverviewDto> OverviewAsync(CancellationToken ct = default)
    {
        var child = await ChildAsync(ct); var today = DateTime.UtcNow;
        var summary = await attendance.GetStudentSummaryAsync(child.Id, new(today.Year, today.Month), ct);
        var outstanding = await repository.OutstandingFeesAsync(current.SchoolId, child.Id, ct);
        var latest = await repository.PublishedExamIdsAsync(current.SchoolId, child.Section.ClassId, new(1, 1), ct);
        var card = latest.Items.Count == 0 ? null : await CardAsync(child, latest.Items[0], ct);
        var student = new ExamStudentDto(child.Id, child.AdmissionNo, child.Name, child.FatherName, child.Mobile, child.Section.ClassId, child.Section.Class.Name, child.SectionId, child.Section.Name, child.RollNo);
        return new(student, summary.Percentage, outstanding, card is null ? null : new(card.Exam.Id, card.Exam.Title, card.Totals.Percentage, card.Totals.Grade, card.Totals.Position, card.Totals.ClassSize));
    }
    public async Task<PagedResult<BillDto>> BillsAsync(PortalBillFilter filter, CancellationToken ct = default)
    {
        var child = await ChildAsync(ct);
        return await fees.GetBillsAsync(new(child.Id, null, filter.Year, filter.Month, filter.Status, filter.Page, filter.PageSize), ct);
    }
    public async Task<BillDetailDto> BillAsync(string id, CancellationToken ct = default)
    {
        var child = await ChildAsync(ct);
        if (!await repository.OwnsBillAsync(current.SchoolId, child.Id, id, ct)) throw new NotFoundException("Bill not found.");
        return await fees.GetBillAsync(id, ct);
    }
    public async Task<StudentAttendanceSummaryDto> AttendanceAsync(int year, int month, CancellationToken ct = default)
    {
        var child = await ChildAsync(ct);
        return await attendance.GetStudentSummaryAsync(child.Id, new(year, month), ct);
    }
    public async Task<PagedResult<ReportCardDto>> ReportCardsAsync(PageQuery page, CancellationToken ct = default)
    {
        page.Validate(); var child = await ChildAsync(ct);
        var ids = await repository.PublishedExamIdsAsync(current.SchoolId, child.Section.ClassId, page, ct);
        var cards = new List<ReportCardDto>();
        foreach (var id in ids.Items) cards.Add(await CardAsync(child, id, ct));
        return new(cards, ids.Total, ids.Page, ids.PageSize);
    }
    public async Task<ReportCardDto> ReportCardAsync(string examId, CancellationToken ct = default) => await CardAsync(await ChildAsync(ct), examId, ct);
    public async Task<PagedResult<HomeworkDto>> HomeworkAsync(PortalHomeworkFilter filter, CancellationToken ct = default)
    {
        new PageQuery(filter.Page, filter.PageSize).Validate(); HomeworkService.ValidateRange(filter.From, filter.To);
        var child = await ChildAsync(ct);
        var result = await homework.ListAsync(current.SchoolId, new(child.Section.ClassId, child.SectionId, null, filter.From, filter.To, filter.Page, filter.PageSize), true, ct);
        return new(result.Items.Select(SchoolWorkMapping.Homework).ToList(), result.Total, result.Page, result.PageSize);
    }
    public async Task<PagedResult<AnnouncementDto>> AnnouncementsAsync(PageQuery page, CancellationToken ct = default)
    {
        page.Validate(); var child = await ChildAsync(ct);
        var result = await announcements.ListAsync(current.SchoolId, new(child.Section.ClassId, page.Page, page.PageSize), true, ct);
        return new(result.Items.Select(SchoolWorkMapping.Announcement).ToList(), result.Total, result.Page, result.PageSize);
    }
}
