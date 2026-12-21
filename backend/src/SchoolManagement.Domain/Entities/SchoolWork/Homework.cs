namespace SchoolManagement.Domain.Entities.SchoolWork;

public sealed class Homework
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string SchoolId { get; set; } = string.Empty;
    public string ClassId { get; set; } = string.Empty;
    public string SectionId { get; set; } = string.Empty;
    public string SubjectId { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateOnly AssignedDate { get; set; }
    public DateOnly DueDate { get; set; }
    public string? CreatedByUserId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
