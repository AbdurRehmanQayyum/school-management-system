using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Domain.Entities;

public class FeeChallanItem
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string ChallanId { get; set; } = string.Empty;
    public string Label { get; set; } = string.Empty;
    public int Amount { get; set; }
    public FeeChallan Challan { get; set; } = null!;
}
