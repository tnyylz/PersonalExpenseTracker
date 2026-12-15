using Microsoft.AspNetCore.Mvc;
using PersonalExpenseTracker.Api.Application.DTOs;
using PersonalExpenseTracker.Api.Application.Interfaces;

namespace PersonalExpenseTracker.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class InsightsController : ControllerBase
{
    private readonly IExpenseTrackerService _service;

    public InsightsController(IExpenseTrackerService service)
    {
        _service = service;
    }

    [HttpGet("summary")]
    public async Task<ActionResult<ExpenseSummaryDto>> GetSummary(
        [FromQuery] DateOnly? selectedDate,
        CancellationToken ct)
    {
        var summary = await _service.GetSummaryAsync(selectedDate, ct);
        return Ok(summary);
    }

    [HttpPut("budgets")]
    public async Task<ActionResult<BudgetStatusDto>> UpsertBudget(
        [FromBody] UpsertMonthlyBudgetRequest request,
        CancellationToken ct)
    {
        try
        {
            var result = await _service.UpsertMonthlyBudgetAsync(request, ct);
            return Ok(result);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("recurring-patterns")]
    public async Task<ActionResult<List<RecurringPatternDto>>> GetRecurringPatterns(CancellationToken ct)
    {
        var patterns = await _service.ScanAndGetRecurringPatternsAsync(ct);
        return Ok(patterns);
    }

    [HttpPost("recurring-patterns/{id:int}/confirm")]
    public async Task<IActionResult> ConfirmPattern(int id, CancellationToken ct)
    {
        var ok = await _service.ConfirmRecurringPatternAsync(id, ct);
        return ok ? NoContent() : NotFound();
    }

    [HttpPost("recurring-patterns/{id:int}/dismiss")]
    public async Task<IActionResult> DismissPattern(int id, CancellationToken ct)
    {
        var ok = await _service.DismissRecurringPatternAsync(id, ct);
        return ok ? NoContent() : NotFound();
    }
}
