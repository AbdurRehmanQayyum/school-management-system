namespace SchoolManagement.Domain.Entities.Finance;

public static class FinanceMoney
{
    public const decimal Maximum = 9999999999999999.99m;
    public static decimal Round(decimal value) => decimal.Round(value, 2, MidpointRounding.AwayFromZero);
    public static bool IsPositiveAmount(decimal value) => value > 0 && value <= Maximum && Round(value) == value;
}
