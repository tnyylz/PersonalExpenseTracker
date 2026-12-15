import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FolderPlus,
  Pencil,
  Plus,
  Repeat,
  RotateCcw,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { apiClient } from "./api/client";
import type { CategoryDto, ExpenseDto, ExpenseSummaryDto, RecurringPatternDto } from "./types/expense";

const COLOR_PRESETS = ["#0f766e", "#0284c7", "#d97706", "#e11d48", "#4f46e5", "#475569"];

function getLocalDateIso(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function shiftDateIso(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return getLocalDateIso(dt);
}

function getMonthBounds(isoDate: string): { start: string; end: string; daysInMonth: number } {
  const [y, m] = isoDate.split("-").map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const mm = String(m).padStart(2, "0");
  return {
    start: `${y}-${mm}-01`,
    end: `${y}-${mm}-${String(daysInMonth).padStart(2, "0")}`,
    daysInMonth,
  };
}

function formatTry(value: number): string {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    maximumFractionDigits: 2,
  }).format(value);
}

function downloadFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function App() {
  const todayIso = useMemo(() => getLocalDateIso(), []);
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);

  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [dayExpenses, setDayExpenses] = useState<ExpenseDto[]>([]);
  const [monthExpenses, setMonthExpenses] = useState<ExpenseDto[]>([]);
  const [filteredExpenses, setFilteredExpenses] = useState<ExpenseDto[]>([]);
  const [summary, setSummary] = useState<ExpenseSummaryDto | null>(null);
  const [patterns, setPatterns] = useState<RecurringPatternDto[]>([]);

  // Hızlı ekleme formu
  const [amountInput, setAmountInput] = useState<string>("");
  const [categoryIdInput, setCategoryIdInput] = useState<number>(0);
  const [dateInput, setDateInput] = useState<string>(todayIso);
  const [noteInput, setNoteInput] = useState<string>("");
  const [isRecurringInput, setIsRecurringInput] = useState<boolean>(false);

  // Yeni kategori formu
  const [newCategoryName, setNewCategoryName] = useState<string>("");
  const [newCategoryColor, setNewCategoryColor] = useState<string>(COLOR_PRESETS[0]);
  const [creatingCategory, setCreatingCategory] = useState<boolean>(false);

  // Arama & filtreleme (tüm harcamalar)
  const initialBounds = useMemo(() => getMonthBounds(todayIso), [todayIso]);
  const [filterStartDate, setFilterStartDate] = useState<string>(initialBounds.start);
  const [filterEndDate, setFilterEndDate] = useState<string>(initialBounds.end);
  const [filterCategoryId, setFilterCategoryId] = useState<number>(0);
  const [filterSearch, setFilterSearch] = useState<string>("");
  const [showFilteredList, setShowFilteredList] = useState<boolean>(false);

  // Satır içi düzenleme
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editAmount, setEditAmount] = useState<string>("");
  const [editCategoryId, setEditCategoryId] = useState<number>(0);
  const [editDate, setEditDate] = useState<string>("");
  const [editNote, setEditNote] = useState<string>("");
  const [editRecurring, setEditRecurring] = useState<boolean>(false);

  // Bütçe düzenleme (genel veya kategori bazlı)
  const [budgetTargetCategoryId, setBudgetTargetCategoryId] = useState<string>("overall");
  const [budgetInput, setBudgetInput] = useState<string>("");
  const [savingBudget, setSavingBudget] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadFilteredExpenses = useCallback(async () => {
    try {
      const list = await apiClient.getExpenses({
        startDate: filterStartDate || undefined,
        endDate: filterEndDate || undefined,
        categoryId: filterCategoryId || undefined,
        search: filterSearch.trim() || undefined,
      });
      setFilteredExpenses(list);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Filtrelenmiş kayıtlar alınamadı.");
    }
  }, [filterStartDate, filterEndDate, filterCategoryId, filterSearch]);

  const loadAll = useCallback(async (targetDate: string) => {
    setErrorMsg(null);
    const bounds = getMonthBounds(targetDate);
    try {
      const [cats, expensesForDay, expensesForMonth, summaryData, patternList] = await Promise.all([
        apiClient.getCategories(),
        apiClient.getExpenses({ date: targetDate }),
        apiClient.getExpenses({ startDate: bounds.start, endDate: bounds.end }),
        apiClient.getSummary(targetDate),
        apiClient.getRecurringPatterns(),
      ]);

      setCategories(cats);
      setDayExpenses(expensesForDay);
      setMonthExpenses(expensesForMonth);
      setSummary(summaryData);
      setPatterns(patternList);

      setCategoryIdInput((prev) => {
        if (prev && cats.some((c) => c.id === prev)) return prev;
        return cats[0]?.id ?? 0;
      });

      if (budgetTargetCategoryId === "overall") {
        setBudgetInput(
          summaryData.budgetStatus.overallLimit != null
            ? String(summaryData.budgetStatus.overallLimit)
            : ""
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Veriler yüklenemedi.");
    } finally {
      setLoading(false);
    }
  }, [budgetTargetCategoryId]);

  useEffect(() => {
    setDateInput(selectedDate);
    const bounds = getMonthBounds(selectedDate);
    setFilterStartDate(bounds.start);
    setFilterEndDate(bounds.end);
    loadAll(selectedDate);
  }, [selectedDate, loadAll]);

  useEffect(() => {
    if (showFilteredList) {
      loadFilteredExpenses();
    }
  }, [showFilteredList, loadFilteredExpenses]);

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amountInput.replace(",", "."));
    if (!numericAmount || numericAmount <= 0) {
      setErrorMsg("Lütfen 0'dan büyük geçerli bir tutar gir.");
      return;
    }
    if (!categoryIdInput) {
      setErrorMsg("Lütfen bir kategori seç.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      await apiClient.createExpense({
        amount: numericAmount,
        categoryId: categoryIdInput,
        expenseDate: dateInput,
        note: noteInput.trim() || null,
        isRecurring: isRecurringInput,
      });
      setAmountInput("");
      setNoteInput("");
      setIsRecurringInput(false);
      await loadAll(selectedDate);
      if (showFilteredList) await loadFilteredExpenses();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Harcama kaydedilemedi.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) {
      setErrorMsg("Yeni kategori için bir ad gir.");
      return;
    }

    setCreatingCategory(true);
    setErrorMsg(null);
    try {
      const created = await apiClient.createCategory({
        name: newCategoryName.trim(),
        colorHex: newCategoryColor,
      });
      setNewCategoryName("");
      setCategoryIdInput(created.id);
      await loadAll(selectedDate);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Kategori eklenemedi.");
    } finally {
      setCreatingCategory(false);
    }
  };

  const startEditing = (exp: ExpenseDto) => {
    setEditingId(exp.id);
    setEditAmount(String(exp.amount));
    setEditCategoryId(exp.categoryId);
    setEditDate(exp.expenseDate);
    setEditNote(exp.note ?? "");
    setEditRecurring(exp.isRecurring);
  };

  const cancelEditing = () => {
    setEditingId(null);
  };

  const handleSaveEdit = async (id: number) => {
    const numericAmount = Number(editAmount.replace(",", "."));
    if (!numericAmount || numericAmount <= 0) {
      setErrorMsg("Tutar 0'dan büyük olmalıdır.");
      return;
    }

    setErrorMsg(null);
    try {
      await apiClient.updateExpense(id, {
        amount: numericAmount,
        categoryId: editCategoryId,
        expenseDate: editDate,
        note: editNote.trim() || null,
        isRecurring: editRecurring,
      });
      setEditingId(null);
      await loadAll(selectedDate);
      if (showFilteredList) await loadFilteredExpenses();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Güncelleme başarısız oldu.");
    }
  };

  const handleDeleteExpense = async (id: number) => {
    setErrorMsg(null);
    try {
      await apiClient.deleteExpense(id);
      await loadAll(selectedDate);
      if (showFilteredList) await loadFilteredExpenses();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Silme işlemi başarısız oldu.");
    }
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary) return;
    const numericLimit = Number(budgetInput.replace(",", "."));
    if (!numericLimit || numericLimit <= 0) {
      setErrorMsg("Geçerli bir bütçe limiti gir.");
      return;
    }

    const catId =
      budgetTargetCategoryId === "overall" ? null : Number(budgetTargetCategoryId);

    setSavingBudget(true);
    setErrorMsg(null);
    try {
      await apiClient.upsertBudget({
        year: summary.monthYear,
        month: summary.monthNumber,
        categoryId: catId,
        limitAmount: numericLimit,
      });
      await loadAll(selectedDate);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Bütçe güncellenemedi.");
    } finally {
      setSavingBudget(false);
    }
  };

  const handlePatternAction = async (id: number, action: "confirm" | "dismiss") => {
    setErrorMsg(null);
    try {
      if (action === "confirm") {
        await apiClient.confirmRecurringPattern(id);
      } else {
        await apiClient.dismissRecurringPattern(id);
      }
      await loadAll(selectedDate);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "İşlem tamamlanamadı.");
    }
  };

  const handleExport = async (format: "json" | "csv") => {
    try {
      const all = await apiClient.getExpenses();
      if (format === "json") {
        downloadFile(
          `harcamalar-${selectedDate}.json`,
          JSON.stringify(all, null, 2),
          "application/json;charset=utf-8"
        );
      } else {
        const headers = ["Id", "Tarih", "Kategori", "Tutar", "ParaBirimi", "Sabit", "Not"];
        const rows = all.map((r) => [
          r.id,
          r.expenseDate,
          `"${(r.categoryName || "").replace(/"/g, '""')}"`,
          r.amount,
          r.currencyCode,
          r.isRecurring ? "Evet" : "Hayir",
          `"${(r.note || "").replace(/"/g, '""')}"`,
        ]);
        const csv = [headers.join(";"), ...rows.map((row) => row.join(";"))].join("\n");
        downloadFile(
          `harcamalar-${selectedDate}.csv`,
          "\uFEFF" + csv,
          "text/csv;charset=utf-8"
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Dışa aktarma başarısız oldu.");
    }
  };

  // Ay içi günlük harcama serisi
  const dailySeries = useMemo(() => {
    const { daysInMonth } = getMonthBounds(selectedDate);
    const map = new Map<number, number>();
    for (const exp of monthExpenses) {
      const dayNum = Number(exp.expenseDate.split("-")[2]);
      map.set(dayNum, (map.get(dayNum) ?? 0) + exp.amount);
    }
    const maxVal = Math.max(1, ...Array.from(map.values()));
    return Array.from({ length: daysInMonth }, (_, idx) => {
      const day = idx + 1;
      const total = map.get(day) ?? 0;
      const pct = Math.round((total / maxVal) * 100);
      const iso = `${selectedDate.slice(0, 8)}${String(day).padStart(2, "0")}`;
      return { day, total, pct, iso };
    });
  }, [monthExpenses, selectedDate]);

  const usagePct = summary?.budgetStatus.usagePercentage ?? 0;
  const isOverBudget = usagePct > 100;

  const renderExpenseRow = (exp: ExpenseDto) => {
    const isEditing = editingId === exp.id;
    return (
      <li key={exp.id} className="py-3 first:pt-0 last:pb-0">
        {isEditing ? (
          <div className="grid grid-cols-1 gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-12">
            <input
              type="number"
              step="0.01"
              value={editAmount}
              onChange={(e) => setEditAmount(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm tabular-nums sm:col-span-2"
            />
            <select
              value={editCategoryId}
              onChange={(e) => setEditCategoryId(Number(e.target.value))}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm sm:col-span-3"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={editDate}
              onChange={(e) => setEditDate(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs sm:col-span-2"
            />
            <input
              type="text"
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
              placeholder="Not"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm sm:col-span-3"
            />
            <div className="flex items-center justify-end gap-1.5 sm:col-span-2">
              <button
                type="button"
                onClick={() => handleSaveEdit(exp.id)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white hover:bg-teal-800"
                title="Kaydet"
              >
                <Check className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={cancelEditing}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                title="İptal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: exp.categoryColorHex || "#0f766e",
                  }}
                />
                <span className="text-sm font-medium text-slate-800">
                  {exp.categoryName}
                </span>
                <span className="text-xs text-slate-400">{exp.expenseDate}</span>
                {exp.isRecurring && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    <Repeat className="h-3 w-3" />
                    Sabit
                  </span>
                )}
              </div>
              {exp.note && (
                <p className="mt-0.5 truncate pl-4.5 text-xs text-slate-500">
                  {exp.note}
                </p>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold tabular-nums text-slate-900">
                {formatTry(exp.amount)}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => startEditing(exp)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                  title="Düzenle"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteExpense(exp.id)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-rose-700"
                  title="Sil"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </li>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Üst Başlık ve Tarih Gezinme */}
        <header className="mb-6 flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-200/70">
              <Wallet className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                Kişisel Harcama Takibi
              </h1>
              <p className="text-xs text-slate-500">
                Yerel bütçe, kategori limitleri, dönemsel özetler ve sabit harcama analizi
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftDateIso(d, -1))}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
              title="Önceki Gün"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <label className="relative inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-sm font-medium text-slate-700">
              <Calendar className="h-4 w-4 text-teal-700" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                className="bg-transparent text-sm font-medium text-slate-800 focus:outline-none"
              />
            </label>

            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftDateIso(d, 1))}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
              title="Sonraki Gün"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            {selectedDate !== todayIso && (
              <button
                type="button"
                onClick={() => setSelectedDate(todayIso)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800 transition hover:bg-teal-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Bugün
              </button>
            )}

            <div className="ml-1 flex items-center gap-1.5 border-l border-slate-200 pl-2">
              <button
                type="button"
                onClick={() => handleExport("csv")}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
              <button
                type="button"
                onClick={() => handleExport("json")}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                JSON
              </button>
            </div>
          </div>
        </header>

        {errorMsg && (
          <div className="mb-5 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="rounded-md p-1 hover:bg-rose-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Özet Kartları */}
        <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-slate-500">
              Seçili Gün ({selectedDate})
            </p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-900">
              {summary ? formatTry(summary.selectedDayTotal) : "—"}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {dayExpenses.length} kayıt bulundu
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-slate-500">Bu Hafta</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-900">
              {summary ? formatTry(summary.weekTotal) : "—"}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {summary ? `${summary.weekStartDate} – ${summary.weekEndDate}` : ""}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-slate-500">Bu Ay Toplam</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-900">
              {summary ? formatTry(summary.monthTotal) : "—"}
            </p>
            {summary && (
              <div className="mt-1.5 flex items-center gap-1.5 text-xs">
                {summary.monthComparisonDifference > 0 ? (
                  <span className="inline-flex items-center gap-0.5 font-medium text-amber-700">
                    <TrendingUp className="h-3.5 w-3.5" />
                    +{formatTry(summary.monthComparisonDifference)}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-0.5 font-medium text-teal-700">
                    <TrendingDown className="h-3.5 w-3.5" />
                    {formatTry(summary.monthComparisonDifference)}
                  </span>
                )}
                <span className="text-slate-400">
                  geçen ay aynı güne göre
                  {summary.monthComparisonPercentage != null
                    ? ` (${summary.monthComparisonPercentage > 0 ? "+" : ""}${summary.monthComparisonPercentage}%)`
                    : ""}
                </span>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">Aylık Bütçe Durumu</p>
              <span className="text-xs font-medium tabular-nums text-slate-600">
                {summary?.budgetStatus.overallLimit ? `${usagePct}%` : "Limit yok"}
              </span>
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-900">
              {summary?.budgetStatus.remainingAmount != null
                ? formatTry(summary.budgetStatus.remainingAmount)
                : summary
                  ? formatTry(summary.recurringMonthTotal)
                  : "—"}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {summary?.budgetStatus.overallLimit != null
                ? `Kalan / Limit: ${formatTry(summary.budgetStatus.overallLimit)}`
                : `Sabit harcamalar: ${summary ? formatTry(summary.recurringMonthTotal) : "₺0,00"}`}
            </p>
            {summary?.budgetStatus.overallLimit != null && (
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    isOverBudget ? "bg-rose-500" : "bg-teal-600"
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, usagePct))}%` }}
                />
              </div>
            )}
          </div>
        </section>

        {/* Ay İçi Günlük Harcama Grafiği */}
        <section className="mb-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-teal-700" />
              <h2 className="text-sm font-semibold text-slate-800">
                Ay İçi Günlük Harcama Dağılımı ({selectedDate.slice(0, 7)})
              </h2>
            </div>
            <span className="text-xs text-slate-400">
              Güne tıklayarak o günün detayına geçebilirsin
            </span>
          </div>

          <div className="flex h-28 items-end gap-1 pt-2">
            {dailySeries.map((d) => {
              const isSelected = d.iso === selectedDate;
              return (
                <button
                  key={d.day}
                  type="button"
                  onClick={() => setSelectedDate(d.iso)}
                  title={`${d.iso}: ${formatTry(d.total)}`}
                  className="group flex h-full flex-1 flex-col items-center justify-end gap-1"
                >
                  <div className="flex h-20 w-full items-end justify-center">
                    <div
                      className={`w-full max-w-[14px] rounded-t-md transition-all ${
                        isSelected
                          ? "bg-teal-700"
                          : d.total > 0
                            ? "bg-teal-200 group-hover:bg-teal-500"
                            : "bg-slate-100"
                      }`}
                      style={{ height: d.total > 0 ? `${Math.max(10, d.pct)}%` : "4px" }}
                    />
                  </div>
                  <span
                    className={`text-[10px] tabular-nums ${
                      isSelected ? "font-semibold text-teal-800" : "text-slate-400"
                    }`}
                  >
                    {d.day}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Ana Çalışma Alanı */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Sol Kolon: Hızlı Harcama Ekleme + Günlük Liste + Arama/Filtreleme */}
          <div className="space-y-6 lg:col-span-7">
            <form
              onSubmit={handleCreateExpense}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
            >
              <h2 className="mb-4 text-sm font-semibold text-slate-800">
                Hızlı Harcama Ekle
              </h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Tutar (TRY)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="0,00"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Kategori
                  </label>
                  <select
                    value={categoryIdInput}
                    onChange={(e) => setCategoryIdInput(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Tarih
                  </label>
                  <input
                    type="date"
                    value={dateInput}
                    onChange={(e) => setDateInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
                <input
                  type="text"
                  placeholder="Kısa not (ör. Market, kahve, fatura...)"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                />

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 select-none">
                  <input
                    type="checkbox"
                    checked={isRecurringInput}
                    onChange={(e) => setIsRecurringInput(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                  />
                  Sabit harcama
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-teal-800 disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" />
                  Ekle
                </button>
              </div>
            </form>

            {/* Seçili Gün Harcama Listesi */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-800">
                  {selectedDate} Tarihli Harcamalar
                </h2>
                <span className="text-xs font-medium tabular-nums text-slate-500">
                  Toplam: {summary ? formatTry(summary.selectedDayTotal) : "₺0,00"}
                </span>
              </div>

              {loading ? (
                <p className="py-8 text-center text-sm text-slate-400">Yükleniyor...</p>
              ) : dayExpenses.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-400">
                  Bu tarih için henüz harcama kaydı bulunmuyor.
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">{dayExpenses.map(renderExpenseRow)}</ul>
              )}
            </div>

            {/* Tüm Harcamalar Arama & Filtreleme */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Search className="h-4 w-4 text-slate-500" />
                  <h2 className="text-sm font-semibold text-slate-800">
                    Tüm Harcamalarda Ara ve Filtrele
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFilteredList((v) => !v)}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  {showFilteredList ? "Listeyi Gizle" : "Listeyi Göster"}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4">
                <input
                  type="text"
                  placeholder="Not veya kategori ara..."
                  value={filterSearch}
                  onChange={(e) => setFilterSearch(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none sm:col-span-2"
                />
                <select
                  value={filterCategoryId}
                  onChange={(e) => setFilterCategoryId(Number(e.target.value))}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none sm:col-span-2"
                >
                  <option value={0}>Tüm Kategoriler</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={filterStartDate}
                  onChange={(e) => setFilterStartDate(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 px-2.5 py-1.5 text-xs text-slate-900 sm:col-span-2"
                />
                <input
                  type="date"
                  value={filterEndDate}
                  onChange={(e) => setFilterEndDate(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 px-2.5 py-1.5 text-xs text-slate-900 sm:col-span-2"
                />
              </div>

              <div className="mt-3 flex items-center justify-between">
                <span className="text-xs text-slate-400">
                  {showFilteredList
                    ? `${filteredExpenses.length} kayıt • Toplam ${formatTry(
                        filteredExpenses.reduce((acc, x) => acc + x.amount, 0)
                      )}`
                    : "Aralık ve kriterlere göre geçmiş harcamaları listele"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowFilteredList(true);
                    loadFilteredExpenses();
                  }}
                  className="rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                >
                  Filtrele
                </button>
              </div>

              {showFilteredList && (
                <div className="mt-4 border-t border-slate-100 pt-3">
                  {filteredExpenses.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-400">
                      Kriterlere uygun kayıt bulunamadı.
                    </p>
                  ) : (
                    <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto pr-1">
                      {filteredExpenses.map(renderExpenseRow)}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Sağ Kolon: Yeni Kategori + Kategori Kırılımı & Bütçe + Bütçe Ayarı + Sabit Öneriler */}
          <div className="space-y-6 lg:col-span-5">
            {/* Yeni Kategori Ekle */}
            <form
              onSubmit={handleCreateCategory}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
            >
              <div className="mb-3 flex items-center gap-2">
                <FolderPlus className="h-4 w-4 text-teal-700" />
                <h2 className="text-sm font-semibold text-slate-800">Yeni Kategori Ekle</h2>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Örn. Evcil Hayvan, Hobi..."
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={creatingCategory}
                  className="rounded-xl bg-teal-700 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-teal-800 disabled:opacity-60"
                >
                  Ekle
                </button>
              </div>

              <div className="mt-2.5 flex items-center gap-2">
                <span className="text-xs text-slate-500">Renk:</span>
                {COLOR_PRESETS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setNewCategoryColor(hex)}
                    className={`h-5 w-5 rounded-full transition ${
                      newCategoryColor === hex ? "ring-2 ring-slate-900 ring-offset-2" : ""
                    }`}
                    style={{ backgroundColor: hex }}
                    title={hex}
                  />
                ))}
              </div>
            </form>

            {/* Kategori Kırılımı ve Kategori Bütçe Çubukları */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <h2 className="mb-4 text-sm font-semibold text-slate-800">
                Ay İçi Kategori Kırılımı
              </h2>
              {!summary || summary.categoryBreakdown.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-400">
                  Seçili ayda kategori kırılımı gösterecek kayıt yok.
                </p>
              ) : (
                <div className="space-y-4">
                  {summary.categoryBreakdown.map((item) => (
                    <div key={item.categoryId}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700">
                          {item.categoryName}
                        </span>
                        <span className="tabular-nums text-slate-500">
                          {formatTry(item.totalAmount)} ({item.percentageOfMonth}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, item.percentageOfMonth)}%`,
                            backgroundColor: item.colorHex || "#0f766e",
                          }}
                        />
                      </div>
                      {item.budgetLimit != null && (
                        <p className="mt-1 text-[11px] tabular-nums text-slate-400">
                          Kategori bütçesi: {formatTry(item.totalAmount)} / {formatTry(item.budgetLimit)}
                          {item.budgetUsagePercentage != null ? ` (${item.budgetUsagePercentage}%)` : ""}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Aylık Bütçe Hedefi (Genel veya Kategori Bazlı) */}
            <form
              onSubmit={handleSaveBudget}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
            >
              <h2 className="mb-2 text-sm font-semibold text-slate-800">
                Aylık Bütçe Limiti
              </h2>
              <p className="mb-3 text-xs text-slate-500">
                {summary
                  ? `${summary.monthYear}/${String(summary.monthNumber).padStart(2, "0")} dönemi için genel veya kategori bazlı limit belirle.`
                  : "Dönem harcama hedefi belirle."}
              </p>

              <div className="mb-2.5">
                <select
                  value={budgetTargetCategoryId}
                  onChange={(e) => {
                    const val = e.target.value;
                    setBudgetTargetCategoryId(val);
                    if (val === "overall") {
                      setBudgetInput(
                        summary?.budgetStatus.overallLimit != null
                          ? String(summary.budgetStatus.overallLimit)
                          : ""
                      );
                    } else {
                      const found = summary?.categoryBreakdown.find(
                        (c) => c.categoryId === Number(val)
                      );
                      setBudgetInput(found?.budgetLimit != null ? String(found.budgetLimit) : "");
                    }
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-teal-600 focus:bg-white focus:outline-none"
                >
                  <option value="overall">Genel Aylık Bütçe</option>
                  {categories.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      Kategori: {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  placeholder="Örn. 25000"
                  value={budgetInput}
                  onChange={(e) => setBudgetInput(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={savingBudget}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60"
                >
                  Kaydet
                </button>
              </div>
            </form>

            {/* Sabit Harcama Desen Önerileri */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-800">
                  Tespit Edilen Sabit Harcamalar
                </h2>
                <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-800">
                  {patterns.length}
                </span>
              </div>

              {patterns.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Onay bekleyen yeni tekrarlayan harcama deseni bulunmuyor.
                </p>
              ) : (
                <div className="space-y-3">
                  {patterns.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-xl border border-slate-200/70 bg-slate-50/60 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-800">
                          {p.categoryName}
                        </span>
                        <span className="text-xs font-semibold tabular-nums text-slate-900">
                          ~{formatTry(p.averageAmount)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        Yaklaşık {p.intervalDays} günde bir
                        {p.sampleNote ? ` • "${p.sampleNote}"` : ""}
                      </p>
                      <div className="mt-2.5 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handlePatternAction(p.id, "confirm")}
                          className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-teal-800"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Sabit Yap
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePatternAction(p.id, "dismiss")}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                        >
                          <X className="h-3.5 w-3.5" />
                          Yoksay
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;


