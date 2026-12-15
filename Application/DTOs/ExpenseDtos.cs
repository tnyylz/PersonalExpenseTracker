namespace PersonalExpenseTracker.Api.Application.DTOs;

public record CategoryDto(
    int Id,
    string Name,
    string? ColorHex,
    int SortOrder,
    bool IsActive
);

public record CreateCategoryRequest(
    string Name,
    string? ColorHex
);

public record ExpenseDto(
    int Id,
    decimal Amount,
    string CurrencyCode,
    int CategoryId,
    string CategoryName,
    string? CategoryColorHex,
    DateOnly ExpenseDate,
    string? Note,
    bool IsRecurring,
    bool IsRecurringDismissed
);

public record CreateExpenseRequest(
    decimal Amount,
    int CategoryId,
    DateOnly ExpenseDate,
    string? Note,
    bool IsRecurring
);

public record UpdateExpenseRequest(
    decimal Amount,
    int CategoryId,
    DateOnly ExpenseDate,
    string? Note,
    bool IsRecurring
);

public record CategoryBreakdownItem(
    int CategoryId,
    string CategoryName,
    string? ColorHex,
    decimal TotalAmount,
    decimal PercentageOfMonth,
    decimal? BudgetLimit,
    decimal? BudgetUsagePercentage
);

public record BudgetStatusDto(
    int Year,
    int Month,
    decimal? OverallLimit,
    decimal SpentAmount,
    decimal? RemainingAmount,
    decimal? UsagePercentage
);

public record ExpenseSummaryDto(
    DateOnly SelectedDate,
    decimal SelectedDayTotal,
    DateOnly WeekStartDate,
    DateOnly WeekEndDate,
    decimal WeekTotal,
    int MonthYear,
    int MonthNumber,
    decimal MonthTotal,
    decimal PreviousMonthSamePeriodTotal,
    decimal MonthComparisonDifference,
    decimal? MonthComparisonPercentage,
    decimal RecurringMonthTotal,
    BudgetStatusDto BudgetStatus,
    List<CategoryBreakdownItem> CategoryBreakdown
);

public record RecurringPatternDto(
    int Id,
    int CategoryId,
    string CategoryName,
    string? SampleNote,
    decimal AverageAmount,
    int IntervalDays,
    int OccurrenceCount,
    DateOnly LastMatchedDate,
    string Status
);

public record UpsertMonthlyBudgetRequest(
    int Year,
    int Month,
    int? CategoryId,
    decimal LimitAmount
);
