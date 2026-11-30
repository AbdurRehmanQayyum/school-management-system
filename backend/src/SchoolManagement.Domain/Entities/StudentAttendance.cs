using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Domain.Entities;

public sealed class StudentAttendance
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string SchoolId { get; set; } = string.Empty;
    public string StudentId { get; set; } = string.Empty;
    // Historical membership: never derived from the student's current section.
    public string ClassId { get; set; } = string.Empty;
    public string SectionId { get; set; } = string.Empty;
    public DateOnly Date { get; set; }
    public StudentAttendanceStatus Status { get; set; }
    public string? MarkedByUserId { get; set; }
    public DateTime? MarkedAt { get; set; }
    public string? Note { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public Student Student { get; set; } = null!;
    public Class Class { get; set; } = null!;
    public Section Section { get; set; } = null!;
}
