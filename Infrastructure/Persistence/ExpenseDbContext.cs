using Microsoft.EntityFrameworkCore;
using PersonalExpenseTracker.Api.Domain.Entities;

namespace PersonalExpenseTracker.Api.Infrastructure.Persistence;

public class ExpenseDbContext : DbContext
{
    public ExpenseDbContext(DbContextOptions<ExpenseDbContext> options)
        : base(options)
    {
    }

    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Expense> Expenses => Set<Expense>();
    public DbSet<MonthlyBudget> MonthlyBudgets => Set<MonthlyBudget>();
    public DbSet<RecurringPattern> RecurringPatterns => Set<RecurringPattern>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Categories
        modelBuilder.Entity<Category>(entity =>
        {
            entity.ToTable("Categories", "dbo");
            entity.HasKey(e => e.Id);

            entity.Property(e => e.Name)
                .HasMaxLength(60)
                .IsRequired();

            entity.HasIndex(e => e.Name)
                .IsUnique();

            entity.Property(e => e.ColorHex)
                .HasColumnType("varchar(7)");

            entity.Property(e => e.SortOrder)
                .HasDefaultValue(0);

            entity.Property(e => e.IsActive)
                .HasDefaultValue(true);

            entity.Property(e => e.CreatedAt)
                .HasColumnType("datetime2(0)")
                .HasDefaultValueSql("SYSDATETIME()");
        });

        // Expenses
        modelBuilder.Entity<Expense>(entity =>
        {
            entity.ToTable("Expenses", "dbo");
            entity.HasKey(e => e.Id);

            entity.Property(e => e.Amount)
                .HasColumnType("decimal(18,2)")
                .IsRequired();

            entity.Property(e => e.CurrencyCode)
                .HasColumnType("char(3)")
                .HasDefaultValue("TRY")
                .IsRequired();

            entity.Property(e => e.ExpenseDate)
                .HasColumnType("date")
                .IsRequired();

            entity.Property(e => e.Note)
                .HasMaxLength(250);

            entity.Property(e => e.IsRecurring)
                .HasDefaultValue(false);

            entity.Property(e => e.IsRecurringDismissed)
                .HasDefaultValue(false);

            entity.Property(e => e.CreatedAt)
                .HasColumnType("datetime2(0)")
                .HasDefaultValueSql("SYSDATETIME()");

            entity.Property(e => e.UpdatedAt)
                .HasColumnType("datetime2(0)");

            entity.HasOne(e => e.Category)
                .WithMany(c => c.Expenses)
                .HasForeignKey(e => e.CategoryId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasIndex(e => new { e.ExpenseDate, e.CategoryId });
            entity.HasIndex(e => new { e.CategoryId, e.ExpenseDate });
        });

        // MonthlyBudgets
        modelBuilder.Entity<MonthlyBudget>(entity =>
        {
            entity.ToTable("MonthlyBudgets", "dbo");
            entity.HasKey(e => e.Id);

            entity.Property(e => e.LimitAmount)
                .HasColumnType("decimal(18,2)")
                .IsRequired();

            entity.Property(e => e.CreatedAt)
                .HasColumnType("datetime2(0)")
                .HasDefaultValueSql("SYSDATETIME()");

            entity.Property(e => e.UpdatedAt)
                .HasColumnType("datetime2(0)");

            entity.HasOne(e => e.Category)
                .WithMany(c => c.MonthlyBudgets)
                .HasForeignKey(e => e.CategoryId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(e => new { e.BudgetYear, e.BudgetMonth, e.CategoryId })
                .IsUnique()
                .HasFilter("[CategoryId] IS NOT NULL");

            entity.HasIndex(e => new { e.BudgetYear, e.BudgetMonth })
                .IsUnique()
                .HasFilter("[CategoryId] IS NULL");
        });

        // RecurringPatterns
        modelBuilder.Entity<RecurringPattern>(entity =>
        {
            entity.ToTable("RecurringPatterns", "dbo");
            entity.HasKey(e => e.Id);

            entity.Property(e => e.SampleNote)
                .HasMaxLength(250);

            entity.Property(e => e.AverageAmount)
                .HasColumnType("decimal(18,2)")
                .IsRequired();

            entity.Property(e => e.LastMatchedDate)
                .HasColumnType("date")
                .IsRequired();

            entity.Property(e => e.Status)
                .HasColumnType("varchar(15)")
                .HasDefaultValue("Pending")
                .IsRequired();

            entity.Property(e => e.CreatedAt)
                .HasColumnType("datetime2(0)")
                .HasDefaultValueSql("SYSDATETIME()");

            entity.Property(e => e.UpdatedAt)
                .HasColumnType("datetime2(0)");

            entity.HasOne(e => e.Category)
                .WithMany(c => c.RecurringPatterns)
                .HasForeignKey(e => e.CategoryId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasIndex(e => new { e.Status, e.CategoryId });
        });
    }
}