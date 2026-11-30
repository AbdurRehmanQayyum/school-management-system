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

public sealed class CreateStudentRequestValidator : AbstractValidator<CreateStudentRequest>
{
    public CreateStudentRequestValidator()
    {
        RuleFor(x => x.CampusId).NotEmpty().MaximumLength(100);
        RuleFor(x => x.SectionId).NotEmpty().MaximumLength(100);
        RuleFor(x => x.AdmissionNo).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.FatherName).NotEmpty().MaximumLength(200);
        RuleFor(x => x.RollNo).GreaterThan(0).When(x => x.RollNo.HasValue);
        RuleFor(x => x.DateOfBirth).LessThanOrEqualTo(DateOnly.FromDateTime(DateTime.UtcNow)).When(x => x.DateOfBirth.HasValue);
        RuleFor(x => x.MonthlyDiscount).GreaterThanOrEqualTo(0);
        RuleFor(x => x.AdmissionDate).Must(date => !date.HasValue || date.Value.Kind == DateTimeKind.Utc).WithMessage("AdmissionDate must be a UTC timestamp ending in Z.");
        RuleFor(x => x.Gender).MaximumLength(30);
        RuleFor(x => x.CnicBForm).MaximumLength(30);
        RuleFor(x => x.Mobile).MaximumLength(40);
        RuleFor(x => x.Address).MaximumLength(1000);
        RuleFor(x => x.PhotoUrl).MaximumLength(2000);
    }
}
