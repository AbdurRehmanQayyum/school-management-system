using Microsoft.EntityFrameworkCore;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Fees;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Domain.Entities.Fees;

namespace SchoolManagement.Infrastructure.Persistence.Repositories.Fees;

public sealed class PaymentRepository(AppDbContext db) : IPaymentRepository
{
    private IQueryable<Payment> Scoped(string schoolId) => db.FeePayments.Where(x => x.SchoolId == schoolId);
    private static IQueryable<Payment> WithDetails(IQueryable<Payment> query) => query.Include(x => x.Student).ThenInclude(x => x.Section).ThenInclude(x => x.Class).Include(x => x.Allocations).ThenInclude(x => x.Bill).AsSplitQuery();
    public async Task<PagedResult<Payment>> ListAsync(string schoolId, PaymentFilter filters, CancellationToken ct)
    {
        var query = Scoped(schoolId).AsNoTracking();
        if (filters.StudentId is not null) query = query.Where(x => x.StudentId == filters.StudentId);
        if (filters.Year.HasValue) query = query.Where(x => x.PaidAt.Year == filters.Year);
        if (filters.Month.HasValue) query = query.Where(x => x.PaidAt.Month == filters.Month);
        return new(await WithDetails(query).OrderByDescending(x => x.PaidAt).ThenBy(x => x.Id).Skip((filters.Page - 1) * filters.PageSize).Take(filters.PageSize).ToListAsync(ct), await query.CountAsync(ct), filters.Page, filters.PageSize);
    }
    public async Task<Payment?> GetAsync(string schoolId, string id, CancellationToken ct) => await WithDetails(Scoped(schoolId)).SingleOrDefaultAsync(x => x.Id == id, ct);
    public async Task AddAsync(string schoolId, Payment payment, CancellationToken ct)
    {
        if (payment.ReceivedByUserId is not null && !await db.Users.AnyAsync(x => x.Id == payment.ReceivedByUserId && x.SchoolId == schoolId, ct)) throw new Domain.Exceptions.NotFoundException("Payment receiver not found.");
        payment.SchoolId = schoolId;
        await db.FeePayments.AddAsync(payment, ct);
    }
}
