using FluentValidation;
using SchoolManagement.Application.DTOs.Finance;
using SchoolManagement.Domain.Entities.Finance;

namespace SchoolManagement.Api.Validation.Finance;

public sealed class ExpenseCategoryRequestValidator : AbstractValidator<ExpenseCategoryRequest>
{
    public ExpenseCategoryRequestValidator() => RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
}
public sealed class ExpenseRequestValidator : AbstractValidator<ExpenseRequest>
{
    public ExpenseRequestValidator()
    {
        RuleFor(x => x.CategoryId).NotEmpty().MaximumLength(100);
        RuleFor(x => x.ExpenseDate).NotNull().Must(date => !date.HasValue || date <= DateOnly.FromDateTime(DateTime.UtcNow)).WithMessage("Expense date is required and cannot be in the future (UTC).");
        RuleFor(x => x.Amount).Must(FinanceMoney.IsPositiveAmount).WithMessage("Amount must be positive with at most 16 integer digits and two decimal places.");
        RuleFor(x => x.Description).MaximumLength(500);
        RuleFor(x => x.PaidTo).MaximumLength(200);
    }
}
public sealed class IncomeRecordRequestValidator : AbstractValidator<IncomeRecordRequest>
{
    public IncomeRecordRequestValidator()
    {
        RuleFor(x => x.Source).NotEmpty().MaximumLength(100);
        RuleFor(x => x.IncomeDate).NotNull().Must(date => !date.HasValue || date <= DateOnly.FromDateTime(DateTime.UtcNow)).WithMessage("Income date is required and cannot be in the future (UTC).");
        RuleFor(x => x.Amount).Must(FinanceMoney.IsPositiveAmount).WithMessage("Amount must be positive with at most 16 integer digits and two decimal places.");
        RuleFor(x => x.Description).MaximumLength(500);
    }
}
public sealed class ExpenseFilterValidator : AbstractValidator<ExpenseFilter>
{
    public ExpenseFilterValidator()
    {
        RuleFor(x => x.CategoryId).NotEmpty().MaximumLength(100).When(x => x.CategoryId is not null);
        RuleFor(x => x.To).Must((filter, to) => !filter.From.HasValue || !to.HasValue || filter.From <= to).WithMessage("From date must be on or before to date.");
    }
}
public sealed class IncomeRecordFilterValidator : AbstractValidator<IncomeRecordFilter>
{
    public IncomeRecordFilterValidator() => RuleFor(x => x.To).Must((filter, to) => !filter.From.HasValue || !to.HasValue || filter.From <= to).WithMessage("From date must be on or before to date.");
}
