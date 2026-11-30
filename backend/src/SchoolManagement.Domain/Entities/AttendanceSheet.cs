using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Domain.Entities;

public class AttendanceSheet
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string SectionId { get; set; } = string.Empty;
    public DateOnly Date { get; set; }
    public SheetStatus Status { get; set; } = SheetStatus.DRAFT;
    public string? MarkedById { get; set; }
    public DateTime? SubmittedAt { get; set; }
    public ICollection<Attendance> Rows { get; private set; } = new List<Attendance>();
    public Section Section { get; set; } = null!;
}
