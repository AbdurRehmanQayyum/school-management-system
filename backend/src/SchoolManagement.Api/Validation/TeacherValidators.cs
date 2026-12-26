using FluentValidation;
using SchoolManagement.Application.DTOs.Teachers;

namespace SchoolManagement.Api.Validation;

public sealed class TeacherRequestValidator : AbstractValidator<TeacherRequest>
{
    public TeacherRequestValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.FatherName).MaximumLength(200);
        RuleFor(x => x.Phone).MaximumLength(20);
        RuleFor(x => x.Email).MaximumLength(200).EmailAddress().When(x => !string.IsNullOrWhiteSpace(x.Email));
        RuleFor(x => x.Designation).MaximumLength(100);
        RuleFor(x => x.Qualification).MaximumLength(200);
        RuleFor(x => x.Salary).Must(value => value is null || value >= 0 && value < 10000000000000000m && decimal.Round(value.Value, 2) == value).WithMessage("Salary must be nonnegative, with at most 16 integer digits and two decimals.");
    }
}
public sealed class TeacherAssignmentInputValidator : AbstractValidator<TeacherAssignmentInput>
{
    public TeacherAssignmentInputValidator()
    {
        RuleFor(x => x.ClassId).NotEmpty(); RuleFor(x => x.SectionId).NotEmpty(); RuleFor(x => x.SubjectId).NotEmpty();
        RuleFor(x => x.SessionId).NotEmpty().When(x => x.SessionId is not null);
    }
}
public sealed class ReplaceTeacherAssignmentsValidator : AbstractValidator<ReplaceTeacherAssignmentsRequest>
{
    public ReplaceTeacherAssignmentsValidator()
    {
        RuleFor(x => x.Items).NotNull().Must(items => items is null || items.Count <= 1000).WithMessage("At most 1000 assignment rows are allowed.");
        RuleForEach(x => x.Items).NotNull().SetValidator(new TeacherAssignmentInputValidator());
    }
}
public sealed class TeacherAccountRequestValidator : AbstractValidator<TeacherAccountRequest>
{
    public TeacherAccountRequestValidator()
    {
        RuleFor(x => x.Username).NotEmpty().MaximumLength(256);
        RuleFor(x => x.InitialPassword).NotEmpty().MaximumLength(256).When(x => x.InitialPassword is not null);
    }
}
