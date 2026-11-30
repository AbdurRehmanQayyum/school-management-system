using SchoolManagement.Domain.Enums.Fees;

namespace SchoolManagement.Domain.Entities.Fees;

public sealed class FeeBillItem
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string BillId { get; set; } = string.Empty;
    public string FeeHeadId { get; set; } = string.Empty;
    public string HeadName { get; set; } = string.Empty;
    public string HeadCode { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal NetAmount { get; set; }
    public FeeBill Bill { get; set; } = null!;
}
