namespace SchoolManagement.Domain.Entities.Teaching;

public sealed class TeacherAssignment
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string SchoolId { get; set; } = string.Empty;
    public string TeacherId { get; set; } = string.Empty;
    public string ClassId { get; set; } = string.Empty;
    public string SectionId { get; set; } = string.Empty;
    public string SubjectId { get; set; } = string.Empty;
    public bool IsClassTeacher { get; set; }
    public string? SessionId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public Teacher Teacher { get; set; } = null!;
    public SchoolManagement.Domain.Entities.Class Class { get; set; } = null!;
    public SchoolManagement.Domain.Entities.Section Section { get; set; } = null!;
    public SchoolManagement.Domain.Entities.Subject Subject { get; set; } = null!;
    public SchoolManagement.Domain.Entities.AcademicSession? Session { get; set; }
}
