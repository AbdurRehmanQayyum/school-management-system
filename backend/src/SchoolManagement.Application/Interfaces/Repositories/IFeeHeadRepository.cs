using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Fees;
using SchoolManagement.Domain.Entities.Fees;
using SchoolManagement.Domain.Enums.Fees;

namespace SchoolManagement.Application.Interfaces.Repositories;

public interface IFeeHeadRepository
{
    Task<PagedResult<FeeHead>> ListAsync(string schoolId, bool? isActive, PageQuery page, CancellationToken ct);
    Task<FeeHead?> GetAsync(string schoolId, string id, CancellationToken ct);
    Task AddAsync(string schoolId, FeeHead head, CancellationToken ct);
    Task DeleteAsync(string schoolId, FeeHead head, CancellationToken ct);
    Task<bool> HasReferencesAsync(string schoolId, string id, CancellationToken ct);
    Task<bool> HasIncompatiblePlansAsync(string schoolId, string headId, string classId, CancellationToken ct);
    Task<FeeStudentDto?> GetStudentAsync(string schoolId, string studentId, CancellationToken ct);
    Task<bool> ClassExistsAsync(string schoolId, string classId, CancellationToken ct);
    Task<List<StudentFeePlan>> GetPlansAsync(string schoolId, string studentId, CancellationToken ct);
    Task ReplacePlansAsync(string schoolId, string studentId, IReadOnlyList<StudentFeePlan> plans, CancellationToken ct);
    Task<List<StudentFeePlan>> GetGenerationPlansAsync(string schoolId, FeeFrequency frequency, string? classId, string? studentId, CancellationToken ct);
}
