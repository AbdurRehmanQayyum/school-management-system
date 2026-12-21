using FluentValidation;
using SchoolManagement.Application.DTOs.Homework;
using SchoolManagement.Application.DTOs.Portal;

namespace SchoolManagement.Api.Validation;

public sealed class HomeworkRequestValidator : AbstractValidator<HomeworkRequest>
{
    public HomeworkRequestValidator()
    {
        RuleFor(x => x.ClassId).NotEmpty(); RuleFor(x => x.SectionId).NotEmpty(); RuleFor(x => x.SubjectId).NotEmpty();
        RuleFor(x => x.Title).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Description).NotEmpty().MaximumLength(2000);
        RuleFor(x => x.AssignedDate).NotNull();
        RuleFor(x => x.DueDate).NotNull().Must((request, date) => !date.HasValue || !request.AssignedDate.HasValue || date >= request.AssignedDate).WithMessage("Due date must be on or after assigned date.");
    }
}
public sealed class AnnouncementRequestValidator : AbstractValidator<AnnouncementRequest>
{
    public AnnouncementRequestValidator()
    {
        RuleFor(x => x.Title).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Body).NotEmpty().MaximumLength(4000);
        RuleFor(x => x.ClassId).NotEmpty().When(x => x.ClassId is not null);
    }
}
public sealed class ParentRequestValidator : AbstractValidator<ParentRequest>
{
    public ParentRequestValidator()
    {
        RuleFor(x => x.StudentId).NotEmpty();
        RuleFor(x => x.Username).NotEmpty().MaximumLength(256);
        RuleFor(x => x.DisplayName).NotEmpty().MaximumLength(200);
        RuleFor(x => x.InitialPassword).NotEmpty().MaximumLength(256).When(x => x.InitialPassword is not null);
    }
}
