export interface CategoryDto {
  id: number;
  name: string;
  colorHex: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface CreateCategoryRequest {
  name: string;
  colorHex: string | null;
}

export interface ExpenseDto {
  id: number;
  amount: number;
  currencyCode: string;
  categoryId: number;
  categoryName: string;
  categoryColorHex: string | null;
  expenseDate: string;
  note: string | null;
  isRecurring: boolean;
  isRecurringDismissed: boolean;
}

export interface CreateExpenseRequest {
  amount: number;
  categoryId: number;
  expenseDate: string;
  note: string | null;
  isRecurring: boolean;
}

export interface UpdateExpenseRequest extends CreateExpenseRequest {}

export interface CategoryBreakdownItem {
  categoryId: number;
  categoryName: string;
  colorHex: string | null;
  totalAmount: number;
  percentageOfMonth: number;
  budgetLimit: number | null;
  budgetUsagePercentage: number | null;
}

export interface BudgetStatusDto {
  year: number;
  month: number;
  overallLimit: number | null;
  spentAmount: number;
  remainingAmount: number | null;
  usagePercentage: number | null;
}

export interface ExpenseSummaryDto {
  selectedDate: string;
  selectedDayTotal: number;
  weekStartDate: string;
  weekEndDate: string;
  weekTotal: number;
  monthYear: number;
  monthNumber: number;
  monthTotal: number;
  previousMonthSamePeriodTotal: number;
  monthComparisonDifference: number;
  monthComparisonPercentage: number | null;
  recurringMonthTotal: number;
  budgetStatus: BudgetStatusDto;
  categoryBreakdown: CategoryBreakdownItem[];
}

export interface RecurringPatternDto {
  id: number;
  categoryId: number;
  categoryName: string;
  sampleNote: string | null;
  averageAmount: number;
  intervalDays: number;
  occurrenceCount: number;
  lastMatchedDate: string;
  status: string;
}

export interface UpsertMonthlyBudgetRequest {
  year: number;
  month: number;
  categoryId: number | null;
  limitAmount: number;
}
