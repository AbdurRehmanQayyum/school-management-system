using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolManagement.Application.DTOs;
using SchoolManagement.Application.DTOs.Fees;
using SchoolManagement.Application.Interfaces.Services;

namespace SchoolManagement.Api.Controllers;

[ApiController]
[Route("api/fees")]
[Authorize]
public sealed class FeesController(IFeeService fees) : ControllerBase
{
    private const string Administrators = "SUPER_ADMIN,ADMIN";
    [HttpGet("heads")]
    public async Task<IActionResult> Heads(bool? isActive, int page = 1, int pageSize = 20, CancellationToken ct = default) => Ok(await fees.GetHeadsAsync(isActive, new PageQuery(page, pageSize), ct));
    [HttpGet("heads/{id}")]
    public async Task<IActionResult> Head(string id, CancellationToken ct) => Ok(await fees.GetHeadAsync(id, ct));
    [HttpPost("heads"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> CreateHead(FeeHeadRequest request, CancellationToken ct) => StatusCode(201, await fees.CreateHeadAsync(request, ct));
    [HttpPut("heads/{id}"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> UpdateHead(string id, FeeHeadRequest request, CancellationToken ct) => Ok(await fees.UpdateHeadAsync(id, request, ct));
    [HttpPatch("heads/{id}/active"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> SetActive(string id, SetFeeHeadActiveRequest request, CancellationToken ct) => Ok(await fees.SetHeadActiveAsync(id, request.IsActive, ct));
    [HttpDelete("heads/{id}"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> DeleteHead(string id, CancellationToken ct) { await fees.DeleteHeadAsync(id, ct); return Ok(new { deleted = true }); }
    [HttpGet("plans/{studentId}")]
    public async Task<IActionResult> Plan(string studentId, CancellationToken ct) => Ok(await fees.GetStudentPlanAsync(studentId, ct));
    [HttpPut("plans/{studentId}"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> ReplacePlan(string studentId, ReplaceFeePlanRequest request, CancellationToken ct) => Ok(await fees.ReplaceStudentPlanAsync(studentId, request, ct));
    [HttpPost("bills/generate"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> Generate(GenerateBillsRequest request, CancellationToken ct) => Ok(await fees.GenerateBillsAsync(request, ct));
    [HttpGet("bills")]
    public async Task<IActionResult> Bills([FromQuery] BillFilter filters, CancellationToken ct) => Ok(await fees.GetBillsAsync(filters, ct));
    [HttpGet("bills/{id}")]
    public async Task<IActionResult> Bill(string id, CancellationToken ct) => Ok(await fees.GetBillAsync(id, ct));
    [HttpPost("bills/{id}/waive"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> Waive(string id, CancellationToken ct) => Ok(await fees.WaiveBillAsync(id, ct));
    [HttpPost("payments"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> Pay(RecordPaymentRequest request, CancellationToken ct) => StatusCode(201, await fees.RecordPaymentAsync(request, ct));
    [HttpGet("payments")]
    public async Task<IActionResult> Payments([FromQuery] PaymentFilter filters, CancellationToken ct) => Ok(await fees.GetPaymentsAsync(filters, ct));
    [HttpGet("payments/{id}")]
    public async Task<IActionResult> Payment(string id, CancellationToken ct) => Ok(await fees.GetPaymentAsync(id, ct));
    [HttpGet("reports/defaulters")]
    public async Task<IActionResult> Defaulters([FromQuery] DefaulterFilter filters, CancellationToken ct) => Ok(await fees.GetDefaultersAsync(filters, ct));
}
