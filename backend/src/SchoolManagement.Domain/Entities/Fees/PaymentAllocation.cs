using SchoolManagement.Domain.Enums.Fees;

namespace SchoolManagement.Domain.Entities.Fees;

public sealed class PaymentAllocation
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string PaymentId { get; set; } = string.Empty;
    public string BillId { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public FeeBill Bill { get; set; } = null!;
    public Payment Payment { get; set; } = null!;
}
