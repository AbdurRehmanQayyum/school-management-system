using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Domain.Entities;

public class MarksEntry
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string ExamId { get; set; } = string.Empty;
    public string StudentId { get; set; } = string.Empty;
    public string SubjectId { get; set; } = string.Empty;
    public int ObtainedMarks { get; set; }
    public int TotalMarks { get; set; } = 100;
    public string? Remarks { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public Exam Exam { get; set; } = null!;
    public Student Student { get; set; } = null!;
    public Subject Subject { get; set; } = null!;
}
