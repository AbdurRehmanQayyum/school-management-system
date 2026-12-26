using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Exams;
using SchoolManagement.Application.Interfaces.Services;

namespace SchoolManagement.Api.Controllers;

[ApiController]
[Route("api/exams")]
[Authorize]
public sealed class ExamsController(IExamService exams, ITeacherScopeResolver scope) : ControllerBase
{
    private const string Administrators = "SUPER_ADMIN,ADMIN";
    [HttpGet("types")]
    public async Task<IActionResult> Types([FromQuery] ExamTypeFilter filter, CancellationToken ct) => Ok(await exams.GetTypesAsync(filter, ct));
    [HttpPost("types"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> CreateType(ExamTypeRequest request, CancellationToken ct) => StatusCode(201, await exams.CreateTypeAsync(request, ct));
    [HttpPut("types/{id}"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> UpdateType(string id, ExamTypeRequest request, CancellationToken ct) => Ok(await exams.UpdateTypeAsync(id, request, ct));
    [HttpPatch("types/{id}/active"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> SetActive(string id, ExamTypeActiveRequest request, CancellationToken ct) => Ok(await exams.SetTypeActiveAsync(id, request.IsActive, ct));
    [HttpDelete("types/{id}"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> DeleteType(string id, CancellationToken ct) { await exams.DeleteTypeAsync(id, ct); return Ok(new { deleted = true }); }
    [HttpGet]
    public async Task<IActionResult> List([FromQuery] ExamFilter filter, CancellationToken ct) => Ok(await exams.GetExamsAsync(filter, ct));
    [HttpPost, Authorize(Roles = Administrators)]
    public async Task<IActionResult> Create(ExamRequest request, CancellationToken ct) => StatusCode(201, await exams.CreateExamAsync(request, ct));
    [HttpGet("{id}")]
    public async Task<IActionResult> Get(string id, CancellationToken ct) => Ok(await exams.GetExamAsync(id, ct));
    [HttpPut("{id}"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> Update(string id, ExamRequest request, CancellationToken ct) => Ok(await exams.UpdateExamAsync(id, request, ct));
    [HttpDelete("{id}"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> Delete(string id, CancellationToken ct) { await exams.DeleteExamAsync(id, ct); return Ok(new { deleted = true }); }
    [HttpPost("{id}/status"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> Status(string id, ExamStatusRequest request, CancellationToken ct) => Ok(await exams.SetStatusAsync(id, request, ct));
    [HttpGet("{id}/subjects")]
    public async Task<IActionResult> Subjects(string id, [FromQuery] string classId, CancellationToken ct) => Ok(await exams.GetSubjectsAsync(id, classId, ct));
    [HttpPost("{id}/subjects"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> AssignSubjects(string id, AssignExamSubjectsRequest request, CancellationToken ct) => Ok(await exams.AssignSubjectsAsync(id, request, ct));
    [HttpPut("{id}/subjects/{examSubjectId}"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> UpdateSubject(string id, string examSubjectId, ExamSubjectRequest request, CancellationToken ct) => Ok(await exams.UpdateSubjectAsync(id, examSubjectId, request, ct));
    [HttpDelete("{id}/subjects/{examSubjectId}"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> DeleteSubject(string id, string examSubjectId, CancellationToken ct) { await exams.DeleteSubjectAsync(id, examSubjectId, ct); return Ok(new { deleted = true }); }
    [HttpGet("{examSubjectId}/marks")]
    public async Task<IActionResult> Sheet(string examSubjectId, CancellationToken ct) { await scope.AssertExamSubjectAsync(examSubjectId, ct); return Ok(await exams.GetMarksSheetAsync(examSubjectId, ct)); }
    [HttpPost("{examSubjectId}/marks"), Authorize(Roles = "SUPER_ADMIN,ADMIN,TEACHER")]
    public async Task<IActionResult> Marks(string examSubjectId, EnterExamMarksRequest request, CancellationToken ct) { await scope.AssertExamSubjectAsync(examSubjectId, ct); return Ok(await exams.EnterMarksAsync(examSubjectId, request, ct)); }
    [HttpGet("{id}/report-cards")]
    public async Task<IActionResult> Cards(string id, [FromQuery] string classId, int page = 1, int pageSize = 20, CancellationToken ct = default) => Ok(await exams.GetReportCardsAsync(id, classId, new PageQuery(page, pageSize), ct));
    [HttpGet("{id}/report-cards/{studentId}")]
    public async Task<IActionResult> Card(string id, string studentId, CancellationToken ct) => Ok(await exams.GetReportCardAsync(id, studentId, ct));
    [HttpGet("grades")]
    public async Task<IActionResult> Grades(CancellationToken ct) => Ok(await exams.GetGradesAsync(ct));
    [HttpPost("grades"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> CreateGrade(GradeScaleRequest request, CancellationToken ct) => StatusCode(201, await exams.CreateGradeAsync(request, ct));
    [HttpPut("grades/{id}"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> UpdateGrade(string id, GradeScaleRequest request, CancellationToken ct) => Ok(await exams.UpdateGradeAsync(id, request, ct));
    [HttpDelete("grades/{id}"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> DeleteGrade(string id, CancellationToken ct) { await exams.DeleteGradeAsync(id, ct); return Ok(new { deleted = true }); }
}
