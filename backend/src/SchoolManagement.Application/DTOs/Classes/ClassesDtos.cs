using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Application.DTOs.Classes;

public sealed record ClassResponse(string Id, string CampusId, string Name, int Level);
public sealed record CreateClassRequest(string CampusId, string Name, int Level);
public sealed record UpdateClassRequest(string? Name = null, int? Level = null);
