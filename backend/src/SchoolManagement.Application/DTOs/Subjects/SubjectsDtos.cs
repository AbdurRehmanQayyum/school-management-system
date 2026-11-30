using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Application.DTOs.Subjects;

public sealed record SubjectResponse(string Id, string ClassId, string Name);
public sealed record CreateSubjectRequest(string ClassId, string Name);
public sealed record UpdateSubjectRequest(string? Name = null);
