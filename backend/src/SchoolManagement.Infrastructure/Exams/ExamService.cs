using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Exams;
using SchoolManagement.Application.Interfaces.Identity;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Entities.Exams;
using SchoolManagement.Domain.Enums.Exams;
using SchoolManagement.Domain.Exceptions;
using Exam = SchoolManagement.Domain.Entities.Exams.Exam;
using ExamType = SchoolManagement.Domain.Entities.Exams.ExamType;

namespace SchoolManagement.Infrastructure.Exams;

public sealed class ExamService(IExamRepository repository, IExamUnitOfWork work, ICurrentUserService current, IExamSessionLookup sessions) : IExamService
{
    private string SchoolId => current.SchoolId;
    private async Task<ExamDto> MapExamAsync(Exam exam, CancellationToken ct) => ExamMapping.Exam(exam, (await sessions.ResolveAsync(SchoolId, [exam.StartDate], ct))[exam.StartDate]);
    private async Task<ExamType> TypeAsync(string id, CancellationToken ct) => await repository.GetTypeAsync(SchoolId, id, ct) ?? throw new NotFoundException("Exam type not found.");
    private async Task<Exam> ExamAsync(string id, CancellationToken ct) => await repository.GetExamAsync(SchoolId, id, ct) ?? throw new NotFoundException("Exam not found.");
    private async Task<ExamSubject> SubjectAsync(string id, CancellationToken ct) => await repository.GetExamSubjectAsync(SchoolId, id, ct) ?? throw new NotFoundException("Exam subject not found.");
    private async Task<GradeScale> GradeAsync(string id, CancellationToken ct) => await repository.GetGradeAsync(SchoolId, id, ct) ?? throw new NotFoundException("Grade scale row not found.");
    private async Task<Domain.Entities.Class> ClassAsync(string id, CancellationToken ct) => await repository.GetClassAsync(SchoolId, id, ct) ?? throw new NotFoundException("Class not found.");
    private static void Editable(Exam exam) { if (exam.Status == ExamStatus.PUBLISHED) throw new ConflictException("Published exams and marks are locked."); }
    private static void Published(Exam exam) { if (exam.Status != ExamStatus.PUBLISHED) throw new ConflictException("Report cards are available only after the exam is published."); }

