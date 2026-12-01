using SchoolManagement.Application.DTOs.Exams;
using SchoolManagement.Domain.Entities.Exams;
using Exam = SchoolManagement.Domain.Entities.Exams.Exam;
using ExamType = SchoolManagement.Domain.Entities.Exams.ExamType;

namespace SchoolManagement.Infrastructure.Exams;

internal static class ExamMapping
{
    public static ExamTypeDto Type(ExamType x) => new(x.Id, x.Name, x.IsActive, x.CreatedAt, x.UpdatedAt);
    public static ExamDto Exam(Exam x, string? sessionName) => new(x.Id, x.ExamTypeId, x.ExamType.Name, x.Title, x.StartDate, x.EndDate, x.Status, x.CreatedAt, x.UpdatedAt, sessionName);
    public static ExamSubjectDto Subject(ExamSubject x) => new(x.Id, x.ExamId, x.ClassId, x.Class.Name, x.SubjectId, x.Subject.Name, x.TotalMarks, x.PassingMarks, x.ExamDate, x.CreatedAt, x.UpdatedAt);
    public static GradeScaleDto Grade(GradeScale x) => new(x.Id, x.GradeName, x.MinPercent, x.MaxPercent, x.SortOrder, x.Remarks, x.CreatedAt, x.UpdatedAt);
    public static decimal Percentage(decimal obtained, decimal possible) => possible == 0 ? 0 : Math.Round(obtained / possible * 100m, 2, MidpointRounding.AwayFromZero);
    public static string GradeName(decimal percentage, IReadOnlyList<GradeScale> scale) => scale.FirstOrDefault(x => x.MinPercent <= percentage && x.MaxPercent >= percentage)?.GradeName ?? "—";
}
