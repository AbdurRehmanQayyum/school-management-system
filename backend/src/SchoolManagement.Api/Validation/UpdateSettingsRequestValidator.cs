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

public sealed class UpdateSettingsRequestValidator : AbstractValidator<UpdateSettingsRequest>
{
    public UpdateSettingsRequestValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200).When(x => x.Name is not null);
        RuleFor(x => x.FeeDueDay).InclusiveBetween(1, 31).When(x => x.FeeDueDay.HasValue);
        RuleFor(x => x.LateFine).GreaterThanOrEqualTo(0).When(x => x.LateFine.HasValue);
        RuleFor(x => x.PassingPercentage).InclusiveBetween(0, 100).When(x => x.PassingPercentage.HasValue);
        RuleFor(x => x.OwnerName).MaximumLength(200);
        RuleFor(x => x.Phone).MaximumLength(200);
        RuleFor(x => x.Address).MaximumLength(1000);
        RuleFor(x => x.LogoUrl).MaximumLength(2000);
        RuleFor(x => x.BankName).MaximumLength(200);
        RuleFor(x => x.AccountTitle).MaximumLength(200);
        RuleFor(x => x.AccountNumber).MaximumLength(200);
    }
}
