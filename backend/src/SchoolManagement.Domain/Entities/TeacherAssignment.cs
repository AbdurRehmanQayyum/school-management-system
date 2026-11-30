using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Domain.Entities;

public class TeacherAssignment
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string TeacherId { get; set; } = string.Empty;
    public string SectionId { get; set; } = string.Empty;
    public string SubjectId { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public Teacher Teacher { get; set; } = null!;
    public Section Section { get; set; } = null!;
    public Subject Subject { get; set; } = null!;
}
