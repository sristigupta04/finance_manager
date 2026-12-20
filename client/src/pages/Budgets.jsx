import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  History,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Tag,
  Target,
  Trash2,
  TrendingDown,
  TriangleAlert,
  Wallet,
  X,
} from "lucide-react";

import useExpense from "../hooks/useExpense";
import {
  createBudget,
  deleteBudget,
  getBudgets,
  updateBudget,
} from "../services/budget";
import { getCategories } from "../services/categoryService";
import { parseCalendarDate } from "../utils/dateOnly";
import ConfirmDialog from "../components/common/ConfirmDialog";

const BUILTIN_CATEGORIES = [
  "Food",
  "Groceries",
  "Transport",
  "Shopping",
  "Entertainment",
  "Health",
  "Education",
  "Bills",
  "Rent",
  "Travel",
  "Other",
];

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const pad = (value) => String(value).padStart(2, "0");

const toPaise = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number * 100) : 0;
};

const formatPaise = (paise) => {
  const value = (Number(paise) || 0) / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: Math.abs(value % 1) > 0.0001 ? 2 : 0,
  }).format(value);
};

const compactPaise = (paise) => {
  const value = (Number(paise) || 0) / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
};

const monthKeyOf = (year, month) => `${year}-${pad(Number(month))}`;
const currentMonthKey = () => {
  const now = new Date();
  return monthKeyOf(now.getFullYear(), now.getMonth() + 1);
};

const shiftMonthKey = (key, delta) => {
  const [year, month] = key.split("-").map(Number);
  const date = new Date(year, month - 1 + delta, 1);
  return monthKeyOf(date.getFullYear(), date.getMonth() + 1);
};

const monthLabel = (key) => {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
};

const shortMonthLabel = (key) => {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
  });
};

const getBudgetId = (budget) => budget?._id ?? budget?.id ?? null;

const getBudgetMonthKey = (budget) =>
  monthKeyOf(Number(budget?.year) || new Date().getFullYear(), Number(budget?.month) || 1);

const getCategoryName = (transaction) => {
  const category = transaction?.category;
  if (category && typeof category === "object") {
    return String(category.name || category.title || "Other").trim() || "Other";
  }
  return String(category || "Other").trim() || "Other";
};

const getTransactionMonthKey = (transaction) => {
  const date = parseCalendarDate(transaction?.date || transaction?.createdAt);
  if (!date) return null;
  return monthKeyOf(date.getFullYear(), date.getMonth() + 1);
};

const normalizeBudgets = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.budgets)) return response.budgets;
  if (Array.isArray(response?.data?.budgets)) return response.data.budgets;
  if (Array.isArray(response?.data)) return response.data;
  return [];
};

const getReturnedBudget = (response) => {
  const candidates = [
    response?.budget,
    response?.data?.budget,
    response?.data?.data?.budget,
    response?.data,
    response,
  ];
  return candidates.find(
    (item) =>
      item && typeof item === "object" && !Array.isArray(item) && getBudgetId(item)
  );
};

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.response?.data?.error || error?.message || fallback;

function getStatus(row) {
  if (row.pct > 100) {
    return {
      label: "Over budget",
      tone: "bg-rose-50 text-rose-600",
      bar: "bg-rose-500",
      text: "text-rose-600",
    };
  }
  if (row.pct >= 100) {
    return {
      label: "Limit reached",
      tone: "bg-amber-50 text-amber-700",
      bar: "bg-amber-500",
      text: "text-amber-700",
    };
  }
  if (row.pct >= 80) {
    return {
      label: "Close to limit",
      tone: "bg-amber-50 text-amber-700",
      bar: "bg-amber-500",
      text: "text-amber-700",
    };
  }
  return {
    label: "On track",
    tone: "bg-emerald-50 text-emerald-700",
    bar: "bg-emerald-600",
    text: "text-emerald-700",
  };
}

