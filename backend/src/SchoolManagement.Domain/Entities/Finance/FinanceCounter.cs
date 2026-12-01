using SchoolManagement.Domain.Enums.Finance;

namespace SchoolManagement.Domain.Entities.Finance;

public sealed class FinanceCounter
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string SchoolId { get; set; } = string.Empty;
    public FinanceCounterType CounterType { get; set; }
    public int CurrentValue { get; set; }
}
