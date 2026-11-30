using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Domain.Entities;

public class Attendance
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string SheetId { get; set; } = string.Empty;
    public string StudentId { get; set; } = string.Empty;
    public AttendanceStatus Status { get; set; }
    public AttendanceSheet Sheet { get; set; } = null!;
    public Student Student { get; set; } = null!;
}
