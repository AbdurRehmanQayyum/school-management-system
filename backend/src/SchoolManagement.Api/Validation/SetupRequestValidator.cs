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

public sealed class SetupRequestValidator : AbstractValidator<SetupRequest>
{
    public SetupRequestValidator()
    {
        RuleFor(x => x.School).NotNull().SetValidator(new SetupSchoolValidator());
        RuleFor(x => x.CampusName).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Principal).NotNull().SetValidator(new SetupPrincipalValidator());
        RuleFor(x => x.Session).NotNull().SetValidator(new SetupSessionValidator());
    }
}
