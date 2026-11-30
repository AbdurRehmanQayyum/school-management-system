using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Domain.Entities;

public class Section
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string ClassId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? ClassTeacherId { get; set; }
    public ICollection<Student> Students { get; private set; } = new List<Student>();
    public ICollection<TeacherAssignment> Assignments { get; private set; } = new List<TeacherAssignment>();
    public ICollection<AttendanceSheet> Sheets { get; private set; } = new List<AttendanceSheet>();
    public ICollection<Homework> Homework { get; private set; } = new List<Homework>();
    public Class Class { get; set; } = null!;
    public Teacher? ClassTeacher { get; set; }
}
