using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Domain.Entities;

public class Student
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string CampusId { get; set; } = string.Empty;
    public string SectionId { get; set; } = string.Empty;
    public string AdmissionNo { get; set; } = string.Empty;
    public int? RollNo { get; set; }
    public string Name { get; set; } = string.Empty;
    public string FatherName { get; set; } = string.Empty;
    public DateOnly? DateOfBirth { get; set; }
    public string? Gender { get; set; }
    public string? CnicBForm { get; set; }
    public string? Mobile { get; set; }
    public string? Address { get; set; }
    public string? PhotoUrl { get; set; }
    public DateTime AdmissionDate { get; set; } = DateTime.UtcNow;
    public int MonthlyDiscount { get; set; } = 0;
    public StudentStatus Status { get; set; } = StudentStatus.ACTIVE;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<FeeChallan> Challans { get; private set; } = new List<FeeChallan>();
    public ICollection<Attendance> Attendance { get; private set; } = new List<Attendance>();
    public ICollection<MarksEntry> Marks { get; private set; } = new List<MarksEntry>();
    public Campus Campus { get; set; } = null!;
    public Section Section { get; set; } = null!;
}
