using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Settings;
using SchoolManagement.Application.Interfaces.Identity;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Application.Services;

public sealed class SettingsService(ISchoolRepository schools, ICurrentUserService current) : ISettingsService
{
    public async Task<SettingsResponse> GetAsync(CancellationToken cancellationToken = default) => ResponseMapping.Map(await FindAsync(cancellationToken));
    public async Task<SettingsResponse> UpdateAsync(UpdateSettingsRequest request, CancellationToken cancellationToken = default)
    {
        var entity = await FindAsync(cancellationToken);
        if (request.Name is not null) entity.Name = request.Name.Trim();
        if (request.OwnerName is not null) entity.OwnerName = request.OwnerName;
        if (request.Phone is not null) entity.Phone = request.Phone;
        if (request.Address is not null) entity.Address = request.Address;
        if (request.LogoUrl is not null) entity.LogoUrl = request.LogoUrl;
        if (request.BankName is not null) entity.BankName = request.BankName;
        if (request.AccountTitle is not null) entity.AccountTitle = request.AccountTitle;
        if (request.AccountNumber is not null) entity.AccountNumber = request.AccountNumber;
        if (request.FeeDueDay.HasValue) entity.FeeDueDay = request.FeeDueDay.Value;
        if (request.LateFine.HasValue) entity.LateFine = request.LateFine.Value;
        if (request.PassingPercentage.HasValue) entity.PassingPercentage = request.PassingPercentage.Value;
        await schools.SaveAsync(entity, cancellationToken);
        return ResponseMapping.Map(entity);
    }
    private async Task<School> FindAsync(CancellationToken cancellationToken) => await schools.GetAsync(current.SchoolId, cancellationToken) ?? throw new NotFoundException("School not found.");
}
