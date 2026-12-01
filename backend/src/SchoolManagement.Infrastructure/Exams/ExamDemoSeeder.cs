using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Domain.Entities.Exams;
using SchoolManagement.Domain.Enums;
using SchoolManagement.Domain.Enums.Exams;
using SchoolManagement.Infrastructure.Persistence;
using Exam = SchoolManagement.Domain.Entities.Exams.Exam;
using ExamType = SchoolManagement.Domain.Entities.Exams.ExamType;

namespace SchoolManagement.Infrastructure.Exams;

public static class ExamDemoSeeder
{
    public static async Task SeedAsync(IServiceProvider services, string schoolId, CancellationToken ct)
    {
        var db = services.GetRequiredService<AppDbContext>();
        var work = services.GetRequiredService<IExamUnitOfWork>();
        await work.ExecuteAsync(schoolId, async token =>
        {
            var adminId = await db.Users.Where(x => x.SchoolId == schoolId && x.NormalizedUserName == "ADMIN").Select(x => x.Id).SingleAsync(token);
            var types = await db.ExaminationTypes.Where(x => x.SchoolId == schoolId).ToListAsync(token);
            foreach (var name in new[] { "Midterm", "Final" })
                if (!types.Any(x => x.Name == name)) { var type = new ExamType { SchoolId = schoolId, Name = name }; db.ExaminationTypes.Add(type); types.Add(type); }
            var grades = await db.GradeScales.Where(x => x.SchoolId == schoolId).ToListAsync(token);
            (string Name, decimal Min, decimal Max)[] defaults = [("A+", 90m, 100m), ("A", 80m, 89.99m), ("B", 70m, 79.99m), ("C", 60m, 69.99m), ("D", 50m, 59.99m), ("F", 0m, 49.99m)];
            for (var index = 0; index < defaults.Length; index++)
            {
                var definition = defaults[index];
                if (grades.Any(x => x.GradeName == definition.Name || definition.Min <= x.MaxPercent && definition.Max >= x.MinPercent)) continue;
                var grade = new GradeScale { SchoolId = schoolId, GradeName = definition.Name, MinPercent = definition.Min, MaxPercent = definition.Max, SortOrder = index };
                db.GradeScales.Add(grade); grades.Add(grade);
            }
            var session = await db.AcademicSessions.Where(x => x.SchoolId == schoolId && x.IsActive).OrderByDescending(x => x.StartDate).ThenBy(x => x.Id).FirstOrDefaultAsync(token);
            if (session is null) return 0;
            var midterm = types.Single(x => x.Name == "Midterm");
            var title = $"Midterm {session.Name}";
            var exam = await db.Examinations.SingleOrDefaultAsync(x => x.SchoolId == schoolId && x.ExamTypeId == midterm.Id && x.Title == title, token);
            if (exam?.Status == ExamStatus.PUBLISHED || !midterm.IsActive) return 0;
            if (exam is null)
            {
                exam = new Exam { SchoolId = schoolId, ExamTypeId = midterm.Id, ExamType = midterm, Title = title, StartDate = session.StartDate, EndDate = DateOnly.FromDayNumber(Math.Min(session.EndDate.DayNumber, session.StartDate.DayNumber + 4)) };
                db.Examinations.Add(exam);
            }
            var classes = await db.Classes.AsNoTracking().Where(x => x.Campus.SchoolId == schoolId).OrderBy(x => x.Level).ThenBy(x => x.Id).Select(x => x.Id).ToListAsync(token);
            var subjects = await db.Subjects.AsNoTracking().Where(x => x.Class.Campus.SchoolId == schoolId).OrderBy(x => x.Name).ThenBy(x => x.Id).ToListAsync(token);
            var students = await db.Students.AsNoTracking().Where(x => x.Campus.SchoolId == schoolId && x.Section.Class.Campus.SchoolId == schoolId && x.Status == StudentStatus.ACTIVE).OrderBy(x => x.AdmissionNo).ThenBy(x => x.Id).Select(x => new { x.Id, x.RollNo, x.Section.ClassId }).ToListAsync(token);
            var assigned = await db.ExamSubjects.Where(x => x.SchoolId == schoolId && x.ExamId == exam.Id).ToListAsync(token);
            var existing = (await db.ExamMarks.Where(x => x.SchoolId == schoolId && x.ExamId == exam.Id).Select(x => new { x.ExamSubjectId, x.StudentId }).ToListAsync(token)).Select(x => (x.ExamSubjectId, x.StudentId)).ToHashSet();
            var saved = 0;
            foreach (var classId in classes)
            {
                var classSubjects = subjects.Where(x => x.ClassId == classId).ToList();
                var roster = students.Where(x => x.ClassId == classId).ToList();
                for (var subjectIndex = 0; subjectIndex < classSubjects.Count; subjectIndex++)
                {
                    var source = classSubjects[subjectIndex];
                    var subject = assigned.SingleOrDefault(x => x.ClassId == classId && x.SubjectId == source.Id);
                    if (subject is null)
                    {
                        subject = new ExamSubject { SchoolId = schoolId, ExamId = exam.Id, ClassId = classId, SubjectId = source.Id, ExamDate = DateOnly.FromDayNumber(Math.Min(exam.EndDate?.DayNumber ?? exam.StartDate.DayNumber, exam.StartDate.DayNumber + subjectIndex)) };
                        db.ExamSubjects.Add(subject); assigned.Add(subject);
                    }
                    for (var index = 0; index < roster.Count; index++)
                    {
                        var student = roster[index];
                        if (existing.Contains((subject.Id, student.Id))) continue;
                        var absent = index == roster.Count - 1 && subjectIndex == 0;
                        var low = roster.Count > 2 && index == roster.Count - 2;
                        var marks = absent ? 0 : low ? 25 + subjectIndex * 3 % 10 : 50 + ((student.RollNo ?? index + 1) * 7 + subjectIndex * 13) % 45;
                        db.ExamMarks.Add(new ExamMark { SchoolId = schoolId, ExamId = exam.Id, ExamSubjectId = subject.Id, StudentId = student.Id, MarksObtained = Math.Min(marks, subject.TotalMarks), IsAbsent = absent, Remarks = absent ? "Demo absence" : low ? "Demo follow-up" : null, EnteredByUserId = adminId });
                        saved++;
                    }
                }
            }
            exam.Status = ExamStatus.PUBLISHED;
            return saved;
        }, ct);
    }
}
