using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Domain.Entities;

public class SalaryPayment
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string TeacherId { get; set; } = string.Empty;
    public DateOnly Month { get; set; }
    public int Amount { get; set; }
    public PaymentMethod Method { get; set; } = PaymentMethod.CASH;
    public string? Note { get; set; }
    public DateTime PaidAt { get; set; } = DateTime.UtcNow;
    public string? PaidById { get; set; }
    public Teacher Teacher { get; set; } = null!;
}
