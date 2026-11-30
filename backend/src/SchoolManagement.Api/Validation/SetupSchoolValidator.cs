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

public sealed class SetupSchoolValidator : AbstractValidator<SetupSchool>
{
    public SetupSchoolValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Code).NotEmpty().MaximumLength(32).Matches("^[A-Za-z0-9_-]+$");
        RuleFor(x => x.Phone).MaximumLength(40);
        RuleFor(x => x.Address).MaximumLength(1000);
        RuleFor(x => x.OwnerName).MaximumLength(200);
    }
}
