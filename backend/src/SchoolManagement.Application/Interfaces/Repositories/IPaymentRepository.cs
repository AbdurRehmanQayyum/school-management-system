using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Fees;
using SchoolManagement.Domain.Entities.Fees;

namespace SchoolManagement.Application.Interfaces.Repositories;

public interface IPaymentRepository
{
    Task<PagedResult<Payment>> ListAsync(string schoolId, PaymentFilter filters, CancellationToken ct);
    Task<Payment?> GetAsync(string schoolId, string id, CancellationToken ct);
    Task AddAsync(string schoolId, Payment payment, CancellationToken ct);
}
