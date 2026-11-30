using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Fees;

namespace SchoolManagement.Application.Interfaces.Services;

public interface IFeeService
{
    Task<PagedResult<FeeHeadDto>> GetHeadsAsync(bool? isActive, PageQuery page, CancellationToken ct = default);
    Task<FeeHeadDto> GetHeadAsync(string id, CancellationToken ct = default);
    Task<FeeHeadDto> CreateHeadAsync(FeeHeadRequest request, CancellationToken ct = default);
    Task<FeeHeadDto> UpdateHeadAsync(string id, FeeHeadRequest request, CancellationToken ct = default);
    Task<FeeHeadDto> SetHeadActiveAsync(string id, bool isActive, CancellationToken ct = default);
    Task DeleteHeadAsync(string id, CancellationToken ct = default);
    Task<StudentFeePlanDto> GetStudentPlanAsync(string studentId, CancellationToken ct = default);
    Task<StudentFeePlanDto> ReplaceStudentPlanAsync(string studentId, ReplaceFeePlanRequest request, CancellationToken ct = default);
    Task<GenerateBillsResult> GenerateBillsAsync(GenerateBillsRequest request, CancellationToken ct = default);
    Task<PagedResult<BillDto>> GetBillsAsync(BillFilter filters, CancellationToken ct = default);
    Task<BillDetailDto> GetBillAsync(string id, CancellationToken ct = default);
    Task<BillDetailDto> WaiveBillAsync(string id, CancellationToken ct = default);
    Task<PaymentDto> RecordPaymentAsync(RecordPaymentRequest request, CancellationToken ct = default);
    Task<PagedResult<PaymentDto>> GetPaymentsAsync(PaymentFilter filters, CancellationToken ct = default);
    Task<PaymentDto> GetPaymentAsync(string id, CancellationToken ct = default);
    Task<PagedResult<DefaulterDto>> GetDefaultersAsync(DefaulterFilter filters, CancellationToken ct = default);
}