    public async Task<PagedResult<ExamTypeDto>> GetTypesAsync(ExamTypeFilter filter, CancellationToken ct = default)
    {
        new PageQuery(filter.Page, filter.PageSize).Validate();
        var page = await repository.ListTypesAsync(SchoolId, filter, ct);
        return new(page.Items.Select(ExamMapping.Type).ToList(), page.Total, page.Page, page.PageSize);
    }
    public async Task<ExamTypeDto> CreateTypeAsync(ExamTypeRequest request, CancellationToken ct = default) => ExamMapping.Type(await work.ExecuteAsync(SchoolId, async token => { var entity = new ExamType { Name = request.Name.Trim(), IsActive = request.IsActive }; await repository.AddTypeAsync(SchoolId, entity, token); return entity; }, ct));
    public async Task<ExamTypeDto> UpdateTypeAsync(string id, ExamTypeRequest request, CancellationToken ct = default) => ExamMapping.Type(await work.ExecuteAsync(SchoolId, async token => { var entity = await TypeAsync(id, token); entity.Name = request.Name.Trim(); entity.IsActive = request.IsActive; return entity; }, ct));
    public async Task<ExamTypeDto> SetTypeActiveAsync(string id, bool isActive, CancellationToken ct = default) => ExamMapping.Type(await work.ExecuteAsync(SchoolId, async token => { var entity = await TypeAsync(id, token); entity.IsActive = isActive; return entity; }, ct));
    public async Task DeleteTypeAsync(string id, CancellationToken ct = default) => await work.ExecuteAsync(SchoolId, async token => { var entity = await TypeAsync(id, token); if (await repository.TypeUsedAsync(SchoolId, id, token)) throw new ConflictException("This exam type is referenced by an exam. Deactivate it instead."); repository.RemoveType(entity); return true; }, ct);
    public async Task<PagedResult<ExamDto>> GetExamsAsync(ExamFilter filter, CancellationToken ct = default)
    {
        new PageQuery(filter.Page, filter.PageSize).Validate();
        if (filter.TypeId is not null) await TypeAsync(filter.TypeId, ct);
        var page = await repository.ListExamsAsync(SchoolId, filter, ct);
        var names = await sessions.ResolveAsync(SchoolId, page.Items.Select(x => x.StartDate).ToArray(), ct);
        return new(page.Items.Select(x => ExamMapping.Exam(x, names[x.StartDate])).ToList(), page.Total, page.Page, page.PageSize);
    }
    public async Task<ExamDto> GetExamAsync(string id, CancellationToken ct = default) => await MapExamAsync(await ExamAsync(id, ct), ct);
    public async Task<ExamDto> CreateExamAsync(ExamRequest request, CancellationToken ct = default) => await MapExamAsync(await work.ExecuteAsync(SchoolId, async token =>
    {
        var type = await TypeAsync(request.TypeId, token);
        if (!type.IsActive) throw new ValidationException("Choose an active exam type.");
        var entity = new Exam { ExamTypeId = type.Id, ExamType = type, Title = request.Title.Trim(), StartDate = request.StartDate ?? throw new ValidationException("Start date is required."), EndDate = request.EndDate };
        await repository.AddExamAsync(SchoolId, entity, token);
        return entity;
    }, ct), ct);
    public async Task<ExamDto> UpdateExamAsync(string id, ExamRequest request, CancellationToken ct = default) => await MapExamAsync(await work.ExecuteAsync(SchoolId, async token =>
    {
        var exam = await ExamAsync(id, token);
        var type = await TypeAsync(request.TypeId, token);
        Editable(exam);
        if (type.Id != exam.ExamTypeId && !type.IsActive) throw new ValidationException("Choose an active exam type.");
        exam.ExamTypeId = type.Id; exam.ExamType = type; exam.Title = request.Title.Trim(); exam.StartDate = request.StartDate ?? throw new ValidationException("Start date is required."); exam.EndDate = request.EndDate;
        return exam;
    }, ct), ct);
    public async Task<ExamDto> SetStatusAsync(string id, ExamStatusRequest request, CancellationToken ct = default) => await MapExamAsync(await work.ExecuteAsync(SchoolId, async token =>
    {
        var exam = await ExamAsync(id, token);
        if (!Enum.IsDefined(request.Status) || (request.Status != exam.Status && (int)request.Status != (int)exam.Status + 1)) throw new ConflictException("Allowed transitions are DRAFT → ONGOING → PUBLISHED. Published exams cannot be reopened.");
        exam.Status = request.Status;
        return exam;
    }, ct), ct);
    public async Task DeleteExamAsync(string id, CancellationToken ct = default) => await work.ExecuteAsync(SchoolId, async token =>
    {
        var exam = await ExamAsync(id, token);
        if (exam.Status != ExamStatus.DRAFT || await repository.HasMarksAsync(SchoolId, id, token)) throw new ConflictException("Only a DRAFT exam without marks can be deleted.");
        repository.RemoveExam(exam); return true;
    }, ct);
    public async Task<ExamSubjectsDto> GetSubjectsAsync(string examId, string classId, CancellationToken ct = default)
    {
        var exam = await ExamAsync(examId, ct); var cls = await ClassAsync(classId, ct);
        return new(await MapExamAsync(exam, ct), new(cls.Id, cls.Name), (await repository.ListExamSubjectsAsync(SchoolId, examId, classId, ct)).Select(ExamMapping.Subject).ToList());
    }
    public async Task<AssignExamSubjectsResult> AssignSubjectsAsync(string examId, AssignExamSubjectsRequest request, CancellationToken ct = default)
    {
        var result = await work.ExecuteAsync(SchoolId, async token =>
        {
            var exam = await ExamAsync(examId, token); await ClassAsync(request.ClassId, token);
            var available = await repository.GetClassSubjectsAsync(SchoolId, request.ClassId, token);
            var ids = request.SubjectIds ?? available.Select(x => x.Id).ToList();
            if (ids.Count == 0 || ids.Distinct().Count() != ids.Count) throw new ValidationException("Choose a nonempty set of distinct class subjects.");
            foreach (var id in ids)
            {
                var subject = await repository.GetSubjectAsync(SchoolId, id, token) ?? throw new NotFoundException("Subject not found.");
                if (subject.ClassId != request.ClassId) throw new ValidationException("Every subject must belong to the selected class.");
            }
            Editable(exam);
            var existing = (await repository.ListExamSubjectsAsync(SchoolId, examId, request.ClassId, token)).Select(x => x.SubjectId).ToHashSet();
            var created = 0; var reused = 0;
            foreach (var id in ids)
            {
                if (existing.Contains(id)) { reused++; continue; }
                await repository.AddExamSubjectAsync(SchoolId, new ExamSubject { ExamId = examId, ClassId = request.ClassId, SubjectId = id }, token); created++;
            }
            return (Created: created, Reused: reused);
        }, ct);
        return new(result.Created, result.Reused, (await repository.ListExamSubjectsAsync(SchoolId, examId, request.ClassId, ct)).Select(ExamMapping.Subject).ToList());
    }
    private async Task<ExamSubject> NestedSubjectAsync(string examId, string id, CancellationToken ct)
    {
        await ExamAsync(examId, ct);
        var subject = await SubjectAsync(id, ct);
        if (subject.ExamId != examId) throw new NotFoundException("Exam subject not found in this exam.");
        return subject;
    }
    public async Task<ExamSubjectDto> UpdateSubjectAsync(string examId, string id, ExamSubjectRequest request, CancellationToken ct = default) => ExamMapping.Subject(await work.ExecuteAsync(SchoolId, async token =>
    {
        var subject = await NestedSubjectAsync(examId, id, token); Editable(subject.Exam);
        if (request.TotalMarks <= 0 || request.PassingMarks <= 0 || request.PassingMarks > request.TotalMarks) throw new ValidationException("Total and passing marks must be positive, and passing marks cannot exceed total marks.");
        if ((await repository.GetMarksAsync(SchoolId, examId, id, token)).Any(x => !x.IsAbsent && x.MarksObtained > request.TotalMarks)) throw new ConflictException("Total marks cannot be reduced below marks already entered.");
        subject.TotalMarks = request.TotalMarks; subject.PassingMarks = request.PassingMarks; subject.ExamDate = request.ExamDate; return subject;
    }, ct));
    public async Task DeleteSubjectAsync(string examId, string id, CancellationToken ct = default) => await work.ExecuteAsync(SchoolId, async token =>
    {
        var subject = await NestedSubjectAsync(examId, id, token);
        if (subject.Exam.Status != ExamStatus.DRAFT) throw new ConflictException("Exam subjects can only be deleted while the exam is DRAFT.");
        repository.RemoveExamSubject(subject); return true;
    }, ct);
    public async Task<ExamMarksSheetDto> GetMarksSheetAsync(string examSubjectId, CancellationToken ct = default)
    {
        var subject = await SubjectAsync(examSubjectId, ct);
        var students = await repository.GetParticipantsAsync(SchoolId, subject.ExamId, subject.ClassId, ct);
        var marks = (await repository.GetMarksAsync(SchoolId, subject.ExamId, examSubjectId, ct)).ToDictionary(x => x.StudentId);
        return new(subject.Id, await MapExamAsync(subject.Exam, ct), new(subject.ClassId, subject.Class.Name), new(subject.SubjectId, subject.Subject.Name), subject.TotalMarks, subject.PassingMarks, students.Select(student => { marks.TryGetValue(student.Id, out var mark); return new ExamSheetStudentDto(student.Id, student.Name, student.RollNo, student.SectionId, student.Section.Name, mark?.MarksObtained, mark?.IsAbsent ?? false, mark?.Remarks); }).ToList());
    }
    public Task<EnterExamMarksResult> EnterMarksAsync(string examSubjectId, EnterExamMarksRequest request, CancellationToken ct = default) => work.ExecuteAsync(SchoolId, async token =>
    {
        var subject = await SubjectAsync(examSubjectId, token);
        if (request.ExamSubjectId != examSubjectId) { await SubjectAsync(request.ExamSubjectId, token); throw new ValidationException("Body examSubjectId must match the route."); }
        if (request.Entries is null || request.Entries.Count == 0 || request.Entries.Any(x => x is null)) throw new ValidationException("At least one marks entry is required.");
        var ids = request.Entries.Select(x => x.StudentId).ToArray();
        if (ids.Distinct().Count() != ids.Length) throw new ValidationException("Each student can occur only once in a marks request.");
        var students = (await repository.GetStudentsAsync(SchoolId, ids, token)).ToDictionary(x => x.Id);
        if (students.Count != ids.Length) throw new NotFoundException("Student not found.");
        Editable(subject.Exam);
        if (!await repository.UserExistsAsync(SchoolId, current.UserId, token)) throw new NotFoundException("Entering user not found.");
        var existing = (await repository.GetMarksAsync(SchoolId, subject.ExamId, subject.Id, token)).ToDictionary(x => x.StudentId);
        if (await repository.HasOtherClassMarksAsync(SchoolId, subject.ExamId, subject.ClassId, ids, token)) throw new ValidationException("A student cannot participate in two classes within the same exam.");
        for (var index = 0; index < request.Entries.Count; index++)
        {
            var entry = request.Entries[index]; var student = students[entry.StudentId];
            if (!existing.ContainsKey(student.Id) && student.Section.ClassId != subject.ClassId) throw new ValidationException($"{student.Name} does not belong to this exam subject's class.");
            var issue = entry.Marks < 0 || entry.Marks > subject.TotalMarks ? $"{student.Name}: marks must be between 0 and {subject.TotalMarks}." : entry.IsAbsent && entry.Marks != 0 ? $"{student.Name}: an absent student must have exactly 0 marks." : entry.Marks > 999.99m || decimal.Round(entry.Marks, 2) != entry.Marks ? $"{student.Name}: marks must fit decimal(5,2)." : entry.Remarks?.Length > 200 ? $"{student.Name}: remarks cannot exceed 200 characters." : null;
            if (issue is not null) throw new ValidationException(issue, new Dictionary<string, string[]> { [$"entries[{index}].marks"] = [issue] });
        }
        var saved = 0; var updated = 0;
        foreach (var entry in request.Entries.OrderBy(x => x.StudentId, StringComparer.Ordinal))
        {
            if (!existing.TryGetValue(entry.StudentId, out var mark)) { mark = new ExamMark { ExamId = subject.ExamId, ExamSubjectId = subject.Id, StudentId = entry.StudentId }; await repository.AddMarkAsync(SchoolId, mark, token); saved++; } else updated++;
            mark.MarksObtained = entry.Marks; mark.IsAbsent = entry.IsAbsent; mark.Remarks = entry.Remarks; mark.EnteredByUserId = current.UserId;
        }
        return new EnterExamMarksResult(saved, updated);
    }, ct);

