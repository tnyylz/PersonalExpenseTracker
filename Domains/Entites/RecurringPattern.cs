namespace PersonalExpenseTracker.Api.Domain.Entities;

public class RecurringPattern
{
    public int Id { get; set; }
    public int CategoryId { get; set; }
    public string? SampleNote { get; set; }
    public decimal AverageAmount { get; set; }
    public int IntervalDays { get; set; }
    public int OccurrenceCount { get; set; } = 1;
    public DateOnly LastMatchedDate { get; set; }
    public string Status { get; set; } = "Pending"; // Pending | Confirmed | Dismissed
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }

    public Category Category { get; set; } = null!;
}