using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Domain.Entities;

public class FeeChallan
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string ChallanNo { get; set; } = string.Empty;
    public string StudentId { get; set; } = string.Empty;
    public string SessionId { get; set; } = string.Empty;
    public DateOnly Month { get; set; }
    public DateOnly DueDate { get; set; }
    public int GrossAmount { get; set; }
    public int Discount { get; set; } = 0;
    public int LateFine { get; set; } = 0;
    public int NetAmount { get; set; }
    public ChallanStatus Status { get; set; } = ChallanStatus.UNPAID;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<FeeChallanItem> Items { get; private set; } = new List<FeeChallanItem>();
    public ICollection<Payment> Payments { get; private set; } = new List<Payment>();
    public Student Student { get; set; } = null!;
    public AcademicSession Session { get; set; } = null!;
}
