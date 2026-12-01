using Microsoft.EntityFrameworkCore;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Exams;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;
using Exam = SchoolManagement.Domain.Entities.Exams.Exam;
using ExamType = SchoolManagement.Domain.Entities.Exams.ExamType;
using SchoolManagement.Domain.Entities.Exams;

namespace SchoolManagement.Infrastructure.Persistence.Repositories.Exams;

public sealed class ExamRepository(AppDbContext db) : IExamRepository
{
    private IQueryable<Exam> Exams(string schoolId) => db.Examinations.Where(x => x.SchoolId == schoolId);
    private IQueryable<ExamSubject> Subjects(string schoolId) => db.ExamSubjects.Where(x => x.SchoolId == schoolId);
    private IQueryable<ExamMark> Marks(string schoolId) => db.ExamMarks.Where(x => x.SchoolId == schoolId);
    private IQueryable<Student> Students(string schoolId) => db.Students.Where(x => x.Campus.SchoolId == schoolId);
    private static IQueryable<ExamSubject> SubjectDetails(IQueryable<ExamSubject> query) => query.Include(x => x.Exam).ThenInclude(x => x.ExamType).Include(x => x.Class).Include(x => x.Subject);
    private static IQueryable<Student> StudentDetails(IQueryable<Student> query) => query.Include(x => x.Section).ThenInclude(x => x.Class);
    public async Task<PagedResult<ExamType>> ListTypesAsync(string schoolId, ExamTypeFilter filter, CancellationToken ct)
    {
        var query = db.ExaminationTypes.AsNoTracking().Where(x => x.SchoolId == schoolId);
        if (filter.IsActive.HasValue) query = query.Where(x => x.IsActive == filter.IsActive);
        return new(await query.OrderBy(x => x.Name).ThenBy(x => x.Id).Skip((filter.Page - 1) * filter.PageSize).Take(filter.PageSize).ToListAsync(ct), await query.CountAsync(ct), filter.Page, filter.PageSize);
    }
    public Task<ExamType?> GetTypeAsync(string schoolId, string id, CancellationToken ct) => db.ExaminationTypes.SingleOrDefaultAsync(x => x.SchoolId == schoolId && x.Id == id, ct);
    public Task<bool> TypeUsedAsync(string schoolId, string id, CancellationToken ct) => Exams(schoolId).AnyAsync(x => x.ExamTypeId == id, ct);
    public async Task AddTypeAsync(string schoolId, ExamType entity, CancellationToken ct) { entity.SchoolId = schoolId; await db.ExaminationTypes.AddAsync(entity, ct); }
    public void RemoveType(ExamType entity) => db.ExaminationTypes.Remove(entity);
    public async Task<PagedResult<Exam>> ListExamsAsync(string schoolId, ExamFilter filter, CancellationToken ct)
    {
        var query = Exams(schoolId).AsNoTracking();
        if (filter.Status.HasValue) query = query.Where(x => x.Status == filter.Status);
        if (filter.TypeId is not null) query = query.Where(x => x.ExamTypeId == filter.TypeId);
        return new(await query.Include(x => x.ExamType).OrderByDescending(x => x.StartDate).ThenBy(x => x.Title).ThenBy(x => x.Id).Skip((filter.Page - 1) * filter.PageSize).Take(filter.PageSize).ToListAsync(ct), await query.CountAsync(ct), filter.Page, filter.PageSize);
    }
    public Task<Exam?> GetExamAsync(string schoolId, string id, CancellationToken ct) => Exams(schoolId).Include(x => x.ExamType).SingleOrDefaultAsync(x => x.Id == id, ct);
    public async Task AddExamAsync(string schoolId, Exam entity, CancellationToken ct) { entity.SchoolId = schoolId; await db.Examinations.AddAsync(entity, ct); }
    public void RemoveExam(Exam entity) => db.Examinations.Remove(entity);
    public Task<bool> HasMarksAsync(string schoolId, string examId, CancellationToken ct) => Marks(schoolId).AnyAsync(x => x.ExamId == examId, ct);
    public Task<Class?> GetClassAsync(string schoolId, string classId, CancellationToken ct) => db.Classes.AsNoTracking().SingleOrDefaultAsync(x => x.Id == classId && x.Campus.SchoolId == schoolId, ct);
    public async Task<IReadOnlyList<Subject>> GetClassSubjectsAsync(string schoolId, string classId, CancellationToken ct) => await db.Subjects.AsNoTracking().Where(x => x.Class.Campus.SchoolId == schoolId && x.ClassId == classId).OrderBy(x => x.Name).ThenBy(x => x.Id).ToListAsync(ct);
    public Task<Subject?> GetSubjectAsync(string schoolId, string id, CancellationToken ct) => db.Subjects.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id && x.Class.Campus.SchoolId == schoolId, ct);
    public async Task<IReadOnlyList<ExamSubject>> ListExamSubjectsAsync(string schoolId, string examId, string classId, CancellationToken ct) => await SubjectDetails(Subjects(schoolId)).Where(x => x.ExamId == examId && x.ClassId == classId).OrderBy(x => x.Subject.Name).ThenBy(x => x.Id).ToListAsync(ct);
    public Task<ExamSubject?> GetExamSubjectAsync(string schoolId, string id, CancellationToken ct) => SubjectDetails(Subjects(schoolId)).SingleOrDefaultAsync(x => x.Id == id, ct);
    public async Task AddExamSubjectAsync(string schoolId, ExamSubject entity, CancellationToken ct) { entity.SchoolId = schoolId; await db.ExamSubjects.AddAsync(entity, ct); }
    public void RemoveExamSubject(ExamSubject entity) => db.ExamSubjects.Remove(entity);
    public async Task<IReadOnlyList<Student>> GetStudentsAsync(string schoolId, IReadOnlyList<string> ids, CancellationToken ct) => await StudentDetails(Students(schoolId).AsNoTracking()).Where(x => ids.Contains(x.Id)).ToListAsync(ct);
    public Task<Student?> GetStudentAsync(string schoolId, string id, CancellationToken ct) => StudentDetails(Students(schoolId).AsNoTracking()).SingleOrDefaultAsync(x => x.Id == id, ct);
    public async Task<IReadOnlyList<Student>> GetParticipantsAsync(string schoolId, string examId, string classId, CancellationToken ct) => await StudentDetails(Students(schoolId).AsNoTracking()).Where(x => (x.Status == StudentStatus.ACTIVE && x.Section.ClassId == classId) || Marks(schoolId).Any(mark => mark.ExamId == examId && mark.StudentId == x.Id && mark.ExamSubject.ClassId == classId)).OrderBy(x => x.RollNo ?? int.MaxValue).ThenBy(x => x.Section.Name).ThenBy(x => x.Name).ThenBy(x => x.Id).ToListAsync(ct);
    public async Task<IReadOnlyList<ExamMark>> GetMarksAsync(string schoolId, string examId, string? examSubjectId, CancellationToken ct)
    {
        var query = Marks(schoolId).Where(x => x.ExamId == examId);
        if (examSubjectId is not null) query = query.Where(x => x.ExamSubjectId == examSubjectId);
        return await query.OrderBy(x => x.StudentId).ThenBy(x => x.ExamSubjectId).ToListAsync(ct);
    }
    public async Task<IReadOnlyList<string>> GetStudentClassesAsync(string schoolId, string examId, string studentId, CancellationToken ct) => await Marks(schoolId).Where(x => x.ExamId == examId && x.StudentId == studentId).Select(x => x.ExamSubject.ClassId).Distinct().ToListAsync(ct);
    public async Task<IReadOnlyList<ExamMark>> GetClassMarksAsync(string schoolId, string examId, string classId, CancellationToken ct) => await Marks(schoolId).AsNoTracking().Where(x => x.ExamId == examId && x.ExamSubject.ClassId == classId).ToListAsync(ct);
    public Task<bool> HasOtherClassMarksAsync(string schoolId, string examId, string classId, IReadOnlyList<string> students, CancellationToken ct) => Marks(schoolId).AnyAsync(x => x.ExamId == examId && students.Contains(x.StudentId) && x.ExamSubject.ClassId != classId, ct);
    public Task<bool> UserExistsAsync(string schoolId, string id, CancellationToken ct) => db.Users.AnyAsync(x => x.SchoolId == schoolId && x.Id == id, ct);
    public async Task AddMarkAsync(string schoolId, ExamMark entity, CancellationToken ct) { entity.SchoolId = schoolId; await db.ExamMarks.AddAsync(entity, ct); }
    public async Task<IReadOnlyList<GradeScale>> GetGradesAsync(string schoolId, CancellationToken ct) => await db.GradeScales.Where(x => x.SchoolId == schoolId).OrderBy(x => x.SortOrder).ThenByDescending(x => x.MinPercent).ThenBy(x => x.GradeName).ToListAsync(ct);
    public Task<GradeScale?> GetGradeAsync(string schoolId, string id, CancellationToken ct) => db.GradeScales.SingleOrDefaultAsync(x => x.SchoolId == schoolId && x.Id == id, ct);
    public async Task AddGradeAsync(string schoolId, GradeScale entity, CancellationToken ct) { entity.SchoolId = schoolId; await db.GradeScales.AddAsync(entity, ct); }
    public void RemoveGrade(GradeScale entity) => db.GradeScales.Remove(entity);
}
