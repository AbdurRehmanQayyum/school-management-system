namespace SchoolManagement.Application.DTOs.Homework;

public sealed record HomeworkRequest(string ClassId, string SectionId, string SubjectId, string Title, string Description, DateOnly? AssignedDate, DateOnly? DueDate);
public sealed record HomeworkFilter(string? ClassId = null, string? SectionId = null, string? SubjectId = null, DateOnly? From = null, DateOnly? To = null, int Page = 1, int PageSize = 20);
public sealed record HomeworkDto(string Id, string ClassId, string SectionId, string SubjectId, string Title, string Description, DateOnly AssignedDate, DateOnly DueDate, string? CreatedByUserId, DateTime CreatedAt, DateTime UpdatedAt);
public sealed record AnnouncementRequest(string Title, string Body, string? ClassId = null);
public sealed record AnnouncementFilter(string? ClassId = null, int Page = 1, int PageSize = 20);
public sealed record AnnouncementDto(string Id, string Title, string Body, string? ClassId, DateTime PublishedAt, string? CreatedByUserId, DateTime CreatedAt, DateTime UpdatedAt);
