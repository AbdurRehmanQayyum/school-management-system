using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Domain.Entities;

public class Teacher
{
    public string Id { get; private set; } = Guid.NewGuid().ToString("N");
    public string CampusId { get; set; } = string.Empty;
    public string EmployeeNo { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? FatherName { get; set; }
    public string? Cnic { get; set; }
    public string? Mobile { get; set; }
    public string? Designation { get; set; }
    public string? Qualification { get; set; }
    public DateTime JoiningDate { get; set; } = DateTime.UtcNow;
    public int Salary { get; set; } = 0;
    public TeacherStatus Status { get; set; } = TeacherStatus.ACTIVE;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<TeacherAssignment> Assignments { get; private set; } = new List<TeacherAssignment>();
    public ICollection<Section> SectionsAsClassTeacher { get; private set; } = new List<Section>();
    public ICollection<SalaryPayment> SalaryPayments { get; private set; } = new List<SalaryPayment>();
    public ICollection<Homework> Homework { get; private set; } = new List<Homework>();
    public Campus Campus { get; set; } = null!;
}
