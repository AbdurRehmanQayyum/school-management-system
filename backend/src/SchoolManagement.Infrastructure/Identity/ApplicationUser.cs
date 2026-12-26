using Microsoft.AspNetCore.Identity;
using SchoolManagement.Domain.Entities;

namespace SchoolManagement.Infrastructure.Identity;

public sealed class ApplicationUser : IdentityUser<string>
{
    public ApplicationUser() => Id = Guid.NewGuid().ToString("N");

    public string SchoolId { get; set; } = string.Empty;
    public string? TeacherId { get; set; }
    public string? StudentId { get; set; }
    public bool MustChangePassword { get; set; } = true;
    public bool IsActive { get; set; } = true;
    public DateTime? LastLoginAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public School? School { get; set; }
    public SchoolManagement.Domain.Entities.Teaching.Teacher? Teacher { get; set; }
    public Student? Student { get; set; }
    public ICollection<Notification> Notifications { get; private set; } = new List<Notification>();
    public ICollection<Payment> PaymentsReceived { get; private set; } = new List<Payment>();
    public ICollection<Expense> ExpensesCreated { get; private set; } = new List<Expense>();
    public ICollection<AttendanceSheet> SheetsMarked { get; private set; } = new List<AttendanceSheet>();
    public ICollection<SalaryPayment> SalariesPaid { get; private set; } = new List<SalaryPayment>();
}
