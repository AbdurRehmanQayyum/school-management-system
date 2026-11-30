using SchoolManagement.Domain.Enums.Fees;

namespace SchoolManagement.Application.DTOs.Fees;

public sealed record FeeHeadRequest(string Name, string Code, string? ClassId, decimal Amount, FeeFrequency Frequency, bool IsActive = true);
public sealed record FeeHeadDto(string Id, string Name, string Code, string? ClassId, decimal Amount, FeeFrequency Frequency, bool IsActive, DateTime CreatedAt, DateTime UpdatedAt);
public sealed record SetFeeHeadActiveRequest(bool IsActive);
public sealed record FeePlanItemRequest(string FeeHeadId, DiscountType DiscountType = DiscountType.NONE, decimal DiscountValue = 0, string? DiscountReason = null);
public sealed record ReplaceFeePlanRequest(IReadOnlyList<FeePlanItemRequest> Items);
public sealed record FeePlanItemDto(string Id, FeeHeadDto FeeHead, DiscountType DiscountType, decimal DiscountValue, string? DiscountReason, decimal EffectiveAmount);
public sealed record FeeStudentDto(string Id, string AdmissionNo, string Name, string FatherName, string ClassId, string ClassName, string SectionId, string SectionName);
public sealed record StudentFeePlanDto(FeeStudentDto Student, IReadOnlyList<FeePlanItemDto> Items);
public sealed record GenerateBillsRequest(FeeFrequency Mode, int? Year = null, int? Month = null, string? ClassId = null, string? StudentId = null, DateOnly? DueDate = null);
public sealed record GenerateBillsResult(int Created, int Skipped);
public sealed record BillFilter(string? StudentId = null, string? ClassId = null, int? Year = null, int? Month = null, BillStatus? Status = null, int Page = 1, int PageSize = 20);
public sealed record PaymentFilter(string? StudentId = null, int? Year = null, int? Month = null, int Page = 1, int PageSize = 20);
public sealed record DefaulterFilter(string? ClassId = null, int? Year = null, int? Month = null, DateOnly? AsOf = null, int Page = 1, int PageSize = 20);
public sealed record BillItemDto(string Id, string FeeHeadId, string HeadName, string HeadCode, decimal Amount, decimal DiscountAmount, decimal NetAmount);
public sealed record BillAllocationDto(string PaymentId, string ReceiptNo, decimal Amount, DateTime PaidAt, FeePaymentMethod Method);
public sealed record BillDto(string Id, string BillNo, FeeStudentDto Student, FeeFrequency Frequency, int Year, int Month, DateOnly DueDate, BillStatus Status, decimal GrossAmount, decimal DiscountAmount, decimal NetAmount, decimal PaidAmount, DateTime CreatedAt, DateTime UpdatedAt);
public sealed record BillDetailDto(BillDto Bill, IReadOnlyList<BillItemDto> Items, IReadOnlyList<BillAllocationDto> Allocations);
public sealed record AllocationRequest(string BillId, decimal Amount);
public sealed record RecordPaymentRequest(string StudentId, decimal Amount, FeePaymentMethod Method, string? Note = null, IReadOnlyList<AllocationRequest>? Allocations = null);
public sealed record PaymentAllocationDto(string BillId, string BillNo, decimal Amount);
public sealed record PaymentDto(string Id, string ReceiptNo, FeeStudentDto Student, decimal Amount, FeePaymentMethod Method, DateTime PaidAt, string? ReceivedByUserId, string? Note, DateTime CreatedAt, DateTime UpdatedAt, IReadOnlyList<PaymentAllocationDto> Allocations);
public sealed record DefaulterDto(FeeStudentDto Student, int OverdueCount, decimal TotalDue, DateOnly OldestDueDate);