function SummaryCard({ label, value, description, icon: Icon, tone = "slate" }) {
  const tones = {
    slate: "bg-slate-100 text-slate-600",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    rose: "bg-rose-50 text-rose-600",
  };
  return (
    <article className="finora-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">
            {label}
          </p>
          <p className="mt-2 break-words text-[24px] font-extrabold leading-tight tracking-tight tabular-nums text-slate-900">
            {value}
          </p>
          <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
        </div>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
          <Icon size={19} strokeWidth={1.9} />
        </span>
      </div>
    </article>
  );
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload;
  if (!point) return null;
  return (
    <div className="finora-pop min-w-[180px] rounded-xl border border-slate-200 bg-white p-3.5 shadow-[0_18px_40px_-20px_rgba(8,27,31,0.35)]">
      <p className="text-xs font-bold text-slate-800">{label}</p>
      <div className="mt-2 space-y-1.5 text-xs">
        <div className="flex items-center justify-between gap-5">
          <span className="flex items-center gap-2 text-slate-500">
            <span className="h-2 w-2 rounded-full bg-slate-300" />
            Budget
          </span>
          <span className="font-bold tabular-nums text-slate-800">{formatPaise(point.budgetPaise)}</span>
        </div>
        <div className="flex items-center justify-between gap-5">
          <span className="flex items-center gap-2 text-slate-500">
            <span
              className={`h-2 w-2 rounded-full ${
                point.over ? "bg-rose-500" : "bg-emerald-600"
              }`}
            />
            Spent
          </span>
          <span
            className={`font-bold tabular-nums ${
              point.over ? "text-rose-600" : "text-slate-800"
            }`}
          >
            {formatPaise(point.spentPaise)}
          </span>
        </div>
        <div className="flex justify-between gap-5 border-t border-slate-100 pt-1.5 text-[11px] text-slate-500">
          <span>{point.over ? "Over by" : "Remaining"}</span>
          <span className={`font-semibold ${point.over ? "text-rose-600" : "text-emerald-700"}`}>
            {formatPaise(Math.abs(point.limitPaise - point.spentPaise))}
          </span>
        </div>
      </div>
    </div>
  );
}

const emptyForm = (monthKey) => {
  const [year, month] = monthKey.split("-").map(Number);
  return {
    category: "",
    limit: "",
    month: String(month),
    year: String(year),
  };
};

