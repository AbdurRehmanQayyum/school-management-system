using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Fees;
using SchoolManagement.Domain.Entities.Fees;
using SchoolManagement.Domain.Enums.Fees;

namespace SchoolManagement.Application.Interfaces.Repositories;

public interface IBillRepository
{
    Task<PagedResult<FeeBill>> ListAsync(string schoolId, BillFilter filters, CancellationToken ct);
    Task<FeeBill?> GetAsync(string schoolId, string id, CancellationToken ct);
    Task<bool> ExistsAsync(string schoolId, string studentId, FeeFrequency frequency, int year, int month, CancellationToken ct);
    Task AddAsync(string schoolId, FeeBill bill, CancellationToken ct);
    Task<List<FeeBill>> GetOutstandingAsync(string schoolId, string studentId, CancellationToken ct);
    Task<PagedResult<DefaulterDto>> DefaultersAsync(string schoolId, DefaulterFilter filters, CancellationToken ct);
}
