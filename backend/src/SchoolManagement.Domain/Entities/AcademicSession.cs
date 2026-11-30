using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Domain.Entities;

public class AcademicSession
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string SchoolId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public bool IsActive { get; set; } = false;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<FeeChallan> Challans { get; private set; } = new List<FeeChallan>();
    public ICollection<Exam> Exams { get; private set; } = new List<Exam>();
    public ICollection<Homework> Homework { get; private set; } = new List<Homework>();
    public School School { get; set; } = null!;
}
