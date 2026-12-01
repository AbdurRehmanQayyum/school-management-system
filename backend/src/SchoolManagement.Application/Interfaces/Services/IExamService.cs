using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Exams;

namespace SchoolManagement.Application.Interfaces.Services;

public interface IExamService
{
    Task<PagedResult<ExamTypeDto>> GetTypesAsync(ExamTypeFilter filter, CancellationToken ct = default);
    Task<ExamTypeDto> CreateTypeAsync(ExamTypeRequest request, CancellationToken ct = default);
    Task<ExamTypeDto> UpdateTypeAsync(string id, ExamTypeRequest request, CancellationToken ct = default);
    Task<ExamTypeDto> SetTypeActiveAsync(string id, bool isActive, CancellationToken ct = default);
    Task DeleteTypeAsync(string id, CancellationToken ct = default);
    Task<PagedResult<ExamDto>> GetExamsAsync(ExamFilter filter, CancellationToken ct = default);
    Task<ExamDto> GetExamAsync(string id, CancellationToken ct = default);
    Task<ExamDto> CreateExamAsync(ExamRequest request, CancellationToken ct = default);
    Task<ExamDto> UpdateExamAsync(string id, ExamRequest request, CancellationToken ct = default);
    Task<ExamDto> SetStatusAsync(string id, ExamStatusRequest request, CancellationToken ct = default);
    Task DeleteExamAsync(string id, CancellationToken ct = default);
    Task<ExamSubjectsDto> GetSubjectsAsync(string examId, string classId, CancellationToken ct = default);
    Task<AssignExamSubjectsResult> AssignSubjectsAsync(string examId, AssignExamSubjectsRequest request, CancellationToken ct = default);
    Task<ExamSubjectDto> UpdateSubjectAsync(string examId, string id, ExamSubjectRequest request, CancellationToken ct = default);
    Task DeleteSubjectAsync(string examId, string id, CancellationToken ct = default);
    Task<ExamMarksSheetDto> GetMarksSheetAsync(string examSubjectId, CancellationToken ct = default);
    Task<EnterExamMarksResult> EnterMarksAsync(string examSubjectId, EnterExamMarksRequest request, CancellationToken ct = default);
    Task<PagedResult<ReportCardRowDto>> GetReportCardsAsync(string examId, string classId, PageQuery page, CancellationToken ct = default);
    Task<ReportCardDto> GetReportCardAsync(string examId, string studentId, CancellationToken ct = default);
    Task<IReadOnlyList<GradeScaleDto>> GetGradesAsync(CancellationToken ct = default);
    Task<GradeScaleDto> CreateGradeAsync(GradeScaleRequest request, CancellationToken ct = default);
    Task<GradeScaleDto> UpdateGradeAsync(string id, GradeScaleRequest request, CancellationToken ct = default);
    Task DeleteGradeAsync(string id, CancellationToken ct = default);
}
