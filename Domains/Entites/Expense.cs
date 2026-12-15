namespace PersonalExpenseTracker.Api.Domain.Entities;

public class Expense
{
    public int Id { get; set; }
    public decimal Amount { get; set; }
    public string CurrencyCode { get; set; } = "TRY";
    public int CategoryId { get; set; }
    public DateOnly ExpenseDate { get; set; }
    public string? Note { get; set; }
    public bool IsRecurring { get; set; }
    public bool IsRecurringDismissed { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }

    public Category Category { get; set; } = null!;
}