    private sealed record ComputedCard(ReportCardRowDto Row, IReadOnlyList<ReportSubjectDto> Subjects);
    private async Task<List<ComputedCard>> ComputeClassAsync(Exam exam, Domain.Entities.Class cls, string? sessionName, CancellationToken ct)
    {
        var subjects = await repository.ListExamSubjectsAsync(SchoolId, exam.Id, cls.Id, ct);
        if (subjects.Count == 0) return [];
        var students = await repository.GetParticipantsAsync(SchoolId, exam.Id, cls.Id, ct);
        var marks = (await repository.GetClassMarksAsync(SchoolId, exam.Id, cls.Id, ct)).ToLookup(x => x.StudentId);
        var grades = await repository.GetGradesAsync(SchoolId, ct);
        var cards = new List<ComputedCard>();
        foreach (var student in students)
        {
            var entries = marks[student.Id].ToDictionary(x => x.ExamSubjectId);
            var rows = subjects.Select(subject =>
            {
                entries.TryGetValue(subject.Id, out var mark);
                var absent = mark?.IsAbsent ?? false;
                decimal? percentage = mark is null || absent ? null : ExamMapping.Percentage(mark.MarksObtained, subject.TotalMarks);
                return new ReportSubjectDto(new(subject.SubjectId, subject.Subject.Name), subject.TotalMarks, subject.PassingMarks, mark?.MarksObtained, absent, percentage, percentage.HasValue ? ExamMapping.GradeName(percentage.Value, grades) : "—", mark is null || absent ? null : mark.MarksObtained >= subject.PassingMarks, mark?.Remarks);
            }).ToList();
            var obtained = rows.Where(x => !x.IsAbsent).Sum(x => x.MarksObtained ?? 0);
            var possible = rows.Where(x => !x.IsAbsent).Sum(x => (decimal)x.TotalMarks);
            var percentage = ExamMapping.Percentage(obtained, possible);
            var info = new ExamStudentDto(student.Id, student.AdmissionNo, student.Name, student.FatherName, student.Mobile, cls.Id, cls.Name, student.SectionId, student.Section.Name, student.RollNo);
            cards.Add(new(new(info, obtained, possible, percentage, possible == 0 ? "—" : ExamMapping.GradeName(percentage, grades), 0, rows.Count(x => x.IsAbsent), rows.Count(x => x.MarksObtained is null), sessionName), rows));
        }
        var ordered = cards.OrderByDescending(x => x.Row.Obtained).ThenBy(x => x.Row.Student.StudentId, StringComparer.Ordinal).ToList();
        var rank = 0; decimal? previous = null;
        for (var index = 0; index < ordered.Count; index++)
        {
            if (previous != ordered[index].Row.Obtained) rank = index + 1;
            previous = ordered[index].Row.Obtained;
            ordered[index] = ordered[index] with { Row = ordered[index].Row with { Position = rank } };
        }
        return ordered;
    }
    public async Task<PagedResult<ReportCardRowDto>> GetReportCardsAsync(string examId, string classId, PageQuery page, CancellationToken ct = default)
    {
        page.Validate(); var exam = await ExamAsync(examId, ct); var cls = await ClassAsync(classId, ct); Published(exam);
        var mappedExam = await MapExamAsync(exam, ct);
        var cards = await ComputeClassAsync(exam, cls, mappedExam.SessionName, ct);
        return new(cards.Skip((page.Page - 1) * page.PageSize).Take(page.PageSize).Select(x => x.Row).ToList(), cards.Count, page.Page, page.PageSize);
    }
    public async Task<ReportCardDto> GetReportCardAsync(string examId, string studentId, CancellationToken ct = default)
    {
        var exam = await ExamAsync(examId, ct);
        var student = await repository.GetStudentAsync(SchoolId, studentId, ct) ?? throw new NotFoundException("Student not found.");
        Published(exam);
        var classes = await repository.GetStudentClassesAsync(SchoolId, examId, studentId, ct);
        if (classes.Count > 1) throw new ConflictException("This student's exam contains inconsistent class assignments.");
        var cls = await ClassAsync(classes.FirstOrDefault() ?? student.Section.ClassId, ct);
        var mappedExam = await MapExamAsync(exam, ct);
        var cards = await ComputeClassAsync(exam, cls, mappedExam.SessionName, ct);
        var card = cards.SingleOrDefault(x => x.Row.Student.StudentId == studentId) ?? throw new NotFoundException("No report card exists for this student's class in this exam.");
        return new(card.Row.Student, mappedExam, card.Subjects, new(card.Row.Obtained, card.Row.Possible, card.Row.Percentage, card.Row.Grade, card.Row.Position, cards.Count), card.Row.AbsentCount, card.Row.UnenteredCount, mappedExam.SessionName);
    }
    public async Task<IReadOnlyList<GradeScaleDto>> GetGradesAsync(CancellationToken ct = default) => (await repository.GetGradesAsync(SchoolId, ct)).Select(ExamMapping.Grade).ToList();
    private async Task ValidateGradeAsync(GradeScaleRequest request, string? id, CancellationToken ct)
    {
        if (request.MinPercent < 0 || request.MaxPercent > 100 || request.MinPercent > request.MaxPercent || decimal.Round(request.MinPercent, 2) != request.MinPercent || decimal.Round(request.MaxPercent, 2) != request.MaxPercent) throw new ValidationException("Grade ranges must be within 0–100 with at most two decimals and minPercent ≤ maxPercent.");
        if ((await repository.GetGradesAsync(SchoolId, ct)).Any(x => x.Id != id && request.MinPercent <= x.MaxPercent && request.MaxPercent >= x.MinPercent)) throw new ConflictException("This grade range overlaps an existing grade range. Endpoints are inclusive.");
    }
    public async Task<GradeScaleDto> CreateGradeAsync(GradeScaleRequest request, CancellationToken ct = default) => ExamMapping.Grade(await work.ExecuteAsync(SchoolId, async token => { await ValidateGradeAsync(request, null, token); var grade = new GradeScale { GradeName = request.GradeName.Trim(), MinPercent = request.MinPercent, MaxPercent = request.MaxPercent, SortOrder = request.SortOrder, Remarks = request.Remarks }; await repository.AddGradeAsync(SchoolId, grade, token); return grade; }, ct));
    public async Task<GradeScaleDto> UpdateGradeAsync(string id, GradeScaleRequest request, CancellationToken ct = default) => ExamMapping.Grade(await work.ExecuteAsync(SchoolId, async token => { var grade = await GradeAsync(id, token); await ValidateGradeAsync(request, id, token); grade.GradeName = request.GradeName.Trim(); grade.MinPercent = request.MinPercent; grade.MaxPercent = request.MaxPercent; grade.SortOrder = request.SortOrder; grade.Remarks = request.Remarks; return grade; }, ct));
    public async Task DeleteGradeAsync(string id, CancellationToken ct = default) => await work.ExecuteAsync(SchoolId, async token => { repository.RemoveGrade(await GradeAsync(id, token)); return true; }, ct);
}
