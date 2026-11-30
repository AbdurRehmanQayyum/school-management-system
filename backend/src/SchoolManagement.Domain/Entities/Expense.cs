using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Domain.Entities;

public class Expense
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string CampusId { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public int Amount { get; set; }
    public DateOnly Date { get; set; }
    public string? Note { get; set; }
    public string? CreatedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public Campus Campus { get; set; } = null!;
}
