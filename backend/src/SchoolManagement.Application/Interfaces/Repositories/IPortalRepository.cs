using SchoolManagement.Application.DTOs;
using SchoolManagement.Domain.Entities;

namespace SchoolManagement.Application.Interfaces.Repositories;

public interface IPortalRepository
{
    Task<Student?> ResolveChildAsync(string schoolId, string userId, CancellationToken ct);
    Task<decimal> OutstandingFeesAsync(string schoolId, string studentId, CancellationToken ct);
    Task<bool> OwnsBillAsync(string schoolId, string studentId, string billId, CancellationToken ct);
    Task<PagedResult<string>> PublishedExamIdsAsync(string schoolId, string classId, PageQuery page, CancellationToken ct);
    Task<bool> PublishedExamAsync(string schoolId, string classId, string examId, CancellationToken ct);
}
