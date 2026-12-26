namespace SchoolManagement.Domain.Entities.Teaching;

public sealed class Teacher
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string SchoolId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? FatherName { get; set; }
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public string? Designation { get; set; }
    public string? Qualification { get; set; }
    public DateOnly? JoiningDate { get; set; }
    public decimal? Salary { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
