namespace SchoolManagement.Application.DTOs;

public sealed record PagedResult<T>(IReadOnlyList<T> Items, int Total, int Page, int PageSize);

public sealed record PageQuery(int Page = 1, int PageSize = 20)
{
    public void Validate()
    {
        if (Page < 1 || PageSize is < 1 or > 100 || (long)(Page - 1) * PageSize > int.MaxValue)
            throw new Domain.Exceptions.ValidationException("Page must be positive and pageSize must be between 1 and 100.");
    }
}
