using SchoolManagement.Domain.Enums.Fees;

namespace SchoolManagement.Domain.Entities.Fees;

public sealed class Payment
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string SchoolId { get; set; } = string.Empty;
    public string ReceiptNo { get; set; } = string.Empty;
    public string StudentId { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public FeePaymentMethod Method { get; set; }
    public DateTime PaidAt { get; set; } = DateTime.UtcNow;
    public string? ReceivedByUserId { get; set; }
    public string? Note { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public SchoolManagement.Domain.Entities.Student Student { get; set; } = null!;
    public ICollection<PaymentAllocation> Allocations { get; private set; } = new List<PaymentAllocation>();
}
