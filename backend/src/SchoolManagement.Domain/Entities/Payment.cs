using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Domain.Entities;

public class Payment
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string ChallanId { get; set; } = string.Empty;
    public string ReceiptNo { get; set; } = string.Empty;
    public int Amount { get; set; }
    public PaymentMethod Method { get; set; } = PaymentMethod.CASH;
    public string? Note { get; set; }
    public string? ReceivedById { get; set; }
    public DateTime PaidAt { get; set; } = DateTime.UtcNow;
    public FeeChallan Challan { get; set; } = null!;
}
