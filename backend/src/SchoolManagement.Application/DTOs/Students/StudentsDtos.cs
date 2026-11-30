using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Application.DTOs.Students;

public sealed record StudentResponse(string Id, string CampusId, string SectionId, string AdmissionNo, int? RollNo, string Name, string FatherName, DateOnly? DateOfBirth, string? Gender, string? CnicBForm, string? Mobile, string? Address, string? PhotoUrl, DateTime AdmissionDate, int MonthlyDiscount, StudentStatus Status, DateTime CreatedAt, DateTime UpdatedAt);
public sealed record CreateStudentRequest(string CampusId, string SectionId, string AdmissionNo, string Name, string FatherName, int? RollNo = null, DateOnly? DateOfBirth = null, string? Gender = null, string? CnicBForm = null, string? Mobile = null, string? Address = null, string? PhotoUrl = null, DateTime? AdmissionDate = null, int MonthlyDiscount = 0);
public sealed record UpdateStudentRequest(string? SectionId = null, string? AdmissionNo = null, int? RollNo = null, string? Name = null, string? FatherName = null, DateOnly? DateOfBirth = null, string? Gender = null, string? CnicBForm = null, string? Mobile = null, string? Address = null, string? PhotoUrl = null, DateTime? AdmissionDate = null, int? MonthlyDiscount = null, StudentStatus? Status = null);
