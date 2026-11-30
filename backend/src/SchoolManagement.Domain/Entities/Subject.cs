using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Domain.Entities;

public class Subject
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string ClassId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<TeacherAssignment> Assignments { get; private set; } = new List<TeacherAssignment>();
    public ICollection<MarksEntry> Marks { get; private set; } = new List<MarksEntry>();
    public ICollection<Homework> Homework { get; private set; } = new List<Homework>();
    public Class Class { get; set; } = null!;
}
