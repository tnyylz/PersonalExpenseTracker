using Microsoft.EntityFrameworkCore;
using PersonalExpenseTracker.Api.Application.DTOs;
using PersonalExpenseTracker.Api.Application.Interfaces;
using PersonalExpenseTracker.Api.Domain.Entities;
using PersonalExpenseTracker.Api.Infrastructure.Persistence;

namespace PersonalExpenseTracker.Api.Application.Services;

public class ExpenseTrackerService : IExpenseTrackerService
{
    private readonly ExpenseDbContext _context;

    public ExpenseTrackerService(ExpenseDbContext context)
    {
        _context = context;
    }

    public async Task<List<CategoryDto>> GetCategoriesAsync(CancellationToken ct = default)
    {
        return await _context.Categories
            .AsNoTracking()
            .Where(c => c.IsActive)
            .OrderBy(c => c.SortOrder)
            .ThenBy(c => c.Name)
            .Select(c => new CategoryDto(c.Id, c.Name, c.ColorHex, c.SortOrder, c.IsActive))
            .ToListAsync(ct);
    }

    public async Task<CategoryDto> CreateCategoryAsync(CreateCategoryRequest request, CancellationToken ct = default)
    {
        var trimmedName = request.Name.Trim();
        if (string.IsNullOrWhiteSpace(trimmedName))
            throw new ArgumentException("Kategori adı boş olamaz.");

        var exists = await _context.Categories
            .AnyAsync(c => c.IsActive && c.Name.ToLower() == trimmedName.ToLower(), ct);

        if (exists)
            throw new ArgumentException("Bu isimde aktif bir kategori zaten mevcut.");

        var color = string.IsNullOrWhiteSpace(request.ColorHex)
            ? "#0f766e"
            : request.ColorHex.Trim();

        var entity = new Category
        {
            Name = trimmedName,
            ColorHex = color,
            SortOrder = 0,
            IsActive = true,
            CreatedAt = DateTime.Now
        };

        _context.Categories.Add(entity);
        await _context.SaveChangesAsync(ct);

        return new CategoryDto(entity.Id, entity.Name, entity.ColorHex, entity.SortOrder, entity.IsActive);
    }

    public async Task<List<ExpenseDto>> GetExpensesAsync(
        DateOnly? date = null,
        DateOnly? startDate = null,
        DateOnly? endDate = null,
        int? categoryId = null,
        string? search = null,
        CancellationToken ct = default)
    {
        var query = _context.Expenses
            .AsNoTracking()
            .Include(e => e.Category)
            .AsQueryable();

        if (date.HasValue)
        {
            query = query.Where(e => e.ExpenseDate == date.Value);
        }
        else
        {
            if (startDate.HasValue)
                query = query.Where(e => e.ExpenseDate >= startDate.Value);

            if (endDate.HasValue)
                query = query.Where(e => e.ExpenseDate <= endDate.Value);
        }

        if (categoryId.HasValue)
            query = query.Where(e => e.CategoryId == categoryId.Value);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(e =>
                (e.Note != null && e.Note.Contains(term)) ||
                e.Category.Name.Contains(term));
        }

