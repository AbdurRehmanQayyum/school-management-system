using SchoolManagement.Domain.Enums.Exams;

namespace SchoolManagement.Domain.Entities.Exams;

public sealed class Exam
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string SchoolId { get; set; } = string.Empty;
    public string ExamTypeId { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public DateOnly StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public ExamStatus Status { get; set; } = ExamStatus.DRAFT;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public ExamType ExamType { get; set; } = null!;
}
