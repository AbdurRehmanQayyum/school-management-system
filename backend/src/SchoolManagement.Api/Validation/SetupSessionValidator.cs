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

public sealed class SetupSessionValidator : AbstractValidator<SetupSession>
{
    public SetupSessionValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(80);
        RuleFor(x => x.StartDate).NotEmpty();
        RuleFor(x => x.EndDate).GreaterThan(x => x.StartDate);
    }
}
