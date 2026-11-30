using SchoolManagement.Domain.Enums.Fees;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Domain.Entities.Fees;

public static class FeeMoney
{
    public const decimal Maximum = 9999999999999999.99m;
    public static decimal Round(decimal amount) => decimal.Round(amount, 2, MidpointRounding.AwayFromZero);
    public static bool IsValid(decimal amount) => amount >= 0 && amount <= Maximum && Round(amount) == amount;
    public static decimal Discount(decimal amount, DiscountType type, decimal value) => type switch
    {
        DiscountType.NONE => 0,
        DiscountType.FIXED => Math.Min(amount, value),
        DiscountType.PERCENT => value >= 100 ? amount : Round(amount * value / 100),
        _ => throw new ValidationException("Invalid discount type.")
    };
    public static decimal Total(IEnumerable<decimal> amounts)
    {
        var total = amounts.Sum();
        if (!IsValid(total)) throw new ValidationException("The total exceeds the supported monetary range.");
        return total;
    }
}
