using FluentValidation;
using SchoolManagement.Application.DTOs.Fees;
using SchoolManagement.Domain.Entities.Fees;
using SchoolManagement.Domain.Enums.Fees;

namespace SchoolManagement.Api.Validation.Fees;

public sealed class FeeHeadRequestValidator : AbstractValidator<FeeHeadRequest>
{
    public FeeHeadRequestValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50).Matches("^[A-Za-z0-9_-]+$");
        RuleFor(x => x.ClassId).NotEmpty().MaximumLength(100).When(x => x.ClassId is not null);
        RuleFor(x => x.Amount).Must(FeeMoney.IsValid).WithMessage("Amount must be nonnegative with at most 16 integer digits and 2 decimal places.");
        RuleFor(x => x.Frequency).IsInEnum();
    }
}
public sealed class FeePlanItemRequestValidator : AbstractValidator<FeePlanItemRequest>
{
    public FeePlanItemRequestValidator()
    {
        RuleFor(x => x.FeeHeadId).NotEmpty().MaximumLength(100);
        RuleFor(x => x.DiscountType).IsInEnum();
        RuleFor(x => x.DiscountValue).Must(FeeMoney.IsValid).WithMessage("Discount must be nonnegative with at most 2 decimal places.");
        RuleFor(x => x.DiscountValue).Equal(0).When(x => x.DiscountType == DiscountType.NONE);
        RuleFor(x => x.DiscountReason).MaximumLength(1000);
    }
}
public sealed class ReplaceFeePlanRequestValidator : AbstractValidator<ReplaceFeePlanRequest>
{
    public ReplaceFeePlanRequestValidator()
    {
        RuleFor(x => x.Items).NotNull().Must(items => items is null || items.Count <= 200).WithMessage("Assign at most 200 fee heads.");
        RuleForEach(x => x.Items).NotNull().SetValidator(new FeePlanItemRequestValidator());
    }
}
public sealed class GenerateBillsRequestValidator : AbstractValidator<GenerateBillsRequest>
{
    public GenerateBillsRequestValidator()
    {
        RuleFor(x => x.Mode).IsInEnum();
        RuleFor(x => x.Year).NotNull().When(x => x.Mode == FeeFrequency.MONTHLY);
        RuleFor(x => x.Month).NotNull().When(x => x.Mode == FeeFrequency.MONTHLY);
        RuleFor(x => x.Year).InclusiveBetween(1, 9999).When(x => x.Year.HasValue);
        RuleFor(x => x.Month).InclusiveBetween(1, 12).When(x => x.Month.HasValue);
        RuleFor(x => x.StudentId).NotEmpty().When(x => x.Mode == FeeFrequency.ONE_TIME);
        RuleFor(x => x.StudentId).Null().When(x => x.Mode == FeeFrequency.MONTHLY);
        RuleFor(x => x.ClassId).Null().When(x => x.Mode == FeeFrequency.ONE_TIME);
    }
}
public sealed class AllocationRequestValidator : AbstractValidator<AllocationRequest>
{
    public AllocationRequestValidator()
    {
        RuleFor(x => x.BillId).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Amount).GreaterThan(0).Must(FeeMoney.IsValid).WithMessage("Allocations must be positive amounts with at most 2 decimal places.");
    }
}
public sealed class RecordPaymentRequestValidator : AbstractValidator<RecordPaymentRequest>
{
    public RecordPaymentRequestValidator()
    {
        RuleFor(x => x.StudentId).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Amount).GreaterThan(0).Must(FeeMoney.IsValid).WithMessage("Payment must be positive with at most 2 decimal places.");
        RuleFor(x => x.Method).IsInEnum();
        RuleFor(x => x.Note).MaximumLength(2000);
        RuleFor(x => x.Allocations).Must(items => items is null || items.Count <= 1000).WithMessage("Use at most 1000 explicit allocations.");
        RuleForEach(x => x.Allocations).NotNull().SetValidator(new AllocationRequestValidator());
    }
}

public sealed class BillFilterValidator : AbstractValidator<BillFilter>
{
    public BillFilterValidator()
    {
        RuleFor(x => x.Status).IsInEnum().When(x => x.Status.HasValue);
    }
}
