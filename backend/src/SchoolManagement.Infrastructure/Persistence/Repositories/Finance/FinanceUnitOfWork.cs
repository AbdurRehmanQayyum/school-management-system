using System.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Domain.Entities.Finance;
using SchoolManagement.Domain.Enums.Finance;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Infrastructure.Persistence.Repositories.Finance;

public sealed class FinanceUnitOfWork(AppDbContext db) : IFinanceUnitOfWork
{
    public async Task<T> ExecuteAsync<T>(string schoolId, Func<CancellationToken, Task<T>> operation, CancellationToken ct)
    {
        for (var attempt = 0; ; attempt++)
        {
            try
            {
                await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted, ct);
                if (!await db.Schools.AnyAsync(x => x.Id == schoolId, ct)) throw new NotFoundException("School not found.");
                var existing = await db.FinanceCounters.Where(x => x.SchoolId == schoolId).Select(x => x.CounterType).ToListAsync(ct);
                foreach (var type in Enum.GetValues<FinanceCounterType>())
                    if (!existing.Contains(type)) db.FinanceCounters.Add(new FinanceCounter { SchoolId = schoolId, CounterType = type });
                await db.SaveChangesAsync(ct);
                // The generated UPDATE holds this school's counter row lock until commit,
                // matching W2 without raw SQL. It also serializes category/reference edits.
                await db.FinanceCounters.Where(x => x.SchoolId == schoolId && x.CounterType == FinanceCounterType.VOUCHER).ExecuteUpdateAsync(setters => setters.SetProperty(x => x.CurrentValue, x => x.CurrentValue), ct);
                db.ChangeTracker.Clear();
                var result = await operation(ct);
                await db.SaveChangesAsync(ct);
                await transaction.CommitAsync(ct);
                return result;
            }
            catch (Exception exception)
            {
                db.ChangeTracker.Clear();
                var postgres = exception.GetBaseException() as PostgresException;
                var retryable = postgres?.SqlState is PostgresErrorCodes.SerializationFailure or PostgresErrorCodes.DeadlockDetected || postgres is { SqlState: PostgresErrorCodes.UniqueViolation, ConstraintName: "UX_FinanceCounter_School_Type" };
                if (!retryable) throw;
                if (attempt >= 7) throw new ConflictException("Finance changed concurrently. Please retry the operation.");
                await Task.Delay(TimeSpan.FromMilliseconds(20 * (attempt + 1)), ct);
            }
        }
    }
    public async Task<(string SchoolCode, int Sequence)> NextNumberAsync(string schoolId, FinanceCounterType type, CancellationToken ct)
    {
        if (db.Database.CurrentTransaction is null) throw new InvalidOperationException("A finance number requires an active transaction.");
        var code = await db.Schools.Where(x => x.Id == schoolId).Select(x => x.Code).SingleAsync(ct);
        var changed = await db.FinanceCounters.Where(x => x.SchoolId == schoolId && x.CounterType == type && x.CurrentValue < int.MaxValue).ExecuteUpdateAsync(setters => setters.SetProperty(x => x.CurrentValue, x => x.CurrentValue + 1), ct);
        if (changed != 1) throw new ConflictException("The finance number sequence is exhausted.");
        var number = await db.FinanceCounters.Where(x => x.SchoolId == schoolId && x.CounterType == type).Select(x => x.CurrentValue).SingleAsync(ct);
        return (code, number);
    }
}
