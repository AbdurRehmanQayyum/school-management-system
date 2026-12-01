namespace SchoolManagement.Domain.Entities.Exams;

public sealed class ExamSubject
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string SchoolId { get; set; } = string.Empty;
    public string ExamId { get; set; } = string.Empty;
    public string ClassId { get; set; } = string.Empty;
    public string SubjectId { get; set; } = string.Empty;
    public int TotalMarks { get; set; } = 100;
    public int PassingMarks { get; set; } = 40;
    public DateOnly? ExamDate { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public Exam Exam { get; set; } = null!;
    public SchoolManagement.Domain.Entities.Class Class { get; set; } = null!;
    public SchoolManagement.Domain.Entities.Subject Subject { get; set; } = null!;
}
