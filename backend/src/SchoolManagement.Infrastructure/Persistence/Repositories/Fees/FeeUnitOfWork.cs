using System.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Domain.Entities.Fees;
using SchoolManagement.Domain.Enums.Fees;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Infrastructure.Persistence.Repositories.Fees;

public sealed class FeeUnitOfWork(AppDbContext db) : IFeeUnitOfWork
{
    public async Task<T> ExecuteAsync<T>(string schoolId, Func<CancellationToken, Task<T>> operation, CancellationToken ct)
    {
        for (var attempt = 0; ; attempt++)
        {
            await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted, ct);
            try
            {
                if (!await db.Schools.AnyAsync(x => x.Id == schoolId, ct)) throw new NotFoundException("School not found.");
                var existing = await db.FeeCounters.Where(x => x.SchoolId == schoolId).Select(x => x.CounterType).ToListAsync(ct);
                foreach (var type in Enum.GetValues<CounterType>())
                    if (!existing.Contains(type)) db.FeeCounters.Add(new FeeCounter { SchoolId = schoolId, CounterType = type });
                await db.SaveChangesAsync(ct);
                // UPDATE obtains PostgreSQL's row lock for the entire transaction.
                // All fee writes take this school gate before reading mutable balances
                // or plans. EF generates the SQL; no raw SQL/locking hints are used.
                await db.FeeCounters.Where(x => x.SchoolId == schoolId && x.CounterType == CounterType.BILL).ExecuteUpdateAsync(setters => setters.SetProperty(x => x.CurrentValue, x => x.CurrentValue), ct);
                db.ChangeTracker.Clear();
                var result = await operation(ct);
                await db.SaveChangesAsync(ct);
                await tx.CommitAsync(ct);
                return result;
            }
            catch (Exception exception)
            {
                await tx.RollbackAsync(CancellationToken.None);
                db.ChangeTracker.Clear();
                var postgres = exception as PostgresException ?? exception.InnerException as PostgresException;
                var retryable = postgres?.SqlState is PostgresErrorCodes.SerializationFailure or PostgresErrorCodes.DeadlockDetected || postgres is { SqlState: PostgresErrorCodes.UniqueViolation, ConstraintName: "UX_FeeCounter_School_Type" };
                if (!retryable) throw;
                if (attempt >= 4) throw new ConflictException("Fees changed concurrently. Please retry the operation.");
                await Task.Delay(TimeSpan.FromMilliseconds(25 * (attempt + 1)), ct);
            }
        }
    }
    public async Task<(string SchoolCode, int Sequence)> NextNumberAsync(string schoolId, CounterType type, CancellationToken ct)
    {
        if (db.Database.CurrentTransaction is null) throw new InvalidOperationException("A fee number requires an active transaction.");
        var code = await db.Schools.Where(x => x.Id == schoolId).Select(x => x.Code).SingleAsync(ct);
        var changed = await db.FeeCounters.Where(x => x.SchoolId == schoolId && x.CounterType == type && x.CurrentValue < int.MaxValue).ExecuteUpdateAsync(setters => setters.SetProperty(x => x.CurrentValue, x => x.CurrentValue + 1), ct);
        if (changed != 1) throw new ConflictException("The fee number sequence is exhausted.");
        var number = await db.FeeCounters.Where(x => x.SchoolId == schoolId && x.CounterType == type).Select(x => x.CurrentValue).SingleAsync(ct);
        return (code, number);
    }
}
