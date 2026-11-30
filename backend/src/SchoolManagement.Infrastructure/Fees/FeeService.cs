using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Fees;
using SchoolManagement.Application.Interfaces.Identity;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Domain.Entities.Fees;
using SchoolManagement.Domain.Enums.Fees;
using SchoolManagement.Domain.Exceptions;

namespace SchoolManagement.Infrastructure.Fees;

public sealed class FeeService(IFeeHeadRepository heads, IBillRepository bills, IPaymentRepository payments, IFeeUnitOfWork work, ICurrentUserService current) : IFeeService
{
    private string SchoolId => current.SchoolId;
    public async Task<PagedResult<FeeHeadDto>> GetHeadsAsync(bool? isActive, PageQuery page, CancellationToken ct = default)
    {
        page.Validate();
        var result = await heads.ListAsync(SchoolId, isActive, page, ct);
        return new(result.Items.Select(FeeMapping.Head).ToList(), result.Total, result.Page, result.PageSize);
    }
    private async Task<FeeHead> HeadAsync(string id, CancellationToken ct) => await heads.GetAsync(SchoolId, id, ct) ?? throw new NotFoundException("Fee head not found.");
    private async Task<FeeStudentDto> StudentAsync(string id, CancellationToken ct) => await heads.GetStudentAsync(SchoolId, id, ct) ?? throw new NotFoundException("Student not found.");
    private async Task CheckClassAsync(string? classId, CancellationToken ct)
    {
        if (classId is not null && !await heads.ClassExistsAsync(SchoolId, classId, ct)) throw new NotFoundException("Class not found.");
    }
    private static void CheckPeriod(int? year, int? month)
    {
        if (year is < 1 or > 9999 || month is < 1 or > 12) throw new ValidationException("Year must be 1–9999 and month must be 1–12.");
    }
    public async Task<FeeHeadDto> GetHeadAsync(string id, CancellationToken ct = default) => FeeMapping.Head(await HeadAsync(id, ct));
    public async Task<FeeHeadDto> CreateHeadAsync(FeeHeadRequest request, CancellationToken ct = default)
    {
        var id = await work.ExecuteAsync(SchoolId, async token =>
        {
            await CheckClassAsync(request.ClassId, token);
            var head = new FeeHead { SchoolId = SchoolId, Name = request.Name.Trim(), Code = request.Code.Trim().ToUpperInvariant(), ClassId = request.ClassId, Amount = request.Amount, Frequency = request.Frequency, IsActive = request.IsActive };
            await heads.AddAsync(SchoolId, head, token);
            return head.Id;
        }, ct);
        return await GetHeadAsync(id, ct);
    }
    public async Task<FeeHeadDto> UpdateHeadAsync(string id, FeeHeadRequest request, CancellationToken ct = default)
    {
        await work.ExecuteAsync(SchoolId, async token =>
        {
            var head = await HeadAsync(id, token);
            await CheckClassAsync(request.ClassId, token);
            if (request.ClassId is not null && await heads.HasIncompatiblePlansAsync(SchoolId, id, request.ClassId, token)) throw new ConflictException("This head is assigned to students outside the selected class.");
            head.Name = request.Name.Trim(); head.Code = request.Code.Trim().ToUpperInvariant(); head.ClassId = request.ClassId; head.Amount = request.Amount; head.Frequency = request.Frequency; head.IsActive = request.IsActive;
            return true;
        }, ct);
        return await GetHeadAsync(id, ct);
    }
    public async Task<FeeHeadDto> SetHeadActiveAsync(string id, bool isActive, CancellationToken ct = default)
    {
        await work.ExecuteAsync(SchoolId, async token => { (await HeadAsync(id, token)).IsActive = isActive; return true; }, ct);
        return await GetHeadAsync(id, ct);
    }
    public async Task DeleteHeadAsync(string id, CancellationToken ct = default) => await work.ExecuteAsync(SchoolId, async token =>
    {
        var head = await HeadAsync(id, token);
        if (await heads.HasReferencesAsync(SchoolId, id, token)) throw new ConflictException("This head has fee plans or historical bills. Deactivate it instead.");
        await heads.DeleteAsync(SchoolId, head, token);
        return true;
    }, ct);
    public async Task<StudentFeePlanDto> GetStudentPlanAsync(string studentId, CancellationToken ct = default)
    {
        var student = await StudentAsync(studentId, ct);
        var plans = await heads.GetPlansAsync(SchoolId, studentId, ct);
        return new(student, plans.Select(x => new FeePlanItemDto(x.Id, FeeMapping.Head(x.FeeHead), x.DiscountType, x.DiscountValue, x.DiscountReason, FeeMoney.Round(x.FeeHead.Amount - FeeMoney.Discount(x.FeeHead.Amount, x.DiscountType, x.DiscountValue)))).ToList());
    }
    public async Task<StudentFeePlanDto> ReplaceStudentPlanAsync(string studentId, ReplaceFeePlanRequest request, CancellationToken ct = default)
    {
        await work.ExecuteAsync(SchoolId, async token =>
        {
            var student = await StudentAsync(studentId, token);
            var plans = new List<StudentFeePlan>();
            if (request.Items.Select(x => x.FeeHeadId).Distinct().Count() != request.Items.Count) throw new ValidationException("A fee head can only be assigned once.");
            foreach (var item in request.Items)
            {
                var head = await HeadAsync(item.FeeHeadId, token);
                if (!head.IsActive) throw new ValidationException("An inactive fee head cannot be assigned.");
                if (head.ClassId is not null && head.ClassId != student.ClassId) throw new ValidationException("A fee head must apply to the student's class.");
                plans.Add(new StudentFeePlan { SchoolId = SchoolId, StudentId = studentId, FeeHeadId = head.Id, DiscountType = item.DiscountType, DiscountValue = item.DiscountValue, DiscountReason = item.DiscountReason });
            }
            await heads.ReplacePlansAsync(SchoolId, studentId, plans, token);
            return true;
        }, ct);
        return await GetStudentPlanAsync(studentId, ct);
    }
    public async Task<GenerateBillsResult> GenerateBillsAsync(GenerateBillsRequest request, CancellationToken ct = default)
    {
        CheckPeriod(request.Year, request.Month);
        if (request.Mode == FeeFrequency.MONTHLY && (!request.Year.HasValue || !request.Month.HasValue)) throw new ValidationException("Monthly generation requires year and month.");
        if (request.Mode == FeeFrequency.ONE_TIME && string.IsNullOrWhiteSpace(request.StudentId)) throw new ValidationException("One-time generation requires a student.");
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var year = request.Year ?? today.Year; var month = request.Month ?? today.Month;
        var due = request.DueDate ?? new DateOnly(year, month, 10);
        return await work.ExecuteAsync(SchoolId, async token =>
        {
            await CheckClassAsync(request.ClassId, token);
            if (request.StudentId is not null) await StudentAsync(request.StudentId, token);
            if (request.Mode == FeeFrequency.ONE_TIME && await bills.ExistsAsync(SchoolId, request.StudentId!, request.Mode, year, month, token)) return new GenerateBillsResult(0, 1);
            var plans = await heads.GetGenerationPlansAsync(SchoolId, request.Mode, request.ClassId, request.StudentId, token);
            if (request.Mode == FeeFrequency.ONE_TIME && plans.Count == 0) throw new ValidationException("The active student has no assigned active one-time fee heads.");
            var created = 0; var skipped = 0;
            foreach (var group in plans.GroupBy(x => x.StudentId))
            {
                if (await bills.ExistsAsync(SchoolId, group.Key, request.Mode, year, month, token)) { skipped++; continue; }
                var bill = new FeeBill { SchoolId = SchoolId, StudentId = group.Key, Student = group.First().Student, Frequency = request.Mode, Year = year, Month = month, DueDate = due };
                foreach (var plan in group)
                {
                    var discount = FeeMoney.Discount(plan.FeeHead.Amount, plan.DiscountType, plan.DiscountValue);
                    bill.Items.Add(new FeeBillItem { BillId = bill.Id, FeeHeadId = plan.FeeHeadId, HeadName = plan.FeeHead.Name, HeadCode = plan.FeeHead.Code, Amount = plan.FeeHead.Amount, DiscountAmount = discount, NetAmount = FeeMoney.Round(plan.FeeHead.Amount - discount) });
                }
                bill.GrossAmount = FeeMoney.Total(bill.Items.Select(x => x.Amount));
                bill.DiscountAmount = FeeMoney.Total(bill.Items.Select(x => x.DiscountAmount));
                bill.NetAmount = FeeMoney.Total(bill.Items.Select(x => x.NetAmount));
                bill.Status = bill.NetAmount == 0 ? BillStatus.PAID : BillStatus.UNPAID;
                var number = await work.NextNumberAsync(SchoolId, CounterType.BILL, token);
                bill.BillNo = $"{number.SchoolCode}-{year:D4}{month:D2}-{number.Sequence:D4}";
                await bills.AddAsync(SchoolId, bill, token); created++;
            }
            return new GenerateBillsResult(created, skipped);
        }, ct);
    }
    public async Task<PagedResult<BillDto>> GetBillsAsync(BillFilter filters, CancellationToken ct = default)
    {
        new PageQuery(filters.Page, filters.PageSize).Validate(); CheckPeriod(filters.Year, filters.Month);
        if (filters.StudentId is not null) await StudentAsync(filters.StudentId, ct);
        await CheckClassAsync(filters.ClassId, ct);
        var result = await bills.ListAsync(SchoolId, filters, ct);
        return new(result.Items.Select(FeeMapping.Bill).ToList(), result.Total, result.Page, result.PageSize);
    }
    public async Task<BillDetailDto> GetBillAsync(string id, CancellationToken ct = default) => FeeMapping.Detail(await bills.GetAsync(SchoolId, id, ct) ?? throw new NotFoundException("Bill not found."));
    public async Task<BillDetailDto> WaiveBillAsync(string id, CancellationToken ct = default)
    {
        await work.ExecuteAsync(SchoolId, async token => { var bill = await bills.GetAsync(SchoolId, id, token) ?? throw new NotFoundException("Bill not found."); bill.Status = BillStatus.WAIVED; return true; }, ct);
        return await GetBillAsync(id, ct);
    }
    public async Task<PaymentDto> RecordPaymentAsync(RecordPaymentRequest request, CancellationToken ct = default)
    {
        if (request.Amount <= 0 || !FeeMoney.IsValid(request.Amount)) throw new ValidationException("Payment must be a positive amount with at most two decimal places.");
        if (request.Allocations?.Any(x => x.Amount <= 0 || !FeeMoney.IsValid(x.Amount)) == true) throw new ValidationException("Allocations must be positive amounts with at most two decimal places.");
        var id = await work.ExecuteAsync(SchoolId, async token =>
        {
            await StudentAsync(request.StudentId, token);
            var outstanding = await bills.GetOutstandingAsync(SchoolId, request.StudentId, token);
            var allocations = new List<(FeeBill Bill, decimal Amount)>();
            if (request.Allocations is not null)
            {
                if (request.Allocations.Select(x => x.BillId).Distinct().Count() != request.Allocations.Count) throw new ValidationException("Each bill can occur only once in allocations.");
                if (request.Allocations.Sum(x => x.Amount) != request.Amount) throw new ValidationException("Allocation amounts must equal the payment amount.");
                foreach (var item in request.Allocations)
                {
                    var bill = await bills.GetAsync(SchoolId, item.BillId, token) ?? throw new NotFoundException("Bill not found.");
                    if (bill.StudentId != request.StudentId) throw new ValidationException("All allocations must belong to the payment's student.");
                    if (bill.Status == BillStatus.WAIVED || item.Amount > bill.NetAmount - bill.PaidAmount) throw new ValidationException("An allocation exceeds the bill's remaining balance or targets a waived bill.");
                    allocations.Add((bill, FeeMoney.Round(item.Amount)));
                }
            }
            else
            {
                var remaining = request.Amount;
                foreach (var bill in outstanding)
                {
                    if (remaining == 0) break;
                    var amount = FeeMoney.Round(Math.Min(remaining, bill.NetAmount - bill.PaidAmount));
                    allocations.Add((bill, amount)); remaining = FeeMoney.Round(remaining - amount);
                }
            }
            if (request.Amount > outstanding.Sum(x => x.NetAmount - x.PaidAmount)) throw new ValidationException("Payment exceeds the student's total outstanding amount.");
            var number = await work.NextNumberAsync(SchoolId, CounterType.RECEIPT, token);
            var payment = new Payment { SchoolId = SchoolId, StudentId = request.StudentId, Amount = request.Amount, Method = request.Method, Note = request.Note, ReceivedByUserId = current.UserId, ReceiptNo = $"{number.SchoolCode}-R-{number.Sequence:D4}" };
            foreach (var (bill, amount) in allocations)
            {
                bill.PaidAmount = FeeMoney.Round(bill.PaidAmount + amount);
                bill.Status = bill.PaidAmount == bill.NetAmount ? BillStatus.PAID : BillStatus.PARTIALLY_PAID;
                payment.Allocations.Add(new PaymentAllocation { PaymentId = payment.Id, BillId = bill.Id, Amount = amount, Bill = bill });
            }
            await payments.AddAsync(SchoolId, payment, token);
            return payment.Id;
        }, ct);
        return await GetPaymentAsync(id, ct);
    }
    public async Task<PagedResult<PaymentDto>> GetPaymentsAsync(PaymentFilter filters, CancellationToken ct = default)
    {
        new PageQuery(filters.Page, filters.PageSize).Validate(); CheckPeriod(filters.Year, filters.Month);
        if (filters.StudentId is not null) await StudentAsync(filters.StudentId, ct);
        var result = await payments.ListAsync(SchoolId, filters, ct);
        return new(result.Items.Select(FeeMapping.Payment).ToList(), result.Total, result.Page, result.PageSize);
    }
    public async Task<PaymentDto> GetPaymentAsync(string id, CancellationToken ct = default) => FeeMapping.Payment(await payments.GetAsync(SchoolId, id, ct) ?? throw new NotFoundException("Payment not found."));
    public async Task<PagedResult<DefaulterDto>> GetDefaultersAsync(DefaulterFilter filters, CancellationToken ct = default)
    {
        new PageQuery(filters.Page, filters.PageSize).Validate(); CheckPeriod(filters.Year, filters.Month);
        await CheckClassAsync(filters.ClassId, ct);
        return await bills.DefaultersAsync(SchoolId, filters, ct);
    }
}
