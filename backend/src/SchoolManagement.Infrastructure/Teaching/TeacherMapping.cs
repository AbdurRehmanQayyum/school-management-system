using SchoolManagement.Application.DTOs.Teachers;
using SchoolManagement.Domain.Entities.Teaching;

namespace SchoolManagement.Infrastructure.Teaching;

internal static class TeacherMapping
{
    internal static TeacherDto Teacher(Teacher row) => new(row.Id, row.Name, row.FatherName, row.Phone, row.Email, row.Designation, row.Qualification, row.JoiningDate, row.Salary, row.IsActive, row.CreatedAt, row.UpdatedAt);
    internal static TeacherAssignmentDto Assignment(TeacherAssignment row) => new(row.Id, row.TeacherId, row.ClassId, row.Class.Name, row.SectionId, row.Section.Name, row.SubjectId, row.Subject.Name, row.IsClassTeacher, row.SessionId, row.CreatedAt, row.UpdatedAt);
}
