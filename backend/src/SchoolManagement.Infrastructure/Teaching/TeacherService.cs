using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Teachers;
using SchoolManagement.Application.Interfaces.Identity;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Entities.Teaching;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Infrastructure.Teaching;

public sealed class TeacherService(ITeacherRepository repository, ICurrentUserService current) : ITeacherService
{
    private async Task<Teacher> FindAsync(string id, CancellationToken ct) => await repository.GetAsync(current.SchoolId, id, ct) ?? throw new NotFoundException("Teacher not found.");
    public async Task<PagedResult<TeacherDto>> ListAsync(TeacherFilter filter, CancellationToken ct = default)
    {
        new PageQuery(filter.Page, filter.PageSize).Validate();
        var rows = await repository.ListAsync(current.SchoolId, filter, ct);
        return new(rows.Items.Select(TeacherMapping.Teacher).ToList(), rows.Total, rows.Page, rows.PageSize);
    }
    public async Task<TeacherDto> GetAsync(string id, CancellationToken ct = default) => TeacherMapping.Teacher(await FindAsync(id, ct));
    private static string? Optional(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
    private static void Apply(Teacher row, TeacherRequest request)
    {
        row.Name = request.Name.Trim(); row.FatherName = Optional(request.FatherName); row.Phone = Optional(request.Phone); row.Email = Optional(request.Email); row.Designation = Optional(request.Designation); row.Qualification = Optional(request.Qualification); row.JoiningDate = request.JoiningDate; row.Salary = request.Salary; row.IsActive = request.IsActive;
    }
    public async Task<TeacherDto> CreateAsync(TeacherRequest request, CancellationToken ct = default)
    {
        var row = new Teacher { SchoolId = current.SchoolId }; Apply(row, request);
        repository.Add(row); await repository.SaveAsync(ct); return TeacherMapping.Teacher(row);
    }
    public async Task<TeacherDto> UpdateAsync(string id, TeacherRequest request, CancellationToken ct = default)
    {
        var row = await FindAsync(id, ct); Apply(row, request); await repository.SaveAsync(ct); return TeacherMapping.Teacher(row);
    }
    public async Task DeleteAsync(string id, CancellationToken ct = default)
    {
        var row = await FindAsync(id, ct);
        if (await repository.HasAssignmentsAsync(current.SchoolId, id, ct) || await repository.HasAccountAsync(current.SchoolId, id, ct)) throw new ConflictException("Teacher has assignments or a user account. Deactivate the profile instead.");
        repository.Remove(row); await repository.SaveAsync(ct);
    }
    public async Task<IReadOnlyList<TeacherAssignmentDto>> AssignmentsAsync(string teacherId, CancellationToken ct = default)
    {
        await FindAsync(teacherId, ct);
        return (await repository.AssignmentsAsync(current.SchoolId, teacherId, null, null, ct)).Select(TeacherMapping.Assignment).ToList();
    }
    public async Task<IReadOnlyList<TeacherAssignmentDto>> GroupAssignmentsAsync(string classId, string sectionId, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(classId) || string.IsNullOrWhiteSpace(sectionId)) throw new ValidationException("ClassId and sectionId are required.");
        await repository.ValidateGroupAsync(current.SchoolId, classId, sectionId, ct);
        var rows = await repository.AssignmentsAsync(current.SchoolId, null, classId, sectionId, ct);
        return rows.Select(TeacherMapping.Assignment).ToList();
    }
    public async Task<IReadOnlyList<TeacherAssignmentDto>> ReplaceAssignmentsAsync(string teacherId, ReplaceTeacherAssignmentsRequest request, CancellationToken ct = default)
    {
        var teacher = await FindAsync(teacherId, ct);
        if (request.Items is null || request.Items.Any(x => x is null)) throw new ValidationException("An assignment list is required.");
        if (request.Items.Select(x => (x.ClassId, x.SectionId, x.SubjectId)).Distinct().Count() != request.Items.Count) throw new ValidationException("Each class-section-subject combination can occur only once.");
        if (request.Items.Where(x => x.IsClassTeacher).GroupBy(x => (x.ClassId, x.SectionId)).Any(group => group.Count() > 1)) throw new ConflictException("A class-section may have only one class-teacher assignment.");
        foreach (var item in request.Items) await repository.ValidateReferencesAsync(current.SchoolId, item, ct);
        return (await repository.ReplaceAssignmentsAsync(current.SchoolId, teacher, request.Items, ct)).Select(TeacherMapping.Assignment).ToList();
    }
    public async Task DeleteAssignmentAsync(string teacherId, string assignmentId, CancellationToken ct = default) => await repository.DeleteAssignmentAsync(current.SchoolId, await FindAsync(teacherId, ct), assignmentId, ct);
}
