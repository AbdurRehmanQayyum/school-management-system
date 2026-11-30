using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Application.DTOs.Campuses;

public sealed record CampusResponse(string Id, string Name, string? Phone, string? Address);
public sealed record CreateCampusRequest(string Name, string? Phone, string? Address);
