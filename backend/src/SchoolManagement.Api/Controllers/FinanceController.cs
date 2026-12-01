using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SchoolManagement.Application.DTOs.Finance;
using SchoolManagement.Application.Interfaces.Services;

namespace SchoolManagement.Api.Controllers;

[ApiController]
[Route("api/finance")]
[Authorize]
public sealed class FinanceController(IFinanceService finance) : ControllerBase
{
    private const string Administrators = "SUPER_ADMIN,ADMIN";
    [HttpGet("expense-categories")]
    public async Task<IActionResult> Categories([FromQuery] ExpenseCategoryFilter filter, CancellationToken ct) => Ok(await finance.GetCategoriesAsync(filter, ct));
    [HttpPost("expense-categories"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> CreateCategory(ExpenseCategoryRequest request, CancellationToken ct) => StatusCode(201, await finance.CreateCategoryAsync(request, ct));
    [HttpPut("expense-categories/{id}"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> UpdateCategory(string id, ExpenseCategoryRequest request, CancellationToken ct) => Ok(await finance.UpdateCategoryAsync(id, request, ct));
    [HttpPatch("expense-categories/{id}/active"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> SetActive(string id, ExpenseCategoryActiveRequest request, CancellationToken ct) => Ok(await finance.SetCategoryActiveAsync(id, request.IsActive, ct));
    [HttpDelete("expense-categories/{id}"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> DeleteCategory(string id, CancellationToken ct) { await finance.DeleteCategoryAsync(id, ct); return Ok(new { deleted = true }); }
    [HttpGet("expenses")]
    public async Task<IActionResult> Expenses([FromQuery] ExpenseFilter filter, CancellationToken ct) => Ok(await finance.GetExpensesAsync(filter, ct));
    [HttpPost("expenses"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> CreateExpense(ExpenseRequest request, CancellationToken ct) => StatusCode(201, await finance.CreateExpenseAsync(request, ct));
    [HttpGet("expenses/{id}")]
    public async Task<IActionResult> Expense(string id, CancellationToken ct) => Ok(await finance.GetExpenseAsync(id, ct));
    [HttpPut("expenses/{id}"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> UpdateExpense(string id, ExpenseRequest request, CancellationToken ct) => Ok(await finance.UpdateExpenseAsync(id, request, ct));
    [HttpDelete("expenses/{id}"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> DeleteExpense(string id, CancellationToken ct) { await finance.DeleteExpenseAsync(id, ct); return Ok(new { deleted = true }); }
    [HttpGet("incomes")]
    public async Task<IActionResult> Incomes([FromQuery] IncomeRecordFilter filter, CancellationToken ct) => Ok(await finance.GetIncomesAsync(filter, ct));
    [HttpPost("incomes"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> CreateIncome(IncomeRecordRequest request, CancellationToken ct) => StatusCode(201, await finance.CreateIncomeAsync(request, ct));
    [HttpGet("incomes/{id}")]
    public async Task<IActionResult> Income(string id, CancellationToken ct) => Ok(await finance.GetIncomeAsync(id, ct));
    [HttpPut("incomes/{id}"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> UpdateIncome(string id, IncomeRecordRequest request, CancellationToken ct) => Ok(await finance.UpdateIncomeAsync(id, request, ct));
    [HttpDelete("incomes/{id}"), Authorize(Roles = Administrators)]
    public async Task<IActionResult> DeleteIncome(string id, CancellationToken ct) { await finance.DeleteIncomeAsync(id, ct); return Ok(new { deleted = true }); }
    [HttpGet("reports/summary")]
    public async Task<IActionResult> Summary([FromQuery] FinanceSummaryFilter filter, CancellationToken ct) => Ok(await finance.GetSummaryAsync(filter, ct));
    [HttpGet("reports/profit-loss")]
    public async Task<IActionResult> ProfitLoss(int year, CancellationToken ct) => Ok(await finance.GetProfitLossAsync(year, ct));
}
