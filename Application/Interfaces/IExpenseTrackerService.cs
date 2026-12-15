using PersonalExpenseTracker.Api.Application.DTOs;

namespace PersonalExpenseTracker.Api.Application.Interfaces;

public interface IExpenseTrackerService
{
    Task<List<CategoryDto>> GetCategoriesAsync(CancellationToken ct = default);
    Task<CategoryDto> CreateCategoryAsync(CreateCategoryRequest request, CancellationToken ct = default);

    Task<List<ExpenseDto>> GetExpensesAsync(
        DateOnly? date = null,
        DateOnly? startDate = null,
        DateOnly? endDate = null,
        int? categoryId = null,
        string? search = null,
        CancellationToken ct = default);

    Task<ExpenseDto?> GetExpenseByIdAsync(int id, CancellationToken ct = default);
    Task<ExpenseDto> CreateExpenseAsync(CreateExpenseRequest request, CancellationToken ct = default);
    Task<ExpenseDto?> UpdateExpenseAsync(int id, UpdateExpenseRequest request, CancellationToken ct = default);
    Task<bool> DeleteExpenseAsync(int id, CancellationToken ct = default);

    Task<ExpenseSummaryDto> GetSummaryAsync(DateOnly? selectedDate = null, CancellationToken ct = default);

    Task<BudgetStatusDto> UpsertMonthlyBudgetAsync(UpsertMonthlyBudgetRequest request, CancellationToken ct = default);

    Task<List<RecurringPatternDto>> ScanAndGetRecurringPatternsAsync(CancellationToken ct = default);
    Task<bool> ConfirmRecurringPatternAsync(int patternId, CancellationToken ct = default);
    Task<bool> DismissRecurringPatternAsync(int patternId, CancellationToken ct = default);
}
