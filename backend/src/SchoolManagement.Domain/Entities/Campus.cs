using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Domain.Entities;

public class Campus
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string SchoolId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string? Address { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<Class> Classes { get; private set; } = new List<Class>();
    public ICollection<Teacher> Teachers { get; private set; } = new List<Teacher>();
    public ICollection<Student> Students { get; private set; } = new List<Student>();
    public ICollection<Expense> Expenses { get; private set; } = new List<Expense>();
    public School School { get; set; } = null!;
}
