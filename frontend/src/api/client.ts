import type {
  BudgetStatusDto,
  CategoryDto,
  CreateCategoryRequest,
  CreateExpenseRequest,
  ExpenseDto,
  ExpenseSummaryDto,
  RecurringPatternDto,
  UpdateExpenseRequest,
  UpsertMonthlyBudgetRequest,
} from "../types/expense";

const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, "") ||
  "http://localhost:5055";

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!res.ok) {
    let errorMessage = `İstek başarısız oldu (${res.status})`;
    try {
      const body = await res.json();
      if (body?.message) errorMessage = body.message;
    } catch {
      // JSON gövdesi yoksa varsayılan mesaj kalır
    }
    throw new Error(errorMessage);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}

export const apiClient = {
  getCategories: () => requestJson<CategoryDto[]>("/api/expenses/categories"),

  createCategory: (payload: CreateCategoryRequest) =>
    requestJson<CategoryDto>("/api/expenses/categories", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getExpenses: (params?: {
    date?: string;
    startDate?: string;
    endDate?: string;
    categoryId?: number;
    search?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.date) qs.set("date", params.date);
    if (params?.startDate) qs.set("startDate", params.startDate);
    if (params?.endDate) qs.set("endDate", params.endDate);
    if (params?.categoryId) qs.set("categoryId", String(params.categoryId));
    if (params?.search) qs.set("search", params.search);
    const query = qs.toString() ? `?${qs.toString()}` : "";
    return requestJson<ExpenseDto[]>(`/api/expenses${query}`);
  },

  createExpense: (payload: CreateExpenseRequest) =>
    requestJson<ExpenseDto>("/api/expenses", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateExpense: (id: number, payload: UpdateExpenseRequest) =>
    requestJson<ExpenseDto>(`/api/expenses/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  deleteExpense: (id: number) =>
    requestJson<void>(`/api/expenses/${id}`, {
      method: "DELETE",
    }),

  getSummary: (selectedDate?: string) => {
    const query = selectedDate ? `?selectedDate=${encodeURIComponent(selectedDate)}` : "";
    return requestJson<ExpenseSummaryDto>(`/api/insights/summary${query}`);
  },

  upsertBudget: (payload: UpsertMonthlyBudgetRequest) =>
    requestJson<BudgetStatusDto>("/api/insights/budgets", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  getRecurringPatterns: () =>
    requestJson<RecurringPatternDto[]>("/api/insights/recurring-patterns"),

  confirmRecurringPattern: (id: number) =>
    requestJson<void>(`/api/insights/recurring-patterns/${id}/confirm`, {
      method: "POST",
    }),

  dismissRecurringPattern: (id: number) =>
    requestJson<void>(`/api/insights/recurring-patterns/${id}/dismiss`, {
      method: "POST",
    }),
};


