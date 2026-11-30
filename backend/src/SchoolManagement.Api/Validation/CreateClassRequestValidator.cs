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

public sealed class CreateClassRequestValidator : AbstractValidator<CreateClassRequest>
{
    public CreateClassRequestValidator()
    {
        RuleFor(x => x.CampusId).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Level).InclusiveBetween(0, 14);
    }
}
