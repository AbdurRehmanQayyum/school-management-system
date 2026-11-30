using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Domain.Entities;

public class Exam
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string SessionId { get; set; } = string.Empty;
    public string ExamTypeId { get; set; } = string.Empty;
    public string? Title { get; set; }
    public DateOnly? HeldOn { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<MarksEntry> Marks { get; private set; } = new List<MarksEntry>();
    public AcademicSession Session { get; set; } = null!;
    public ExamType ExamType { get; set; } = null!;
}
