using SchoolManagement.Domain.Enums.Fees;

namespace SchoolManagement.Domain.Entities.Fees;

public sealed class FeeCounter
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string SchoolId { get; set; } = string.Empty;
    public CounterType CounterType { get; set; }
    public int CurrentValue { get; set; }

}
