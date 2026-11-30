using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Application.DTOs.Settings;

public sealed record SettingsResponse(string Id, string Name, string Code, string? OwnerName, string? Phone, string? Address, string? LogoUrl, int FeeDueDay, int LateFine, int PassingPercentage, string? BankName, string? AccountTitle, string? AccountNumber);
public sealed record UpdateSettingsRequest(string? Name = null, string? OwnerName = null, string? Phone = null, string? Address = null, string? LogoUrl = null, int? FeeDueDay = null, int? LateFine = null, int? PassingPercentage = null, string? BankName = null, string? AccountTitle = null, string? AccountNumber = null);
