using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Exams;
using SchoolManagement.Domain.Entities;
using Exam = SchoolManagement.Domain.Entities.Exams.Exam;
using ExamType = SchoolManagement.Domain.Entities.Exams.ExamType;
using SchoolManagement.Domain.Entities.Exams;

namespace SchoolManagement.Application.Interfaces.Repositories;

public interface IExamRepository
{
    Task<PagedResult<ExamType>> ListTypesAsync(string schoolId, ExamTypeFilter filter, CancellationToken ct);
    Task<ExamType?> GetTypeAsync(string schoolId, string id, CancellationToken ct);
    Task<bool> TypeUsedAsync(string schoolId, string id, CancellationToken ct);
    Task AddTypeAsync(string schoolId, ExamType entity, CancellationToken ct);
    void RemoveType(ExamType entity);
    Task<PagedResult<Exam>> ListExamsAsync(string schoolId, ExamFilter filter, CancellationToken ct);
    Task<Exam?> GetExamAsync(string schoolId, string id, CancellationToken ct);
    Task AddExamAsync(string schoolId, Exam entity, CancellationToken ct);
    void RemoveExam(Exam entity);
    Task<bool> HasMarksAsync(string schoolId, string examId, CancellationToken ct);
    Task<Class?> GetClassAsync(string schoolId, string classId, CancellationToken ct);
    Task<IReadOnlyList<Subject>> GetClassSubjectsAsync(string schoolId, string classId, CancellationToken ct);
    Task<Subject?> GetSubjectAsync(string schoolId, string id, CancellationToken ct);
    Task<IReadOnlyList<ExamSubject>> ListExamSubjectsAsync(string schoolId, string examId, string classId, CancellationToken ct);
    Task<ExamSubject?> GetExamSubjectAsync(string schoolId, string id, CancellationToken ct);
    Task AddExamSubjectAsync(string schoolId, ExamSubject entity, CancellationToken ct);
    void RemoveExamSubject(ExamSubject entity);
    Task<IReadOnlyList<Student>> GetStudentsAsync(string schoolId, IReadOnlyList<string> ids, CancellationToken ct);
    Task<Student?> GetStudentAsync(string schoolId, string id, CancellationToken ct);
    Task<IReadOnlyList<Student>> GetParticipantsAsync(string schoolId, string examId, string classId, CancellationToken ct);
    Task<IReadOnlyList<ExamMark>> GetMarksAsync(string schoolId, string examId, string? examSubjectId, CancellationToken ct);
    Task<IReadOnlyList<ExamMark>> GetClassMarksAsync(string schoolId, string examId, string classId, CancellationToken ct);
    Task<IReadOnlyList<string>> GetStudentClassesAsync(string schoolId, string examId, string studentId, CancellationToken ct);
    Task<bool> HasOtherClassMarksAsync(string schoolId, string examId, string classId, IReadOnlyList<string> students, CancellationToken ct);
    Task<bool> UserExistsAsync(string schoolId, string id, CancellationToken ct);
    Task AddMarkAsync(string schoolId, ExamMark entity, CancellationToken ct);
    Task<IReadOnlyList<GradeScale>> GetGradesAsync(string schoolId, CancellationToken ct);
    Task<GradeScale?> GetGradeAsync(string schoolId, string id, CancellationToken ct);
    Task AddGradeAsync(string schoolId, GradeScale entity, CancellationToken ct);
    void RemoveGrade(GradeScale entity);
}
