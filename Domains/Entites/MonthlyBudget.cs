namespace PersonalExpenseTracker.Api.Domain.Entities;

public class MonthlyBudget
{
    public int Id { get; set; }
    public short BudgetYear { get; set; }
    public byte BudgetMonth { get; set; }
    public int? CategoryId { get; set; }
    public decimal LimitAmount { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }

    public Category? Category { get; set; }
}