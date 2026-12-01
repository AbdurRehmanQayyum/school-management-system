using FluentValidation;
using SchoolManagement.Application.DTOs.Exams;

namespace SchoolManagement.Api.Validation.Exams;

public sealed class ExamTypeRequestValidator : AbstractValidator<ExamTypeRequest>
{
    public ExamTypeRequestValidator() => RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
}
public sealed class ExamRequestValidator : AbstractValidator<ExamRequest>
{
    public ExamRequestValidator()
    {
        RuleFor(x => x.TypeId).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Title).NotEmpty().MaximumLength(200);
        RuleFor(x => x.StartDate).NotNull();
        RuleFor(x => x.EndDate).Must((request, end) => !end.HasValue || !request.StartDate.HasValue || end.Value >= request.StartDate.Value).WithMessage("End date must be on or after start date.");
    }
}
public sealed class ExamStatusRequestValidator : AbstractValidator<ExamStatusRequest>
{
    public ExamStatusRequestValidator() => RuleFor(x => x.Status).IsInEnum();
}
public sealed class ExamFilterValidator : AbstractValidator<ExamFilter>
{
    public ExamFilterValidator()
    {
        RuleFor(x => x.Status).IsInEnum().When(x => x.Status.HasValue);
        RuleFor(x => x.TypeId).NotEmpty().MaximumLength(100).When(x => x.TypeId is not null);
    }
}
public sealed class AssignExamSubjectsRequestValidator : AbstractValidator<AssignExamSubjectsRequest>
{
    public AssignExamSubjectsRequestValidator()
    {
        RuleFor(x => x.ClassId).NotEmpty().MaximumLength(100);
        RuleFor(x => x.SubjectIds).Must(ids => ids is null || ids.Count > 0 && ids.Distinct().Count() == ids.Count).WithMessage("Choose a nonempty set of distinct subjects, or omit subjectIds for all class subjects.");
        RuleForEach(x => x.SubjectIds).NotEmpty().MaximumLength(100);
    }
}
public sealed class ExamSubjectRequestValidator : AbstractValidator<ExamSubjectRequest>
{
    public ExamSubjectRequestValidator()
    {
        RuleFor(x => x.TotalMarks).GreaterThan(0);
        RuleFor(x => x.PassingMarks).GreaterThan(0).LessThanOrEqualTo(x => x.TotalMarks);
    }
}
public sealed class ExamMarkEntryValidator : AbstractValidator<ExamMarkEntry>
{
    public ExamMarkEntryValidator()
    {
        RuleFor(x => x.StudentId).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Marks).Must(value => value is >= -999.99m and <= 999.99m && decimal.Round(value, 2) == value).WithMessage(entry => $"Marks for student {entry.StudentId} must fit decimal(5,2). Negative marks are rejected by the entry validation.");
        RuleFor(x => x.Remarks).MaximumLength(200);
    }
}
public sealed class EnterExamMarksRequestValidator : AbstractValidator<EnterExamMarksRequest>
{
    public EnterExamMarksRequestValidator()
    {
        RuleFor(x => x.ExamSubjectId).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Entries).NotEmpty().Must(entries => entries is null || entries.Where(x => x is not null).Select(x => x.StudentId).Distinct().Count() == entries.Count).WithMessage("Include each student only once.");
        RuleForEach(x => x.Entries).NotNull().SetValidator(new ExamMarkEntryValidator());
    }
}
public sealed class GradeScaleRequestValidator : AbstractValidator<GradeScaleRequest>
{
    public GradeScaleRequestValidator()
    {
        RuleFor(x => x.GradeName).NotEmpty().MaximumLength(50);
        RuleFor(x => x.MinPercent).InclusiveBetween(0, 100).Must(value => decimal.Round(value, 2) == value).WithMessage("Use a percentage from 0 to 100 with at most two decimals.");
        RuleFor(x => x.MaxPercent).InclusiveBetween(0, 100).GreaterThanOrEqualTo(x => x.MinPercent).Must(value => decimal.Round(value, 2) == value).WithMessage("Use a percentage from minPercent to 100 with at most two decimals.");
        RuleFor(x => x.Remarks).MaximumLength(1000);
    }
}
