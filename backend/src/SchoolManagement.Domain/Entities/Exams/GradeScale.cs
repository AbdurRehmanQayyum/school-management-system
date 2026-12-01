namespace SchoolManagement.Domain.Entities.Exams;

public sealed class GradeScale
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string SchoolId { get; set; } = string.Empty;
    public string GradeName { get; set; } = string.Empty;
    public decimal MinPercent { get; set; }
    public decimal MaxPercent { get; set; }
    public int SortOrder { get; set; }
    public string? Remarks { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
