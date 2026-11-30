using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Domain.Entities;

public class School
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string Name { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string? OwnerName { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
    public string? LogoUrl { get; set; }
    public int FeeDueDay { get; set; } = 10;
    public int LateFine { get; set; } = 0;
    public int PassingPercentage { get; set; } = 50;
    public string? BankName { get; set; }
    public string? AccountTitle { get; set; }
    public string? AccountNumber { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<Campus> Campuses { get; private set; } = new List<Campus>();
    public ICollection<AcademicSession> Sessions { get; private set; } = new List<AcademicSession>();
    public ICollection<ExamType> ExamTypes { get; private set; } = new List<ExamType>();
}
