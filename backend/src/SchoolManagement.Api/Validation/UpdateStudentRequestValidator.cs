using FluentValidation;
using SchoolManagement.Application.DTOs.Auth;
using SchoolManagement.Application.DTOs.Setup;
using SchoolManagement.Application.DTOs.Campuses;
using SchoolManagement.Application.DTOs.Classes;
using SchoolManagement.Application.DTOs.Sections;
using SchoolManagement.Application.DTOs.Subjects;
using SchoolManagement.Application.DTOs.Students;
using SchoolManagement.Application.DTOs.Settings;

namespace SchoolManagement.Api.Validation;

public sealed class UpdateStudentRequestValidator : AbstractValidator<UpdateStudentRequest>
{
    public UpdateStudentRequestValidator()
    {
        RuleFor(x => x.SectionId).NotEmpty().MaximumLength(100).When(x => x.SectionId is not null);
        RuleFor(x => x.AdmissionNo).NotEmpty().MaximumLength(100).When(x => x.AdmissionNo is not null);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200).When(x => x.Name is not null);
        RuleFor(x => x.FatherName).NotEmpty().MaximumLength(200).When(x => x.FatherName is not null);
        RuleFor(x => x.RollNo).GreaterThan(0).When(x => x.RollNo.HasValue);
        RuleFor(x => x.DateOfBirth).LessThanOrEqualTo(DateOnly.FromDateTime(DateTime.UtcNow)).When(x => x.DateOfBirth.HasValue);
        RuleFor(x => x.MonthlyDiscount).GreaterThanOrEqualTo(0).When(x => x.MonthlyDiscount.HasValue);
        RuleFor(x => x.AdmissionDate).Must(date => !date.HasValue || date.Value.Kind == DateTimeKind.Utc).WithMessage("AdmissionDate must be a UTC timestamp ending in Z.");
        RuleFor(x => x.Gender).MaximumLength(30);
        RuleFor(x => x.CnicBForm).MaximumLength(30);
        RuleFor(x => x.Mobile).MaximumLength(40);
        RuleFor(x => x.Address).MaximumLength(1000);
        RuleFor(x => x.PhotoUrl).MaximumLength(2000);
        RuleFor(x => x.Status).IsInEnum().When(x => x.Status.HasValue);
    }
}
