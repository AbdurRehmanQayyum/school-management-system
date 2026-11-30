using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Application.DTOs.Sections;

public sealed record SectionResponse(string Id, string ClassId, string Name, string? ClassTeacherId);
public sealed record CreateSectionRequest(string ClassId, string Name, string? ClassTeacherId = null);
public sealed record UpdateSectionRequest(string? Name = null, string? ClassTeacherId = null);
