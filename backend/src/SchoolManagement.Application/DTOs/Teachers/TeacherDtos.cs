namespace SchoolManagement.Application.DTOs.Teachers;

public sealed record TeacherRequest(string Name, string? FatherName = null, string? Phone = null, string? Email = null, string? Designation = null, string? Qualification = null, DateOnly? JoiningDate = null, decimal? Salary = null, bool IsActive = true);
public sealed record TeacherFilter(string? Search = null, bool? IsActive = null, int Page = 1, int PageSize = 20);
public sealed record TeacherDto(string Id, string Name, string? FatherName, string? Phone, string? Email, string? Designation, string? Qualification, DateOnly? JoiningDate, decimal? Salary, bool IsActive, DateTime CreatedAt, DateTime UpdatedAt);
public sealed record TeacherAssignmentInput(string ClassId, string SectionId, string SubjectId, bool IsClassTeacher = false, string? SessionId = null);
public sealed record ReplaceTeacherAssignmentsRequest(IReadOnlyList<TeacherAssignmentInput> Items);
public sealed record TeacherAssignmentDto(string Id, string TeacherId, string ClassId, string ClassName, string SectionId, string SectionName, string SubjectId, string SubjectName, bool IsClassTeacher, string? SessionId, DateTime CreatedAt, DateTime UpdatedAt);
public sealed record TeacherAccountRequest(string Username, string? InitialPassword = null, bool MustChangePassword = true);
public sealed record TeacherAccountDto(string Id, string Username, string TeacherId, string TeacherName, bool IsActive, bool MustChangePassword, DateTime? LastLoginAt);
public sealed record TeacherCredentialsDto(TeacherAccountDto Account, string TemporaryPassword);
public sealed record TeacherResetPasswordDto(string Id, string TemporaryPassword);
public sealed record TeacherMeDto(TeacherDto Teacher, IReadOnlyList<TeacherAssignmentDto> Assignments);
