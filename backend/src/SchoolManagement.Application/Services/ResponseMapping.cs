using SchoolManagement.Application.DTOs.Campuses;
using SchoolManagement.Application.DTOs.Classes;
using SchoolManagement.Application.DTOs.Sections;
using SchoolManagement.Application.DTOs.Subjects;
using SchoolManagement.Application.DTOs.Students;
using SchoolManagement.Application.DTOs.Settings;
using SchoolManagement.Domain.Entities;

namespace SchoolManagement.Application.Services;

internal static class ResponseMapping
{
    internal static CampusResponse Map(Campus x) => new(x.Id, x.Name, x.Phone, x.Address);
    internal static ClassResponse Map(Class x) => new(x.Id, x.CampusId, x.Name, x.Level);
    internal static SectionResponse Map(Section x) => new(x.Id, x.ClassId, x.Name, x.ClassTeacherId);
    internal static SubjectResponse Map(Subject x) => new(x.Id, x.ClassId, x.Name);
    internal static StudentResponse Map(Student x) => new(x.Id, x.CampusId, x.SectionId, x.AdmissionNo, x.RollNo, x.Name, x.FatherName, x.DateOfBirth, x.Gender, x.CnicBForm, x.Mobile, x.Address, x.PhotoUrl, x.AdmissionDate, x.MonthlyDiscount, x.Status, x.CreatedAt, x.UpdatedAt);
    internal static SettingsResponse Map(School x) => new(x.Id, x.Name, x.Code, x.OwnerName, x.Phone, x.Address, x.LogoUrl, x.FeeDueDay, x.LateFine, x.PassingPercentage, x.BankName, x.AccountTitle, x.AccountNumber);
}
