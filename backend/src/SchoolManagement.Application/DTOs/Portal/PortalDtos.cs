using SchoolManagement.Application.DTOs.Exams;
using SchoolManagement.Domain.Enums.Fees;

namespace SchoolManagement.Application.DTOs.Portal;

public sealed record ParentRequest(string StudentId, string Username, string DisplayName, string? InitialPassword = null, bool MustChangePassword = true);
public sealed record ParentFilter(string? StudentId = null, int Page = 1, int PageSize = 20);
public sealed record ParentDto(string Id, string Username, string DisplayName, string? StudentId, string? StudentName, bool IsActive, bool MustChangePassword, DateTime? LastLoginAt);
public sealed record ParentCredentialsDto(ParentDto Parent, string TemporaryPassword);
public sealed record ParentPasswordDto(string Id, string TemporaryPassword);
public sealed record PortalBillFilter(int? Year = null, int? Month = null, BillStatus? Status = null, int Page = 1, int PageSize = 20);
public sealed record PortalHomeworkFilter(DateOnly? From = null, DateOnly? To = null, int Page = 1, int PageSize = 20);
public sealed record PortalOverviewDto(ExamStudentDto Student, decimal AttendancePercentage, decimal OutstandingFees, PortalReportSummaryDto? LatestReportCard);
public sealed record PortalReportSummaryDto(string ExamId, string ExamTitle, decimal Percentage, string Grade, int Position, int ClassSize);
