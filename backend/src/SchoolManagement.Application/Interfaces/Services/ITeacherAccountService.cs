using SchoolManagement.Application.DTOs.Teachers;

namespace SchoolManagement.Application.Interfaces.Services;

public interface ITeacherAccountService
{
    Task<TeacherCredentialsDto> CreateAsync(string teacherId, TeacherAccountRequest request, CancellationToken ct = default);
    Task<TeacherAccountDto> GetAsync(string teacherId, CancellationToken ct = default);
    Task<TeacherResetPasswordDto> ResetPasswordAsync(string accountId, CancellationToken ct = default);
    Task<TeacherAccountDto> SetActiveAsync(string accountId, bool active, CancellationToken ct = default);
}
