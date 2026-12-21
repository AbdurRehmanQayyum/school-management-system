using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Homework;

namespace SchoolManagement.Application.Interfaces.Services;

public interface IHomeworkService
{
    Task<PagedResult<HomeworkDto>> ListAsync(HomeworkFilter filter, CancellationToken ct = default);
    Task<HomeworkDto> CreateAsync(HomeworkRequest request, CancellationToken ct = default);
    Task<HomeworkDto> UpdateAsync(string id, HomeworkRequest request, CancellationToken ct = default);
    Task DeleteAsync(string id, CancellationToken ct = default);
}
