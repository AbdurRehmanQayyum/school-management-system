using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Domain.Entities;

public class FeeHead
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string ClassId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public int Amount { get; set; }
    public FeeFrequency Frequency { get; set; } = FeeFrequency.MONTHLY;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public Class Class { get; set; } = null!;
}
