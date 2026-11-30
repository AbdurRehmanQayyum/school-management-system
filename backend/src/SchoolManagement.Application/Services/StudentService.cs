using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Students;
using SchoolManagement.Application.Interfaces.Identity;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Application.Services;

public sealed class StudentService(IStudentRepository students, ICampusRepository campuses, ISectionRepository sections, ICurrentUserService current) : IStudentService
{
    public async Task<PagedResult<StudentResponse>> ListAsync(string? sectionId, StudentStatus? status, string? search, PageQuery page, CancellationToken cancellationToken = default)
    {
        page.Validate();
        if (sectionId is not null && await sections.GetAsync(current.SchoolId, sectionId, cancellationToken) is null) throw new NotFoundException("Section not found.");
        var result = await students.ListAsync(current.SchoolId, sectionId, status, search, page, cancellationToken);
        return new(result.Items.Select(ResponseMapping.Map).ToList(), result.Total, result.Page, result.PageSize);
    }
    public async Task<StudentResponse> CreateAsync(CreateStudentRequest request, CancellationToken cancellationToken = default)
    {
        await CheckPlacementAsync(request.CampusId, request.SectionId, cancellationToken);
        var entity = new Student { CampusId = request.CampusId, SectionId = request.SectionId, AdmissionNo = request.AdmissionNo.Trim(), RollNo = request.RollNo, Name = request.Name.Trim(), FatherName = request.FatherName.Trim(), DateOfBirth = request.DateOfBirth, Gender = request.Gender, CnicBForm = request.CnicBForm, Mobile = request.Mobile, Address = request.Address, PhotoUrl = request.PhotoUrl, AdmissionDate = request.AdmissionDate ?? DateTime.UtcNow, MonthlyDiscount = request.MonthlyDiscount };
        await students.AddAsync(current.SchoolId, entity, cancellationToken);
        return ResponseMapping.Map(entity);
    }
    public async Task<StudentResponse> GetAsync(string id, CancellationToken cancellationToken = default) => ResponseMapping.Map(await FindAsync(id, cancellationToken));
    public async Task<StudentResponse> UpdateAsync(string id, UpdateStudentRequest request, CancellationToken cancellationToken = default)
    {
        var entity = await FindAsync(id, cancellationToken);
        if (request.SectionId is not null)
        {
            await CheckPlacementAsync(entity.CampusId, request.SectionId, cancellationToken);
            entity.SectionId = request.SectionId;
        }
        if (request.AdmissionNo is not null) entity.AdmissionNo = request.AdmissionNo.Trim();
        if (request.Name is not null) entity.Name = request.Name.Trim();
        if (request.FatherName is not null) entity.FatherName = request.FatherName.Trim();
        if (request.Gender is not null) entity.Gender = request.Gender;
        if (request.CnicBForm is not null) entity.CnicBForm = request.CnicBForm;
        if (request.Mobile is not null) entity.Mobile = request.Mobile;
        if (request.Address is not null) entity.Address = request.Address;
        if (request.PhotoUrl is not null) entity.PhotoUrl = request.PhotoUrl;
        if (request.RollNo.HasValue) entity.RollNo = request.RollNo.Value;
        if (request.DateOfBirth.HasValue) entity.DateOfBirth = request.DateOfBirth.Value;
        if (request.AdmissionDate.HasValue) entity.AdmissionDate = request.AdmissionDate.Value;
        if (request.MonthlyDiscount.HasValue) entity.MonthlyDiscount = request.MonthlyDiscount.Value;
        if (request.Status.HasValue) entity.Status = request.Status.Value;
        await students.SaveAsync(current.SchoolId, entity, cancellationToken);
        return ResponseMapping.Map(entity);
    }
    private async Task<Student> FindAsync(string id, CancellationToken cancellationToken) => await students.GetAsync(current.SchoolId, id, cancellationToken) ?? throw new NotFoundException("Student not found.");
    private async Task CheckPlacementAsync(string campusId, string sectionId, CancellationToken cancellationToken)
    {
        if (await campuses.GetAsync(current.SchoolId, campusId, cancellationToken) is null) throw new NotFoundException("Campus not found.");
        var section = await sections.GetAsync(current.SchoolId, sectionId, cancellationToken) ?? throw new NotFoundException("Section not found.");
        if (section.Class.CampusId != campusId) throw new ValidationException("Section must belong to the student's campus.");
    }
}