        return await query
            .OrderByDescending(e => e.ExpenseDate)
            .ThenByDescending(e => e.Id)
            .Select(e => new ExpenseDto(
                e.Id,
                e.Amount,
                e.CurrencyCode,
                e.CategoryId,
                e.Category.Name,
                e.Category.ColorHex,
                e.ExpenseDate,
                e.Note,
                e.IsRecurring,
                e.IsRecurringDismissed
            ))
            .ToListAsync(ct);
    }

    public async Task<ExpenseDto?> GetExpenseByIdAsync(int id, CancellationToken ct = default)
    {
        return await _context.Expenses
            .AsNoTracking()
            .Include(e => e.Category)
            .Where(e => e.Id == id)
            .Select(e => new ExpenseDto(
                e.Id,
                e.Amount,
                e.CurrencyCode,
                e.CategoryId,
                e.Category.Name,
                e.Category.ColorHex,
                e.ExpenseDate,
                e.Note,
                e.IsRecurring,
                e.IsRecurringDismissed
            ))
            .FirstOrDefaultAsync(ct);
    }

    public async Task<ExpenseDto> CreateExpenseAsync(CreateExpenseRequest request, CancellationToken ct = default)
    {
        if (request.Amount <= 0)
            throw new ArgumentException("Harcama tutarı 0'dan büyük olmalıdır.");

        var category = await _context.Categories.FirstOrDefaultAsync(c => c.Id == request.CategoryId && c.IsActive, ct);
        if (category is null)
            throw new ArgumentException("Geçerli ve aktif bir kategori seçilmelidir.");

        var entity = new Expense
        {
            Amount = decimal.Round(request.Amount, 2),
            CurrencyCode = "TRY",
            CategoryId = request.CategoryId,
            ExpenseDate = request.ExpenseDate,
            Note = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim(),
            IsRecurring = request.IsRecurring,
            IsRecurringDismissed = false,
            CreatedAt = DateTime.Now
        };

        _context.Expenses.Add(entity);
        category.SortOrder = Math.Max(0, category.SortOrder - 1);

        await _context.SaveChangesAsync(ct);

        return new ExpenseDto(
            entity.Id,
            entity.Amount,
            entity.CurrencyCode,
            entity.CategoryId,
            category.Name,
            category.ColorHex,
            entity.ExpenseDate,
            entity.Note,
            entity.IsRecurring,
            entity.IsRecurringDismissed
        );
    }

    public async Task<ExpenseDto?> UpdateExpenseAsync(int id, UpdateExpenseRequest request, CancellationToken ct = default)
    {
        if (request.Amount <= 0)
            throw new ArgumentException("Harcama tutarı 0'dan büyük olmalıdır.");

        var entity = await _context.Expenses.FirstOrDefaultAsync(e => e.Id == id, ct);
        if (entity is null)
            return null;

        var category = await _context.Categories.FirstOrDefaultAsync(c => c.Id == request.CategoryId && c.IsActive, ct);
        if (category is null)
            throw new ArgumentException("Geçerli ve aktif bir kategori seçilmelidir.");

        entity.Amount = decimal.Round(request.Amount, 2);
        entity.CategoryId = request.CategoryId;
        entity.ExpenseDate = request.ExpenseDate;
        entity.Note = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim();
        entity.IsRecurring = request.IsRecurring;
        entity.UpdatedAt = DateTime.Now;

        await _context.SaveChangesAsync(ct);

        return new ExpenseDto(
            entity.Id,
            entity.Amount,
            entity.CurrencyCode,
            entity.CategoryId,
            category.Name,
            category.ColorHex,
            entity.ExpenseDate,
            entity.Note,
            entity.IsRecurring,
            entity.IsRecurringDismissed
        );
    }

    public async Task<bool> DeleteExpenseAsync(int id, CancellationToken ct = default)
    {
        var entity = await _context.Expenses.FirstOrDefaultAsync(e => e.Id == id, ct);
        if (entity is null)
            return false;

        _context.Expenses.Remove(entity);
        await _context.SaveChangesAsync(ct);
        return true;
    }

    public async Task<ExpenseSummaryDto> GetSummaryAsync(DateOnly? selectedDate = null, CancellationToken ct = default)
    {
        var targetDate = selectedDate ?? DateOnly.FromDateTime(DateTime.Now);

        int diffToMonday = ((int)targetDate.DayOfWeek - (int)DayOfWeek.Monday + 7) % 7;
        var weekStart = targetDate.AddDays(-diffToMonday);
        var weekEnd = weekStart.AddDays(6);

        var monthStart = new DateOnly(targetDate.Year, targetDate.Month, 1);
        var monthEnd = monthStart.AddMonths(1).AddDays(-1);

        var prevMonthStart = monthStart.AddMonths(-1);
        var prevMonthMaxDays = DateTime.DaysInMonth(prevMonthStart.Year, prevMonthStart.Month);
        var prevComparisonDay = Math.Min(targetDate.Day, prevMonthMaxDays);
        var prevMonthEnd = new DateOnly(prevMonthStart.Year, prevMonthStart.Month, prevComparisonDay);

        var monthExpenses = await _context.Expenses
            .AsNoTracking()
            .Include(e => e.Category)
            .Where(e => e.ExpenseDate >= monthStart && e.ExpenseDate <= monthEnd)
            .ToListAsync(ct);

        var weekExpenses = await _context.Expenses
            .AsNoTracking()
            .Where(e => e.ExpenseDate >= weekStart && e.ExpenseDate <= weekEnd)
            .ToListAsync(ct);

        var prevMonthExpenses = await _context.Expenses
            .AsNoTracking()
            .Where(e => e.ExpenseDate >= prevMonthStart && e.ExpenseDate <= prevMonthEnd)
            .ToListAsync(ct);

        var dayTotal = monthExpenses
            .Where(e => e.ExpenseDate == targetDate)
            .Sum(e => e.Amount);

        var weekTotal = weekExpenses.Sum(e => e.Amount);
        var monthTotal = monthExpenses.Sum(e => e.Amount);
        var recurringMonthTotal = monthExpenses.Where(e => e.IsRecurring).Sum(e => e.Amount);
        var prevMonthSamePeriodTotal = prevMonthExpenses.Sum(e => e.Amount);

        var diff = monthTotal - prevMonthSamePeriodTotal;
        decimal? comparisonPct = prevMonthSamePeriodTotal > 0
            ? decimal.Round((diff / prevMonthSamePeriodTotal) * 100m, 1)
            : null;

        var monthBudgets = await _context.MonthlyBudgets
            .AsNoTracking()
            .Where(b => b.BudgetYear == (short)targetDate.Year && b.BudgetMonth == (byte)targetDate.Month)
            .ToListAsync(ct);

        var categoryBudgetMap = monthBudgets
            .Where(b => b.CategoryId.HasValue)
            .ToDictionary(b => b.CategoryId!.Value, b => b.LimitAmount);

        var breakdown = monthExpenses
            .GroupBy(e => new { e.CategoryId, e.Category.Name, e.Category.ColorHex })
            .Select(g =>
            {
                var catTotal = g.Sum(x => x.Amount);
                var pct = monthTotal > 0 ? decimal.Round((catTotal / monthTotal) * 100m, 1) : 0m;
                categoryBudgetMap.TryGetValue(g.Key.CategoryId, out var catLimit);
                decimal? catLimitNullable = catLimit > 0 ? catLimit : null;
                decimal? catUsage = (catLimitNullable.HasValue && catLimitNullable.Value > 0)
                    ? decimal.Round((catTotal / catLimitNullable.Value) * 100m, 1)
                    : null;

                return new CategoryBreakdownItem(
                    g.Key.CategoryId,
                    g.Key.Name,
                    g.Key.ColorHex,
                    catTotal,
                    pct,
                    catLimitNullable,
                    catUsage
                );
            })
            .OrderByDescending(x => x.TotalAmount)
            .ToList();

        var overallBudget = monthBudgets.FirstOrDefault(b => b.CategoryId == null);

        decimal? limit = overallBudget?.LimitAmount;
        decimal? remaining = limit.HasValue ? limit.Value - monthTotal : null;
        decimal? usagePct = (limit.HasValue && limit.Value > 0)
            ? decimal.Round((monthTotal / limit.Value) * 100m, 1)
            : null;

        var budgetStatus = new BudgetStatusDto(
            targetDate.Year,
            targetDate.Month,
            limit,
            monthTotal,
            remaining,
            usagePct
        );

        return new ExpenseSummaryDto(
            targetDate,
            dayTotal,
            weekStart,
            weekEnd,
            weekTotal,
            targetDate.Year,
            targetDate.Month,
            monthTotal,
            prevMonthSamePeriodTotal,
            diff,
            comparisonPct,
            recurringMonthTotal,
            budgetStatus,
            breakdown
        );
    }

    public async Task<BudgetStatusDto> UpsertMonthlyBudgetAsync(UpsertMonthlyBudgetRequest request, CancellationToken ct = default)
    {
        if (request.LimitAmount <= 0)
            throw new ArgumentException("Bütçe limiti 0'dan büyük olmalıdır.");

        var existing = await _context.MonthlyBudgets
            .FirstOrDefaultAsync(b =>
                b.BudgetYear == (short)request.Year &&
                b.BudgetMonth == (byte)request.Month &&
                b.CategoryId == request.CategoryId, ct);

        if (existing is null)
        {
            existing = new MonthlyBudget
            {
                BudgetYear = (short)request.Year,
                BudgetMonth = (byte)request.Month,
                CategoryId = request.CategoryId,
                LimitAmount = decimal.Round(request.LimitAmount, 2),
                CreatedAt = DateTime.Now
            };
            _context.MonthlyBudgets.Add(existing);
        }
        else
        {
            existing.LimitAmount = decimal.Round(request.LimitAmount, 2);
            existing.UpdatedAt = DateTime.Now;
        }

        await _context.SaveChangesAsync(ct);

        var monthStart = new DateOnly(request.Year, request.Month, 1);
        var monthEnd = monthStart.AddMonths(1).AddDays(-1);
        var spent = await _context.Expenses
            .Where(e => e.ExpenseDate >= monthStart && e.ExpenseDate <= monthEnd &&
                        (!request.CategoryId.HasValue || e.CategoryId == request.CategoryId.Value))
            .SumAsync(e => e.Amount, ct);

        var remaining = existing.LimitAmount - spent;
        var usagePct = decimal.Round((spent / existing.LimitAmount) * 100m, 1);

        return new BudgetStatusDto(request.Year, request.Month, existing.LimitAmount, spent, remaining, usagePct);
    }

    public async Task<List<RecurringPatternDto>> ScanAndGetRecurringPatternsAsync(CancellationToken ct = default)
    {
        var candidates = await _context.Expenses
            .AsNoTracking()
            .Include(e => e.Category)
            .Where(e => !e.IsRecurring && !e.IsRecurringDismissed)
            .OrderBy(e => e.CategoryId)
            .ThenBy(e => e.ExpenseDate)
            .ToListAsync(ct);

        var existingPatterns = await _context.RecurringPatterns.ToListAsync(ct);

        foreach (var group in candidates.GroupBy(e => e.CategoryId))
        {
            var items = group.OrderBy(x => x.ExpenseDate).ToList();
            if (items.Count < 2) continue;

            for (int i = 0; i < items.Count - 1; i++)
            {
                for (int j = i + 1; j < items.Count; j++)
                {
                    var a = items[i];
                    var b = items[j];
                    int dayDiff = b.ExpenseDate.DayNumber - a.ExpenseDate.DayNumber;

                    bool isWeekly = dayDiff is >= 6 and <= 8;
                    bool isMonthly = dayDiff is >= 26 and <= 33;
                    if (!isWeekly && !isMonthly) continue;

                    var avg = (a.Amount + b.Amount) / 2m;
                    var amountDiffRatio = Math.Abs(a.Amount - b.Amount) / avg;
                    if (amountDiffRatio > 0.15m) continue;

                    var alreadyTracked = existingPatterns.Any(p =>
                        p.CategoryId == group.Key &&
                        Math.Abs(p.IntervalDays - dayDiff) <= 2 &&
                        Math.Abs(p.AverageAmount - avg) / avg <= 0.15m);

                    if (!alreadyTracked)
                    {
                        var pattern = new RecurringPattern
                        {
                            CategoryId = group.Key,
                            SampleNote = b.Note ?? a.Note,
                            AverageAmount = decimal.Round(avg, 2),
                            IntervalDays = dayDiff,
                            OccurrenceCount = 2,
                            LastMatchedDate = b.ExpenseDate,
                            Status = "Pending",
                            CreatedAt = DateTime.Now
                        };
                        _context.RecurringPatterns.Add(pattern);
                        existingPatterns.Add(pattern);
                    }
                }
            }
        }

        await _context.SaveChangesAsync(ct);

        return await _context.RecurringPatterns
            .AsNoTracking()
            .Include(p => p.Category)
            .Where(p => p.Status == "Pending")
            .OrderByDescending(p => p.LastMatchedDate)
            .Select(p => new RecurringPatternDto(
                p.Id,
                p.CategoryId,
                p.Category.Name,
                p.SampleNote,
                p.AverageAmount,
                p.IntervalDays,
                p.OccurrenceCount,
                p.LastMatchedDate,
                p.Status
            ))
            .ToListAsync(ct);
    }

    public async Task<bool> ConfirmRecurringPatternAsync(int patternId, CancellationToken ct = default)
    {
        var pattern = await _context.RecurringPatterns.FirstOrDefaultAsync(p => p.Id == patternId, ct);
        if (pattern is null) return false;

        pattern.Status = "Confirmed";
        pattern.UpdatedAt = DateTime.Now;

        var minAmount = pattern.AverageAmount * 0.85m;
        var maxAmount = pattern.AverageAmount * 1.15m;

        var matchingExpenses = await _context.Expenses
            .Where(e => e.CategoryId == pattern.CategoryId &&
                        e.Amount >= minAmount &&
                        e.Amount <= maxAmount)
            .ToListAsync(ct);

        foreach (var exp in matchingExpenses)
        {
            exp.IsRecurring = true;
            exp.IsRecurringDismissed = false;
            exp.UpdatedAt = DateTime.Now;
        }

        await _context.SaveChangesAsync(ct);
        return true;
    }

    public async Task<bool> DismissRecurringPatternAsync(int patternId, CancellationToken ct = default)
    {
        var pattern = await _context.RecurringPatterns.FirstOrDefaultAsync(p => p.Id == patternId, ct);
        if (pattern is null) return false;

        pattern.Status = "Dismissed";
        pattern.UpdatedAt = DateTime.Now;

        var minAmount = pattern.AverageAmount * 0.85m;
        var maxAmount = pattern.AverageAmount * 1.15m;

        var matchingExpenses = await _context.Expenses
            .Where(e => e.CategoryId == pattern.CategoryId &&
                        e.Amount >= minAmount &&
                        e.Amount <= maxAmount &&
                        !e.IsRecurring)
            .ToListAsync(ct);

        foreach (var exp in matchingExpenses)
        {
            exp.IsRecurringDismissed = true;
            exp.UpdatedAt = DateTime.Now;
        }

        await _context.SaveChangesAsync(ct);
        return true;
    }
}