export default function Budgets() {
  const {
    transactions = [],
    fetchTransactions,
    loading: transactionsLoading,
  } = useExpense({ autoFetch: true });

  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey);
  const [budgets, setBudgets] = useState([]);
  const [customCategories, setCustomCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(() => emptyForm(currentMonthKey()));
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const requestRef = useRef(0);

  const loadBudgets = useCallback(async ({ silent = false } = {}) => {
    const requestId = ++requestRef.current;
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const response = await getBudgets();
      if (requestId !== requestRef.current) return;
      setBudgets(normalizeBudgets(response));
    } catch (err) {
      if (requestId !== requestRef.current) return;
      setError(getErrorMessage(err, "Unable to load budgets. Please try again."));
    } finally {
      if (requestId === requestRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    loadBudgets();
    getCategories()
      .then((list) => setCustomCategories(Array.isArray(list) ? list : []))
      .catch(() => {
        // Built-in categories still work when custom categories cannot load.
      });
    return () => {
      requestRef.current += 1;
    };
  }, [loadBudgets]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setNotice("");
    await Promise.allSettled([
      loadBudgets({ silent: true }),
      Promise.resolve(fetchTransactions()).catch(() => null),
    ]);
    setRefreshing(false);
  };

  // Group expense transactions by calendar month and category using integer paise.
  const expensesByMonth = useMemo(() => {
    const months = new Map();

    (Array.isArray(transactions) ? transactions : []).forEach((transaction) => {
      if (String(transaction?.type || "").toLowerCase() !== "expense") return;
      const key = getTransactionMonthKey(transaction);
      const paise = toPaise(transaction?.amount);
      if (!key || paise <= 0) return;

      if (!months.has(key)) {
        months.set(key, { totalPaise: 0, count: 0, byCategory: new Map() });
      }
      const bucket = months.get(key);
      bucket.totalPaise += paise;
      bucket.count += 1;

      const name = getCategoryName(transaction);
      const catKey = name.toLowerCase();
      const existing = bucket.byCategory.get(catKey);
      if (existing) existing.paise += paise;
      else bucket.byCategory.set(catKey, { name, paise });
    });

    return months;
  }, [transactions]);

  const allCategories = useMemo(() => {
    const names = [
      ...BUILTIN_CATEGORIES,
      ...customCategories
        .filter((category) => category.type !== "income")
        .map((category) => category.name)
        .filter(Boolean),
      ...budgets.map((budget) => budget.category).filter(Boolean),
    ];

    const byKey = new Map();
    names.forEach((name) => {
      const clean = String(name).trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!byKey.has(key)) byKey.set(key, clean);
    });
    return [...byKey.values()].sort((a, b) => a.localeCompare(b));
  }, [customCategories, budgets]);

  const selectedExpenses = expensesByMonth.get(selectedMonth) || {
    totalPaise: 0,
    count: 0,
    byCategory: new Map(),
  };

  const selectedBudgets = useMemo(
    () => budgets.filter((budget) => getBudgetMonthKey(budget) === selectedMonth),
    [budgets, selectedMonth]
  );

  const rows = useMemo(() => {
    return selectedBudgets
      .map((budget) => {
        const limitPaise = toPaise(budget.limit);
        const categoryKey = String(budget.category || "").trim().toLowerCase();
        const spentPaise = selectedExpenses.byCategory.get(categoryKey)?.paise || 0;
        const remainingPaise = limitPaise - spentPaise;
        const pct = limitPaise > 0 ? (spentPaise / limitPaise) * 100 : 0;

        return {
          budget,
          id: String(getBudgetId(budget)),
          category: budget.category || "Other",
          limitPaise,
          spentPaise,
          remainingPaise,
          pct,
        };
      })
      .sort((a, b) => b.pct - a.pct || b.spentPaise - a.spentPaise);
  }, [selectedBudgets, selectedExpenses]);

  const totals = useMemo(() => {
    const budgetedPaise = rows.reduce((sum, row) => sum + row.limitPaise, 0);
    const spentPaise = rows.reduce((sum, row) => sum + row.spentPaise, 0);
    const remainingPaise = budgetedPaise - spentPaise;
    const overCount = rows.filter((row) => row.pct > 100).length;
    const unbudgeted = [...selectedExpenses.byCategory.entries()]
      .filter(([key]) => !rows.some((row) => row.category.toLowerCase() === key))
      .map(([, value]) => value)
      .sort((a, b) => b.paise - a.paise);
    const unbudgetedPaise = unbudgeted.reduce((sum, item) => sum + item.paise, 0);

    return {
      budgetedPaise,
      spentPaise,
      remainingPaise,
      overCount,
      pct: budgetedPaise > 0 ? (spentPaise / budgetedPaise) * 100 : 0,
      unbudgeted,
      unbudgetedPaise,
    };
  }, [rows, selectedExpenses]);

  const chartData = useMemo(
    () =>
      [...rows]
        .sort((a, b) => b.limitPaise - a.limitPaise)
        .map((row) => ({
          name: row.category,
          budgetPaise: row.limitPaise,
          spentPaise: row.spentPaise,
          limitPaise: row.limitPaise,
          over: row.spentPaise > row.limitPaise,
        })),
    [rows]
  );

  // Month-by-month budget history computed from all budgets and transactions.
  const historyGroups = useMemo(() => {
    const groups = new Map();

    budgets.forEach((budget) => {
      const monthKey = getBudgetMonthKey(budget);
      if (!groups.has(monthKey)) {
        groups.set(monthKey, {
          monthKey,
          entries: [],
          budgetedPaise: 0,
          spentPaise: 0,
        });
      }
      const group = groups.get(monthKey);
      const limitPaise = toPaise(budget.limit);
      const spentPaise =
        expensesByMonth.get(monthKey)?.byCategory.get(String(budget.category || "").toLowerCase())
          ?.paise || 0;

      group.entries.push({ budget, limitPaise, spentPaise });
      group.budgetedPaise += limitPaise;
      group.spentPaise += spentPaise;
    });

    return [...groups.values()]
      .map((group) => ({
        ...group,
        count: group.entries.length,
        remainingPaise: group.budgetedPaise - group.spentPaise,
        pct: group.budgetedPaise > 0 ? (group.spentPaise / group.budgetedPaise) * 100 : 0,
      }))
      .sort((a, b) => b.monthKey.localeCompare(a.monthKey));
  }, [budgets, expensesByMonth]);

  const formMonthKey = monthKeyOf(form.year, form.month);
  const formCategories = useMemo(() => {
    const editingId = editing ? String(getBudgetId(editing)) : null;
    const used = new Set(
      budgets
        .filter(
          (budget) =>
            getBudgetMonthKey(budget) === formMonthKey &&
            String(getBudgetId(budget)) !== editingId
        )
        .map((budget) => String(budget.category || "").trim().toLowerCase())
    );

    return allCategories.filter((category) => {
      const key = category.toLowerCase();
      return !used.has(key) || key === String(form.category || "").trim().toLowerCase();
    });
  }, [allCategories, budgets, editing, formMonthKey, form.category]);

  const openCreate = () => {
    const [year, month] = selectedMonth.split("-").map(Number);
    const base = { ...emptyForm(selectedMonth) };
    const editingId = null;
    const used = new Set(
      budgets
        .filter(
          (budget) =>
            getBudgetMonthKey(budget) === selectedMonth &&
            String(getBudgetId(budget)) !== editingId
        )
        .map((budget) => String(budget.category || "").trim().toLowerCase())
    );
    const firstFree = allCategories.find((category) => !used.has(category.toLowerCase())) || "";
    setEditing(null);
    setForm({ ...base, category: firstFree, month: String(month), year: String(year) });
    setFormErrors({});
    setNotice("");
    setModalOpen(true);
  };

  const openEdit = (budget) => {
    setEditing(budget);
    setForm({
      category: budget.category || "",
      limit: String(budget.limit ?? ""),
      month: String(Number(budget.month) || 1),
      year: String(Number(budget.year) || new Date().getFullYear()),
    });
    setFormErrors({});
    setNotice("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditing(null);
    setFormErrors({});
  };

  useEffect(() => {
    if (!modalOpen) return undefined;
    const handleKey = (event) => {
      if (event.key === "Escape" && !saving) closeModal();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  });

  // Keep category valid when month/year or available categories change.
  useEffect(() => {
    if (!modalOpen || !formCategories.length) return;
    if (!formCategories.includes(form.category)) {
      setForm((current) => ({ ...current, category: formCategories[0] }));
    }
  }, [modalOpen, formCategories, form.category]);

  const updateForm = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFormErrors((current) => ({ ...current, [field]: "", form: "" }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    const errors = {};
    const category = form.category.trim();
    const limitNumber = Number(form.limit);
    const monthNumber = Number(form.month);
    const yearNumber = Number(form.year);
    const editingId = editing ? String(getBudgetId(editing)) : null;

    if (!category) errors.category = "Select a category for this budget.";
    if (form.limit.trim() === "" || !Number.isFinite(limitNumber) || limitNumber <= 0) {
      errors.limit = "Enter a budget limit greater than zero.";
    } else if (Math.round(limitNumber * 100) !== limitNumber * 100) {
      errors.limit = "Use no more than two decimal places.";
    } else if (limitNumber > 1000000000) {
      errors.limit = "Budget limit is too large.";
    }

    if (!Number.isInteger(monthNumber) || monthNumber < 1 || monthNumber > 12) {
      errors.month = "Select a valid month.";
    }
    if (!Number.isInteger(yearNumber) || yearNumber < 2000 || yearNumber > 2100) {
      errors.year = "Enter a valid year between 2000 and 2100.";
    }

    if (!errors.category && !errors.month && !errors.year) {
      const targetKey = monthKeyOf(yearNumber, monthNumber);
      const duplicate = budgets.some(
        (budget) =>
          String(getBudgetId(budget)) !== editingId &&
          getBudgetMonthKey(budget) === targetKey &&
          String(budget.category || "").trim().toLowerCase() === category.toLowerCase()
      );
      if (duplicate) {
        errors.form = `${category} already has a budget for ${monthLabel(targetKey)}. Edit that budget instead.`;
      }
    }

    setFormErrors(errors);
    if (Object.keys(errors).length) return;

    const payload = {
      category,
      limit: limitNumber,
      month: monthNumber,
      year: yearNumber,
    };

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = editingId
        ? await updateBudget(editingId, payload)
        : await createBudget(payload);
      const saved = getReturnedBudget(response);

      if (saved) {
        setBudgets((previous) => {
          if (editingId) {
            return previous.map((item) =>
              String(getBudgetId(item)) === editingId ? { ...item, ...saved } : item
            );
          }
          const savedId = String(getBudgetId(saved));
          return previous.some((item) => String(getBudgetId(item)) === savedId)
            ? previous.map((item) =>
                String(getBudgetId(item)) === savedId ? { ...item, ...saved } : item
              )
            : [saved, ...previous];
        });
      } else {
        await loadBudgets({ silent: true });
      }

      setSelectedMonth(monthKeyOf(yearNumber, monthNumber));
      setModalOpen(false);
      setEditing(null);
      setNotice(
        editingId
          ? `${category} budget updated for ${monthLabel(monthKeyOf(yearNumber, monthNumber))}.`
          : `${category} budget added for ${monthLabel(monthKeyOf(yearNumber, monthNumber))}.`
      );
      window.dispatchEvent(new CustomEvent("finora:notifications-changed"));
    } catch (err) {
      setFormErrors({
        form: getErrorMessage(err, "Unable to save this budget. Please try again."),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    const id = getBudgetId(deleteTarget);
    if (!id) return;

    setDeleting(true);
    setError("");
    setNotice("");

    try {
      await deleteBudget(String(id));
      setBudgets((items) => items.filter((item) => String(getBudgetId(item)) !== String(id)));
      setNotice(`${deleteTarget.category} budget deleted.`);
      setDeleteTarget(null);
      window.dispatchEvent(new CustomEvent("finora:notifications-changed"));
    } catch (err) {
      setError(getErrorMessage(err, "Unable to delete this budget. Please try again."));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const goToMonth = (key) => {
    setSelectedMonth(key);
    setNotice("");
    setError("");
  };

  const isLoading = loading && budgets.length === 0;
  const statsLoading = (loading || transactionsLoading) && budgets.length === 0;
  const currentKey = currentMonthKey();
  const selectedYear = Number(form.year) || new Date().getFullYear();
  const yearOptions = [...new Set([selectedYear - 2, selectedYear - 1, selectedYear, selectedYear + 1, selectedYear + 2, new Date().getFullYear()])].sort();

  return (
    <div className="finora-fade-up min-w-0 space-y-5">
      <header className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="finora-eyebrow">Spending plan</p>
          <h1 className="mt-1.5 text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-slate-900 sm:text-[30px]">
            Budgets
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">
            Set monthly limits by category and compare them with your real recorded spending.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="finora-btn finora-btn-secondary"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
          <button type="button" onClick={openCreate} className="finora-btn finora-btn-primary">
            <Plus size={16} />
            Add budget
          </button>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <CircleAlert size={17} className="mt-0.5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Budgets could not be updated</p>
            <p className="mt-0.5 text-xs leading-5 text-rose-700/90">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => loadBudgets()}
            className="shrink-0 text-xs font-bold underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      )}

      {notice && !error && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 size={16} />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss message"
            className="rounded-lg p-1 text-emerald-700/70 transition hover:bg-emerald-100"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Month selector */}
      <section className="finora-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <CalendarDays size={19} />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">
              Budget period
            </p>
            <p className="truncate text-sm font-bold text-slate-900">
              {monthLabel(selectedMonth)}
              {selectedMonth === currentKey && (
                <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                  Current
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => goToMonth(shiftMonthKey(selectedMonth, -1))}
            aria-label="Previous month"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
          >
            <ChevronLeft size={17} />
          </button>
          <input
            type="month"
            value={selectedMonth}
            onChange={(event) => {
              if (event.target.value) goToMonth(event.target.value);
            }}
            aria-label="Choose budget month"
            className="finora-input h-9 !w-auto !py-0 text-xs font-semibold"
          />
          <button
            type="button"
            onClick={() => goToMonth(shiftMonthKey(selectedMonth, 1))}
            aria-label="Next month"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
          >
            <ChevronRight size={17} />
          </button>
          {selectedMonth !== currentKey && (
            <button
              type="button"
              onClick={() => goToMonth(currentKey)}
              className="finora-btn finora-btn-soft finora-btn-sm"
            >
              This month
            </button>
          )}
        </div>
      </section>

      {isLoading || statsLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy="true" aria-label="Loading budgets">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="finora-card space-y-3 p-5">
              <div className="finora-skeleton h-3 w-24" />
              <div className="finora-skeleton h-7 w-32" />
              <div className="finora-skeleton h-3 w-40" />
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              label="Total budget"
              value={formatPaise(totals.budgetedPaise)}
              description={`${rows.length} ${rows.length === 1 ? "category" : "categories"} budgeted`}
              icon={Target}
            />
            <SummaryCard
              label="Spent in budgets"
              value={formatPaise(totals.spentPaise)}
              description={`${Math.round(totals.pct)}% of the budget used`}
              icon={TrendingDown}
              tone={totals.pct > 100 ? "rose" : totals.pct >= 80 ? "amber" : "emerald"}
            />
            <SummaryCard
              label={totals.remainingPaise < 0 ? "Over budget" : "Remaining"}
              value={formatPaise(Math.abs(totals.remainingPaise))}
              description={
                totals.remainingPaise < 0
                  ? `${totals.overCount} ${totals.overCount === 1 ? "category is" : "categories are"} above the limit`
                  : "Left to spend within these budgets"
              }
              icon={totals.remainingPaise < 0 ? TriangleAlert : Wallet}
              tone={totals.remainingPaise < 0 ? "rose" : "emerald"}
            />
            <SummaryCard
              label="All spending this month"
              value={formatPaise(selectedExpenses.totalPaise)}
              description={
                totals.unbudgetedPaise > 0
                  ? `${formatPaise(totals.unbudgetedPaise)} is outside budgets`
                  : "Across every expense category"
              }
              icon={BarChart3}
              tone={totals.unbudgetedPaise > 0 ? "amber" : "slate"}
            />
          </div>

          {totals.overCount > 0 && rows.length > 0 && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-900">
              <TriangleAlert size={18} className="mt-0.5 shrink-0 text-amber-600" />
              <div className="min-w-0">
                <p className="font-semibold">
                  {totals.overCount} {totals.overCount === 1 ? "budget is" : "budgets are"} over the limit
                </p>
                <p className="mt-0.5 text-xs leading-5 text-amber-900/80">
                  {rows
                    .filter((row) => row.pct > 100)
                    .map(
                      (row) =>
                        `${row.category} is ${formatPaise(row.spentPaise - row.limitPaise)} over`
                    )
                    .join(" · ")}
                  . Review these categories or adjust the limit for this month.
                </p>
              </div>
            </div>
          )}

          {rows.length === 0 ? (
            <section className="finora-card flex flex-col items-center justify-center px-5 py-14 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-emerald-700">
                <Target size={22} />
              </span>
              <h2 className="mt-3 text-base font-bold text-slate-900">
                No budgets for {monthLabel(selectedMonth)}
              </h2>
              <p className="mt-1 max-w-md text-sm leading-6 text-slate-500">
                {selectedExpenses.totalPaise > 0
                  ? `You recorded ${formatPaise(selectedExpenses.totalPaise)} of spending this month. Add category budgets to see how your spending compares with your plan.`
                  : "Add a monthly limit for the categories you spend on most. Progress is calculated from your recorded transactions."}
              </p>
              <button type="button" onClick={openCreate} className="finora-btn finora-btn-primary mt-5">
                <Plus size={16} />
                Create a budget
              </button>
            </section>
          ) : (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
              {/* Budget list */}
              <section className="finora-card overflow-hidden">
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                      <Wallet size={18} strokeWidth={1.9} />
                    </span>
                    <div>
                      <h2 className="text-[15px] font-bold tracking-tight text-slate-900">
                        Category budgets
                      </h2>
                      <p className="mt-0.5 text-xs leading-5 text-slate-500">
                        Spent, remaining and utilisation for {monthLabel(selectedMonth)}.
                      </p>
                    </div>
                  </div>
                </div>

                <ul className="divide-y divide-slate-100">
                  {rows.map((row) => {
                    const status = getStatus(row);
                    const width = Math.min(100, Math.max(row.spentPaise > 0 ? 2 : 0, row.pct));
                    return (
                      <li key={row.id} className="p-4 transition hover:bg-slate-50/60 sm:px-5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xs font-extrabold uppercase text-slate-600">
                              {row.category.slice(0, 1)}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-slate-900">{row.category}</p>
                              <span
                                className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${status.tone}`}
                              >
                                {status.label}
                              </span>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-start gap-1.5">
                            <div className="text-right">
                              <p className="text-sm font-extrabold tabular-nums text-slate-900">
                                {formatPaise(row.spentPaise)}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                of {formatPaise(row.limitPaise)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => openEdit(row.budget)}
                              aria-label={`Edit ${row.category} budget`}
                              title="Edit budget"
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-700"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(row.budget)}
                              aria-label={`Delete ${row.category} budget`}
                              title="Delete budget"
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>

                        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${status.bar}`}
                            style={{ width: `${width}%` }}
                          />
                        </div>

                        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px]">
                          <span className={`font-semibold ${status.text}`}>
                            {row.remainingPaise < 0
                              ? `${formatPaise(Math.abs(row.remainingPaise))} over the limit`
                              : `${formatPaise(row.remainingPaise)} remaining`}
                          </span>
                          <span className="tabular-nums text-slate-400">
                            {row.limitPaise > 0 ? `${Math.round(row.pct)}% used` : "No limit set"}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {totals.unbudgetedPaise > 0 && (
                  <div className="flex items-start gap-2.5 border-t border-slate-100 bg-slate-50/70 px-4 py-3.5 text-xs leading-5 text-slate-600 sm:px-5">
                    <Tag size={14} className="mt-0.5 shrink-0 text-slate-400" />
                    <p>
                      <span className="font-semibold text-slate-800">
                        {formatPaise(totals.unbudgetedPaise)}
                      </span>{" "}
                      of spending this month is in categories without a budget
                      {totals.unbudgeted.length > 0 && (
                        <>
                          {": "}
                          {totals.unbudgeted
                            .slice(0, 4)
                            .map((item) => item.name)
                            .join(", ")}
                          {totals.unbudgeted.length > 4 ? " and more" : ""}
                        </>
                      )}
                      .
                    </p>
                  </div>
                )}
              </section>

              {/* Budget vs actual chart */}
              <section className="finora-card flex min-w-0 flex-col p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <BarChart3 size={18} strokeWidth={1.9} />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-[15px] font-bold tracking-tight text-slate-900">
                      Budget vs actual
                    </h2>
                    <p className="mt-0.5 text-xs leading-5 text-slate-500">
                      Compare each limit with the amount recorded as spent.
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-medium text-slate-500">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-slate-300" />
                    Budget limit
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" />
                    Spent
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
                    Over budget
                  </span>
                </div>

                <div className="mt-3 min-w-0 flex-1 overflow-hidden" style={{ minHeight: 290 }}>
                  <ResponsiveContainer width="100%" height={290}>
                    <BarChart
                      data={chartData}
                      margin={{ top: 8, right: 4, left: -12, bottom: 0 }}
                      barGap={4}
                    >
                      <CartesianGrid stroke="#eef2f0" vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11, fill: "#687c78" }}
                        tickLine={false}
                        axisLine={false}
                        interval={0}
                        tickFormatter={(value) =>
                          String(value).length > 9 ? `${String(value).slice(0, 8)}…` : value
                        }
                      />
                      <YAxis
                        tick={{ fontSize: 10, fill: "#94a7a2" }}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(value) => compactPaise(value)}
                        width={58}
                      />
                      <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(13,122,95,0.05)" }} />
                      <Bar dataKey="budgetPaise" fill="#cbd7d2" radius={[6, 6, 0, 0]} maxBarSize={22} />
                      <Bar dataKey="spentPaise" radius={[6, 6, 0, 0]} maxBarSize={22}>
                        {chartData.map((entry) => (
                          <Cell
                            key={entry.name}
                            fill={entry.over ? "#e15b64" : "#0d7a5f"}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-3 text-xs leading-5 text-slate-600">
                  <span className="font-semibold text-slate-800">
                    {totals.spentPaise > totals.budgetedPaise
                      ? "Spending is above plan."
                      : totals.pct >= 80
                        ? "You are close to the overall limit."
                        : "Spending is within plan."}
                  </span>{" "}
                  {formatPaise(totals.spentPaise)} spent against {formatPaise(totals.budgetedPaise)} budgeted (
                  {Math.round(totals.pct)}% used).
                </div>
              </section>
            </div>
          )}

          {/* Budget history */}
          {historyGroups.length > 0 && (
            <section className="finora-card overflow-hidden">
              <div className="flex items-start gap-3 border-b border-slate-100 p-4 sm:p-5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                  <History size={18} strokeWidth={1.9} />
                </span>
                <div>
                  <h2 className="text-[15px] font-bold tracking-tight text-slate-900">
                    Budget history
                  </h2>
                  <p className="mt-0.5 text-xs leading-5 text-slate-500">
                    Month-by-month limits and how your actual spending compared with them.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-[0.06em] text-slate-400">
                      <th className="px-4 py-3 sm:px-5">Month</th>
                      <th className="px-4 py-3 text-right">Budgets</th>
                      <th className="px-4 py-3 text-right">Budgeted</th>
                      <th className="px-4 py-3 text-right">Spent</th>
                      <th className="px-4 py-3 text-right">Remaining</th>
                      <th className="px-4 py-3">Utilisation</th>
                      <th className="px-4 py-3 text-right sm:px-5">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {historyGroups.map((group) => {
                      const over = group.remainingPaise < 0;
                      const current = group.monthKey === selectedMonth;
                      const width = Math.min(100, Math.max(group.spentPaise > 0 ? 2 : 0, group.pct));
                      return (
                        <tr key={group.monthKey} className={current ? "bg-emerald-50/30" : ""}>
                          <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-slate-800 sm:px-5">
                            {shortMonthLabel(group.monthKey)}
                            {group.monthKey === currentKey && (
                              <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                                Current
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right tabular-nums text-slate-600">{group.count}</td>
                          <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-slate-800">
                            {formatPaise(group.budgetedPaise)}
                          </td>
                          <td className="px-4 py-3.5 text-right tabular-nums text-slate-800">
                            {formatPaise(group.spentPaise)}
                          </td>
                          <td
                            className={`px-4 py-3.5 text-right font-semibold tabular-nums ${
                              over ? "text-rose-600" : "text-emerald-700"
                            }`}
                          >
                            {over ? "−" : ""}
                            {formatPaise(Math.abs(group.remainingPaise))}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex min-w-[130px] items-center gap-2.5">
                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className={`h-full rounded-full ${
                                    over ? "bg-rose-500" : group.pct >= 80 ? "bg-amber-500" : "bg-emerald-600"
                                  }`}
                                  style={{ width: `${width}%` }}
                                />
                              </div>
                              <span className="w-9 shrink-0 text-right text-[11px] font-semibold tabular-nums text-slate-500">
                                {Math.round(group.pct)}%
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-right sm:px-5">
                            <button
                              type="button"
                              onClick={() => goToMonth(group.monthKey)}
                              disabled={current}
                              className="finora-btn finora-btn-soft finora-btn-sm disabled:cursor-default disabled:opacity-50"
                            >
                              {current ? "Viewing" : "View month"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}

      {/* Add / edit modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="budget-form-title"
            className="flex max-h-[94dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/20 sm:rounded-3xl"
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Target size={21} />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700">
                    Finora workspace
                  </p>
                  <h2 id="budget-form-title" className="mt-1 text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                    {editing ? "Edit budget" : "Add budget"}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                    Set a monthly limit for one spending category.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close budget form"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="min-h-0 flex-1 overflow-y-auto">
              <div className="space-y-4 p-5 sm:p-6">
                {formErrors.form && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium leading-5 text-rose-700">
                    <CircleAlert size={15} className="mt-0.5 shrink-0" />
                    {formErrors.form}
                  </div>
                )}

                <div>
                  <label htmlFor="budget-category" className="flex items-center gap-2 text-xs font-bold text-slate-700">
                    <Tag size={15} className="text-emerald-600" />
                    Category
                  </label>
                  <select
                    id="budget-category"
                    value={form.category}
                    onChange={(event) => updateForm("category", event.target.value)}
                    disabled={saving || !formCategories.length}
                    className="finora-input mt-1.5"
                    aria-invalid={Boolean(formErrors.category)}
                  >
                    {!formCategories.length && <option value="">No categories available</option>}
                    {formCategories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                  {formErrors.category ? (
                    <p className="mt-1.5 text-xs font-medium text-rose-600">{formErrors.category}</p>
                  ) : !formCategories.length ? (
                    <p className="mt-1.5 text-xs text-slate-500">
                      Every expense category already has a budget for this month.
                    </p>
                  ) : (
                    <p className="mt-1.5 text-xs text-slate-400">
                      Transactions in this category count toward the budget automatically.
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="budget-limit" className="flex items-center gap-2 text-xs font-bold text-slate-700">
                    <Wallet size={15} className="text-emerald-600" />
                    Monthly limit
                  </label>
                  <div className="relative mt-1.5">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                      ₹
                    </span>
                    <input
                      id="budget-limit"
                      type="number"
                      inputMode="decimal"
                      min="0.01"
                      step="0.01"
                      value={form.limit}
                      onChange={(event) => updateForm("limit", event.target.value)}
                      placeholder="0.00"
                      disabled={saving}
                      aria-invalid={Boolean(formErrors.limit)}
                      className="finora-input !pl-8"
                    />
                  </div>
                  {formErrors.limit ? (
                    <p className="mt-1.5 text-xs font-medium text-rose-600">{formErrors.limit}</p>
                  ) : (
                    <p className="mt-1.5 text-xs text-slate-400">
                      The most you plan to spend in this category for the period.
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="budget-month" className="block text-xs font-bold text-slate-700">
                      Month
                    </label>
                    <select
                      id="budget-month"
                      value={form.month}
                      onChange={(event) => updateForm("month", event.target.value)}
                      disabled={saving}
                      className="finora-input mt-1.5"
                    >
                      {MONTHS.map((name, index) => (
                        <option key={name} value={String(index + 1)}>
                          {name}
                        </option>
                      ))}
                    </select>
                    {formErrors.month && (
                      <p className="mt-1.5 text-xs font-medium text-rose-600">{formErrors.month}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="budget-year" className="block text-xs font-bold text-slate-700">
                      Year
                    </label>
                    <select
                      id="budget-year"
                      value={form.year}
                      onChange={(event) => updateForm("year", event.target.value)}
                      disabled={saving}
                      className="finora-input mt-1.5"
                    >
                      {yearOptions.map((year) => (
                        <option key={year} value={String(year)}>
                          {year}
                        </option>
                      ))}
                    </select>
                    {formErrors.year && (
                      <p className="mt-1.5 text-xs font-medium text-rose-600">{formErrors.year}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-slate-100 bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="finora-btn finora-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !formCategories.length}
                  className="finora-btn finora-btn-primary"
                >
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                  {saving ? "Saving..." : editing ? "Save changes" : "Create budget"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this budget?"
        description={
          deleteTarget
            ? `The ${deleteTarget.category} budget for ${monthLabel(
                getBudgetMonthKey(deleteTarget)
              )} will be removed. Your transactions and their totals stay unchanged.`
            : ""
        }
        confirmLabel="Delete budget"
        cancelLabel="Keep budget"
        onConfirm={handleDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        loading={deleting}
        variant="danger"
      />
    </div>
  );
}
