using FluentValidation;
using SchoolManagement.Application.DTOs.Attendance;

namespace SchoolManagement.Api.Validation.Attendance;

public sealed class AttendanceEntryValidator : AbstractValidator<AttendanceEntry>
{
    public AttendanceEntryValidator()
    {
        RuleFor(x => x.StudentId).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Status).IsInEnum();
        RuleFor(x => x.Note).MaximumLength(200);
    }
}

public sealed class MarkAttendanceCommandValidator : AbstractValidator<MarkAttendanceCommand>
{
    public MarkAttendanceCommandValidator()
    {
        RuleFor(x => x.ClassId).NotEmpty().MaximumLength(100);
        RuleFor(x => x.SectionId).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Date).NotNull().Must(date => !date.HasValue || date.Value <= DateOnly.FromDateTime(DateTime.UtcNow)).WithMessage("Attendance cannot be marked for a future date.");
        RuleFor(x => x.Entries).NotEmpty().Must(entries => entries is null || entries.Where(x => x is not null).Select(x => x.StudentId).Distinct().Count() == entries.Count).WithMessage("Provide at least one entry and include each student only once.");
        RuleForEach(x => x.Entries).NotNull().SetValidator(new AttendanceEntryValidator());
    }
}

public sealed class AttendanceDayQueryValidator : AbstractValidator<AttendanceDayQuery>
{
    public AttendanceDayQueryValidator()
    {
        RuleFor(x => x.ClassId).NotEmpty().MaximumLength(100);
        RuleFor(x => x.SectionId).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Date).NotNull();
    }
}

public sealed class AttendanceGridQueryValidator : AbstractValidator<AttendanceGridQuery>
{
    public AttendanceGridQueryValidator()
    {
        RuleFor(x => x.ClassId).NotEmpty().MaximumLength(100);
        RuleFor(x => x.SectionId).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Year).InclusiveBetween(1, 9999);
        RuleFor(x => x.Month).InclusiveBetween(1, 12);
    }
}

public sealed class AbsenteesQueryValidator : AbstractValidator<AbsenteesQuery>
{
    public AbsenteesQueryValidator()
    {
        RuleFor(x => x.Date).NotNull();
        RuleFor(x => x.ClassId).NotEmpty().MaximumLength(100).When(x => x.ClassId is not null);
        RuleFor(x => x.Page).GreaterThan(0);
        RuleFor(x => x.PageSize).InclusiveBetween(1, 100);
    }
}

public sealed class StudentAttendanceSummaryQueryValidator : AbstractValidator<StudentAttendanceSummaryQuery>
{
    public StudentAttendanceSummaryQueryValidator()
    {
        RuleFor(x => x.Year).InclusiveBetween(1, 9999);
        RuleFor(x => x.Month).InclusiveBetween(1, 12).When(x => x.Month.HasValue);
    }
}

public sealed class LowAttendanceQueryValidator : AbstractValidator<LowAttendanceQuery>
{
    public LowAttendanceQueryValidator()
    {
        RuleFor(x => x.From).NotNull();
        RuleFor(x => x.To).NotNull().Must((query, to) => !query.From.HasValue || !to.HasValue || query.From <= to).WithMessage("To must be on or after from.");
        RuleFor(x => x.ClassId).NotEmpty().MaximumLength(100).When(x => x.ClassId is not null);
        RuleFor(x => x.Threshold).InclusiveBetween(0, 100);
        RuleFor(x => x.Page).GreaterThan(0);
        RuleFor(x => x.PageSize).InclusiveBetween(1, 100);
    }
}
