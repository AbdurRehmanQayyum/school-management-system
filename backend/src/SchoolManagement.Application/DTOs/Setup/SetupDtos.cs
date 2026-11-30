namespace SchoolManagement.Application.DTOs.Setup;

public sealed record SetupSchool(string Name, string Code, string? OwnerName, string? Phone, string? Address);
public sealed record SetupPrincipal(string Name, string Username, string Password);
public sealed record SetupSession(string Name, DateOnly StartDate, DateOnly EndDate);
public sealed record SetupRequest(SetupSchool School, string CampusName, SetupPrincipal Principal, SetupSession Session);
