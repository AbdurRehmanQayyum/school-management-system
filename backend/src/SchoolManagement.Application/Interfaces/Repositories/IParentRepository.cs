using SchoolManagement.Domain.Entities;

namespace SchoolManagement.Application.Interfaces.Repositories;

public interface IParentRepository
{
    Task<Student?> GetStudentAsync(string schoolId, string studentId, CancellationToken ct);
}
