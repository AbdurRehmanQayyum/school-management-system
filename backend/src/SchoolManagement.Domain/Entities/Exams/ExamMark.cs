namespace SchoolManagement.Domain.Entities.Exams;

public sealed class ExamMark
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string SchoolId { get; set; } = string.Empty;
    public string ExamId { get; set; } = string.Empty;
    public string ExamSubjectId { get; set; } = string.Empty;
    public string StudentId { get; set; } = string.Empty;
    public decimal MarksObtained { get; set; }
    public bool IsAbsent { get; set; }
    public string? Remarks { get; set; }
    public string? EnteredByUserId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public Exam Exam { get; set; } = null!;
    public ExamSubject ExamSubject { get; set; } = null!;
    public SchoolManagement.Domain.Entities.Student Student { get; set; } = null!;
}
