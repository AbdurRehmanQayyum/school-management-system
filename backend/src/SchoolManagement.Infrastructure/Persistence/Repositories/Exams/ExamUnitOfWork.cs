using System.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Infrastructure.Persistence.Repositories.Exams;

public sealed class ExamUnitOfWork(AppDbContext db) : IExamUnitOfWork
{
    public async Task<T> ExecuteAsync<T>(string schoolId, Func<CancellationToken, Task<T>> operation, CancellationToken ct)
    {
        for (var attempt = 0; ; attempt++)
        {
            try
            {
                // Dispose before retrying: PostgreSQL may already complete a transaction
                // when a serialization failure occurs during commit.
                await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
                if (!await db.Schools.AnyAsync(x => x.Id == schoolId, ct)) throw new NotFoundException("School not found.");
                var result = await operation(ct);
                await db.SaveChangesAsync(ct);
                await transaction.CommitAsync(ct);
                return result;
            }
            catch (Exception exception)
            {
                db.ChangeTracker.Clear();
                var postgres = exception.GetBaseException() as PostgresException;
                var retryable = postgres?.SqlState is PostgresErrorCodes.SerializationFailure or PostgresErrorCodes.DeadlockDetected || postgres is { SqlState: PostgresErrorCodes.UniqueViolation, ConstraintName: "UX_ExamMark_Subject_Student" or "UX_ExamSubject_Exam_Class_Subject" };
                if (!retryable) throw;
                if (attempt >= 7) throw new ConflictException("Examinations changed concurrently. Please retry the operation.");
                await Task.Delay(TimeSpan.FromMilliseconds(15 * (attempt + 1)), ct);
            }
        }
    }
}
