using SchoolManagement.Domain.Enums.Fees;

namespace SchoolManagement.Domain.Entities.Fees;

public sealed class FeeBill
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string SchoolId { get; set; } = string.Empty;
    public string BillNo { get; set; } = string.Empty;
    public string StudentId { get; set; } = string.Empty;
    public FeeFrequency Frequency { get; set; }
    public int Year { get; set; }
    public int Month { get; set; }
    public DateOnly DueDate { get; set; }
    public BillStatus Status { get; set; }
    public decimal GrossAmount { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal NetAmount { get; set; }
    public decimal PaidAmount { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public SchoolManagement.Domain.Entities.Student Student { get; set; } = null!;
    public ICollection<FeeBillItem> Items { get; private set; } = new List<FeeBillItem>();
    public ICollection<PaymentAllocation> Allocations { get; private set; } = new List<PaymentAllocation>();
}
