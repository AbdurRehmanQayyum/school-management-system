using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Domain.Entities;

public class ExamType
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string SchoolId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public ICollection<Exam> Exams { get; private set; } = new List<Exam>();
    public School School { get; set; } = null!;
}
