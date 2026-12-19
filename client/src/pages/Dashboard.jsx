import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Percent,
  Plus,
  RefreshCw,
  CalendarDays,
  Landmark,
  CreditCard,
  Repeat2,
  Target,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  ReceiptText,
  Lightbulb,
  Scale,
  Pencil,
  Clock,
  ArrowRight,
  AlertCircle,
  BarChart3,
  Info,
  Loader2,
} from "lucide-react";

import { useAuth } from "../context/Authcontext";
import useExpense from "../hooks/useExpense";
import TransactionForm from "../components/Transactions/TransactionForm";
import { getBudgets } from "../services/budget";
import bankAccountService from "../services/bankAccountService";
import creditCardService from "../services/creditCardService";
import { getRecurringTransactions } from "../services/recurringTransactionApi";
import { getSavingGoals } from "../services/savingService";
import { parseCalendarDate } from "../utils/dateOnly";

const RANGE_OPTIONS = [
  { value: "this-month", label: "This month" },
  { value: "last-3-months", label: "3 months" },
  { value: "last-6-months", label: "6 months" },
  { value: "this-year", label: "This year" },
  { value: "all-time", label: "All time" },
  { value: "custom", label: "Custom" },
];

const CHART_COLORS = [
  "#0d7a5f",
  "#2f6fde",
  "#5ed4b0",
  "#d99a2b",
  "#8b6fd6",
  "#e15b64",
  "#7f9aa0",
];

const toPaise = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number * 100) : 0;
};

const fromPaise = (value) => (Number(value) || 0) / 100;

const formatCurrency = (value, currency = "INR", compact = false) => {
  const number = Number(value);
  const safe = Number.isFinite(number) ? number : 0;

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    notation: compact ? "compact" : "standard",
    maximumFractionDigits: compact ? 1 : safe % 1 === 0 ? 0 : 2,
    minimumFractionDigits: 0,
  }).format(safe);
};

const formatSigned = (paise, type) => {
  const value = formatCurrency(fromPaise(Math.abs(paise)));
  return `${type === "income" ? "+" : "−"}${value}`;
};

const parseDate = (value) => parseCalendarDate(value);

const startOfDay = (date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);

const endOfDay = (date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);

const shortDate = (date) =>
  date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });

const longDate = (date) =>
  date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

const getCategoryName = (transaction) => {
  const category = transaction?.category;
  if (category && typeof category === "object") {
    return String(category.name || category.title || "Other").trim() || "Other";
  }
  return String(category || "Other").trim() || "Other";
};

const getTransactionDate = (transaction) =>
  parseDate(transaction?.date || transaction?.createdAt || transaction?.created_at);

const normalizeBudgets = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.budgets)) return response.budgets;
  if (Array.isArray(response?.data?.budgets)) return response.data.budgets;
  return [];
};

const daysUntil = (value) => {
  const date = parseDate(value);
  if (!date) return null;
  const today = startOfDay(new Date());
  const target = startOfDay(date);
  return Math.round((target - today) / 86400000);
};

const getFrequencyLabel = (frequency) => {
  const labels = {
    daily: "Daily",
    weekly: "Weekly",
    monthly: "Monthly",
    yearly: "Yearly",
  };
  return labels[String(frequency || "").toLowerCase()] || "Monthly";
};

function getRange(preset, customStart, customEnd) {
  const now = new Date();
  const todayEnd = endOfDay(now);
  const year = now.getFullYear();
  const month = now.getMonth();

  if (preset === "all-time") {
    return { start: null, end: null, previous: null, label: "All recorded activity", invalid: false };
  }

  if (preset === "custom") {
    const start = customStart ? startOfDay(parseDate(customStart) || new Date(NaN)) : null;
    const end = customEnd ? endOfDay(parseDate(customEnd) || new Date(NaN)) : null;

    if (!start || !end || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
      return {
        start: null,
        end: null,
        previous: null,
        label: "Choose a valid start and end date",
        invalid: true,
      };
    }

    const duration = end.getTime() - start.getTime() + 1;
    const previousEnd = new Date(start.getTime() - 1);
    const previousStart = new Date(previousEnd.getTime() - duration + 1);

    return {
      start,
      end,
      previous: { start: previousStart, end: previousEnd },
      label: `${longDate(start)} – ${longDate(end)}`,
      invalid: false,
    };
  }

  let start;
  let previous;

  if (preset === "this-month") {
    start = new Date(year, month, 1);
    const previousEnd = new Date(start.getTime() - 1);
    previous = {
      start: new Date(previousEnd.getFullYear(), previousEnd.getMonth(), 1),
      end: endOfDay(previousEnd),
    };
  } else if (preset === "last-3-months") {
    start = new Date(year, month - 2, 1);
    const previousEnd = new Date(start.getTime() - 1);
    previous = {
      start: new Date(previousEnd.getFullYear(), previousEnd.getMonth() - 2, 1),
      end: endOfDay(previousEnd),
    };
  } else if (preset === "last-6-months") {
    start = new Date(year, month - 5, 1);
    const previousEnd = new Date(start.getTime() - 1);
    previous = {
      start: new Date(previousEnd.getFullYear(), previousEnd.getMonth() - 5, 1),
      end: endOfDay(previousEnd),
    };
  } else {
    // This year
    start = new Date(year, 0, 1);
    previous = {
      start: new Date(year - 1, 0, 1),
      end: new Date(year - 1, 11, 31, 23, 59, 59, 999),
    };
  }

  return {
    start,
    end: todayEnd,
    previous,
    label: `${longDate(start)} – ${longDate(todayEnd)}`,
    invalid: false,
  };
}

function summarizeInPaise(transactions) {
  return transactions.reduce(
    (totals, transaction) => {
      if (transaction.type === "income") totals.income += transaction._paise;
      else totals.expense += transaction._paise;
      totals.net = totals.income - totals.expense;
      return totals;
    },
    { income: 0, expense: 0, net: 0 }
  );
}

function filterByRange(transactions, start, end) {
  return transactions.filter((transaction) => {
    if (!transaction._date) return false;
    if (start && transaction._date < start) return false;
    if (end && transaction._date > end) return false;
    return true;
  });
}

function buildMonthlySeries(transactions, range, now) {
  const endMonth = range.end
    ? new Date(range.end.getFullYear(), range.end.getMonth(), 1)
    : new Date(now.getFullYear(), now.getMonth(), 1);

  let startMonth;

  if (range.start) {
    startMonth = new Date(range.start.getFullYear(), range.start.getMonth(), 1);
  } else {
    const dated = transactions.filter((item) => item._date);
    const earliest = dated.reduce(
      (min, item) => (!min || item._date < min ? item._date : min),
      null
    );
    startMonth = earliest
      ? new Date(earliest.getFullYear(), earliest.getMonth(), 1)
      : new Date(endMonth.getFullYear(), endMonth.getMonth() - 5, 1);
  }

  // Keep the chart readable even for very old "all time" data.
  const cap = new Date(endMonth.getFullYear(), endMonth.getMonth() - 11, 1);
  if (startMonth < cap) startMonth = cap;
  if (startMonth > endMonth) startMonth = new Date(endMonth);

  const months = [];
  const cursor = new Date(startMonth.getFullYear(), startMonth.getMonth(), 1);
  let guard = 0;

  while (cursor <= endMonth && guard < 36) {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    months.push({
      key: `${year}-${String(month + 1).padStart(2, "0")}`,
      monthIndex: month,
      year,
      label: cursor.toLocaleDateString("en-IN", { month: "short" }),
      fullLabel: cursor.toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
      incomePaise: 0,
      expensePaise: 0,
    });
    cursor.setMonth(cursor.getMonth() + 1);
    guard += 1;
  }

  const byKey = new Map(months.map((item) => [item.key, item]));
  const spansYears = new Set(months.map((item) => item.year)).size > 1;

  transactions.forEach((transaction) => {
    if (!transaction._date) return;
    const key = `${transaction._date.getFullYear()}-${String(
      transaction._date.getMonth() + 1
    ).padStart(2, "0")}`;
    const bucket = byKey.get(key);
    if (!bucket) return;

    if (transaction.type === "income") bucket.incomePaise += transaction._paise;
    else bucket.expensePaise += transaction._paise;
  });

  return {
    truncated: Boolean(range.start && range.start < cap),
    data: months.map((item) => {
      const income = fromPaise(item.incomePaise);
      const expense = fromPaise(item.expensePaise);
      return {
        label: spansYears
          ? `${item.label} '${String(item.year).slice(-2)}`
          : item.label,
        fullLabel: item.fullLabel,
        income,
        expense,
        net: Math.round((income - expense) * 100) / 100,
      };
    }),
  };
}

function buildYearlySeries(transactions, endDate, now) {
  const endYear = endDate ? endDate.getFullYear() : now.getFullYear();
  const startYear = endYear - 4;
  const buckets = new Map();

  for (let year = startYear; year <= endYear; year += 1) {
    buckets.set(year, { label: String(year), fullLabel: String(year), incomePaise: 0, expensePaise: 0 });
  }

  transactions.forEach((transaction) => {
    if (!transaction._date) return;
    if (endDate && transaction._date > endDate) return;
    const year = transaction._date.getFullYear();
    const bucket = buckets.get(year);
    if (!bucket) return;
    if (transaction.type === "income") bucket.incomePaise += transaction._paise;
    else bucket.expensePaise += transaction._paise;
  });

  return [...buckets.values()].map((bucket) => {
    const income = fromPaise(bucket.incomePaise);
    const expense = fromPaise(bucket.expensePaise);
    return {
      label: bucket.label,
      fullLabel: bucket.fullLabel,
      income,
      expense,
      net: Math.round((income - expense) * 100) / 100,
    };
  });
}

function getPercentChange(current, previous) {
  if (previous === null || previous === undefined) return null;
  if (previous === 0) return current === 0 ? 0 : null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

function Skeleton({ className = "", style }) {
  return <div className={`finora-skeleton ${className}`} style={style} aria-hidden="true" />;
}

function DeltaNote({ current, previous, goodWhenUp = true, emptyLabel = "No prior period to compare" }) {
  const change = getPercentChange(current, previous);

  if (previous === null || previous === undefined) {
    return <span className="text-[11px] font-medium text-slate-400">{emptyLabel}</span>;
  }

  if (change === null) {
    return <span className="text-[11px] font-semibold text-emerald-600">New activity this period</span>;
  }

  const isGood = goodWhenUp ? change >= 0 : change <= 0;
  const tone = Math.abs(change) < 0.05 ? "text-slate-400" : isGood ? "text-emerald-600" : "text-rose-600";

  return (
    <span className={`text-[11px] font-semibold tabular-nums ${tone}`}>
      {change > 0 ? "+" : ""}
      {change.toFixed(1)}% vs previous period
    </span>
  );
}

function PanelHeader({ icon: Icon, title, description, action }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        {Icon && (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Icon size={18} strokeWidth={1.9} />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="text-[15px] font-bold tracking-tight text-slate-900">{title}</h2>
          {description && <p className="mt-0.5 text-xs leading-5 text-slate-500">{description}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

function EmptyPanel({ icon: Icon = Info, title, description, actionLabel, onAction }) {
  return (
    <div className="flex min-h-[190px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-5 py-7 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-emerald-700 shadow-sm">
        <Icon size={20} />
      </span>
      <p className="mt-3 text-sm font-semibold text-slate-800">{title}</p>
      <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">{description}</p>
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className="finora-btn finora-btn-soft finora-btn-sm mt-4">
          {actionLabel}
          <ArrowRight size={14} />
        </button>
      )}
    </div>
  );
}

function CashflowTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="finora-pop min-w-[190px] rounded-xl border border-slate-200 bg-white p-3.5 shadow-[0_18px_40px_-20px_rgba(8,27,31,0.35)]">
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
        {point.fullLabel}
      </p>
      <div className="mt-2.5 space-y-1.5 text-xs">
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-2 text-slate-500">
            <span className="h-2 w-2 rounded-full bg-emerald-600" />
            Income
          </span>
          <span className="font-bold tabular-nums text-slate-800">{formatCurrency(point.income)}</span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-2 text-slate-500">
            <span className="h-2 w-2 rounded-full bg-rose-400" />
            Expenses
          </span>
          <span className="font-bold tabular-nums text-slate-800">{formatCurrency(point.expense)}</span>
        </div>
        <div className="mt-2 flex items-center justify-between gap-6 border-t border-slate-100 pt-2">
          <span className="font-medium text-slate-500">Net cash flow</span>
          <span
            className={`font-bold tabular-nums ${
              point.net >= 0 ? "text-emerald-700" : "text-rose-600"
            }`}
          >
            {formatCurrency(point.net)}
          </span>
        </div>
      </div>
    </div>
  );
}

function PieTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="finora-pop rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-[0_18px_40px_-20px_rgba(8,27,31,0.35)]">
      <p className="text-xs font-semibold text-slate-700">{item.name}</p>
      <p className="mt-1 text-sm font-bold tabular-nums text-slate-900">{formatCurrency(item.value)}</p>
      <p className="mt-0.5 text-[11px] text-slate-500">{item.share.toFixed(1)}% of expenses</p>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const {
    transactions = [],
    loading,
    error,
    addExpense,
    editExpense,
    fetchTransactions,
  } = useExpense();

  const [rangePreset, setRangePreset] = useState("last-6-months");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [chartMode, setChartMode] = useState("monthly");

  const [aux, setAux] = useState({
    budgets: [],
    accounts: [],
    cards: [],
    recurring: [],
    goals: [],
  });
  const [auxLoading, setAuxLoading] = useState(true);
  const [auxError, setAuxError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [initialType, setInitialType] = useState("expense");
  const [saving, setSaving] = useState(false);

  const loadAux = useCallback(async () => {
    setAuxLoading(true);
    setAuxError("");

    const results = await Promise.allSettled([
      getBudgets(),
      bankAccountService.getAll(),
      creditCardService.getAll(),
      getRecurringTransactions(),
      getSavingGoals(),
    ]);

    const [budgetsResult, accountsResult, cardsResult, recurringResult, goalsResult] = results;

    setAux({
      budgets: budgetsResult.status === "fulfilled" ? normalizeBudgets(budgetsResult.value) : [],
      accounts:
        accountsResult.status === "fulfilled" && Array.isArray(accountsResult.value?.accounts)
          ? accountsResult.value.accounts
          : [],
      cards:
        cardsResult.status === "fulfilled" && Array.isArray(cardsResult.value?.cards)
          ? cardsResult.value.cards
          : [],
      recurring: recurringResult.status === "fulfilled" && Array.isArray(recurringResult.value)
        ? recurringResult.value
        : [],
      goals: goalsResult.status === "fulfilled" && Array.isArray(goalsResult.value)
        ? goalsResult.value
        : [],
    });

    const failed = results.filter((result) => result.status === "rejected").length;
    if (failed > 0) {
      setAuxError(
        failed === results.length
          ? "Account, budget and recurring data could not be loaded."
          : "Some supporting data could not be loaded. Your transaction totals are not affected."
      );
    }

    setAuxLoading(false);
  }, []);

  useEffect(() => {
    loadAux();
  }, [loadAux]);

  const now = useMemo(() => new Date(), []);
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  const currentMonthLabel = now.toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  const range = useMemo(
    () => getRange(rangePreset, customStart, customEnd),
    [rangePreset, customStart, customEnd]
  );

  const validTransactions = useMemo(() => {
    return (Array.isArray(transactions) ? transactions : [])
      .map((transaction) => {
        const type = String(transaction?.type || "").toLowerCase();
        const amount = toPaise(transaction?.amount);
        const date = getTransactionDate(transaction);

        return {
          ...transaction,
          type,
          _paise: amount > 0 ? amount : 0,
          _date: date,
        };
      })
      .filter(
        (transaction) =>
          transaction._paise > 0 &&
          transaction._date &&
          (transaction.type === "income" || transaction.type === "expense")
      );
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    if (range.invalid) return [];
    return filterByRange(validTransactions, range.start, range.end);
  }, [validTransactions, range]);

  const previousTransactions = useMemo(() => {
    if (!range.previous) return null;
    return filterByRange(validTransactions, range.previous.start, range.previous.end);
  }, [validTransactions, range.previous]);

  const currentRangeTotals = useMemo(
    () => summarizeInPaise(filteredTransactions),
    [filteredTransactions]
  );

  const previousTotals = useMemo(
    () => (previousTransactions ? summarizeInPaise(previousTransactions) : null),
    [previousTransactions]
  );

  const monthStart = useMemo(() => new Date(currentYear, currentMonth, 1), [currentYear, currentMonth]);
  const monthEnd = useMemo(
    () => new Date(currentYear, currentMonth + 1, 0, 23, 59, 59, 999),
    [currentYear, currentMonth]
  );

  const currentMonthTransactions = useMemo(
    () => filterByRange(validTransactions, monthStart, monthEnd),
    [validTransactions, monthStart, monthEnd]
  );

  const monthTotals = useMemo(
    () => summarizeInPaise(currentMonthTransactions),
    [currentMonthTransactions]
  );

  const monthlySavingsPaise = monthTotals.net;
  const savingsRate =
    monthTotals.income > 0 ? (monthTotals.net / monthTotals.income) * 100 : null;

  // Monthly series uses the selected range. Yearly comparison uses five full years
  // ending at the selected range end so the toggle always compares meaningful periods.
  const monthlySeries = useMemo(
    () =>
      range.invalid
        ? { data: [], truncated: false }
        : buildMonthlySeries(validTransactions, range, now),
    [validTransactions, range, now]
  );

  const yearlySeries = useMemo(
    () =>
      range.invalid
        ? []
        : buildYearlySeries(validTransactions, range.end, now),
    [validTransactions, range.end, now, range.invalid]
  );

  const chartData = range.invalid
    ? []
    : chartMode === "yearly"
      ? yearlySeries
      : monthlySeries.data;
  const hasChartData = chartData.some((point) => point.income > 0 || point.expense > 0);

  const categoryBreakdown = useMemo(() => {
    const totals = new Map();

    filteredTransactions.forEach((transaction) => {
      if (transaction.type !== "expense") return;
      const name = getCategoryName(transaction);
      totals.set(name, (totals.get(name) || 0) + transaction._paise);
    });

    const sorted = [...totals.entries()].sort((a, b) => b[1] - a[1]);
    const expenseTotal = sorted.reduce((sum, [, amount]) => sum + amount, 0);
    const top = sorted.slice(0, 5);
    const remainder = sorted.slice(5).reduce((sum, [, amount]) => sum + amount, 0);

    if (remainder > 0) top.push(["Other categories", remainder]);

    return {
      totalPaise: expenseTotal,
      items: top.map(([name, paise], index) => ({
        name,
        value: fromPaise(paise),
        paise,
        color: CHART_COLORS[index % CHART_COLORS.length],
        share: expenseTotal > 0 ? (paise / expenseTotal) * 100 : 0,
      })),
    };
  }, [filteredTransactions]);

  const budgetSummary = useMemo(() => {
    const monthBudgets = aux.budgets.filter(
      (budget) =>
        Number(budget.month) === currentMonth + 1 && Number(budget.year) === currentYear
    );

    const spentByCategory = new Map();
    currentMonthTransactions.forEach((transaction) => {
      if (transaction.type !== "expense") return;
      const key = getCategoryName(transaction).toLowerCase();
      spentByCategory.set(key, (spentByCategory.get(key) || 0) + transaction._paise);
    });

    const items = monthBudgets
      .map((budget) => {
        const limitPaise = toPaise(budget.limit ?? budget.amount);
        const spentPaise =
          spentByCategory.get(String(budget.category || "").trim().toLowerCase()) || 0;
        return {
          id: budget._id || budget.id || `${budget.category}-${budget.month}-${budget.year}`,
          category: String(budget.category || "Other"),
          limitPaise,
          spentPaise,
          remainingPaise: limitPaise - spentPaise,
          overPaise: Math.max(0, spentPaise - limitPaise),
          percentage: limitPaise > 0 ? (spentPaise / limitPaise) * 100 : 0,
        };
      })
      .sort((a, b) => b.percentage - a.percentage);

    const totalLimitPaise = items.reduce((sum, item) => sum + item.limitPaise, 0);
    const totalSpentPaise = items.reduce((sum, item) => sum + item.spentPaise, 0);

    return {
      items,
      totalLimitPaise,
      totalSpentPaise,
      remainingPaise: totalLimitPaise - totalSpentPaise,
      overCount: items.filter((item) => item.overPaise > 0).length,
      utilization: totalLimitPaise > 0 ? (totalSpentPaise / totalLimitPaise) * 100 : 0,
    };
  }, [aux.budgets, currentMonthTransactions, currentMonth, currentYear]);

  const recurringSummary = useMemo(() => {
    const active = aux.recurring
      .filter((record) => record.isActive)
      .map((record) => ({
        ...record,
        days: daysUntil(record.nextDueDate),
        date: parseDate(record.nextDueDate),
      }))
      .filter((record) => record.date)
      .sort((a, b) => a.date - b.date);

    const dueSoon = active.filter((record) => record.days !== null && record.days <= 7);
    const monthlyExpenseLoadPaise = active
      .filter((record) => record.type === "expense")
      .reduce((sum, record) => {
        const amount = toPaise(record.amount);
        const frequency = String(record.frequency || "monthly").toLowerCase();
        const multiplier = frequency === "daily" ? 30 : frequency === "weekly" ? 4.33 : frequency === "yearly" ? 1 / 12 : 1;
        return sum + Math.round(amount * multiplier);
      }, 0);

    return {
      active,
      upcoming: active.slice(0, 4),
      dueSoonCount: dueSoon.length,
      monthlyExpenseLoadPaise,
    };
  }, [aux.recurring]);

  const accountSummary = useMemo(() => {
    const activeAccounts = aux.accounts.filter((account) => account.status !== "Archived");
    const activeCards = aux.cards.filter((card) => card.status !== "Archived");

    const liquidPaise = activeAccounts
      .filter((account) => (account.currency || "INR") === "INR")
      .reduce((sum, account) => sum + toPaise(account.currentBalance), 0);

    const outstandingPaise = activeCards
      .filter((card) => (card.currency || "INR") === "INR")
      .reduce((sum, card) => sum + toPaise(card.outstandingAmount), 0);

    return {
      accounts: activeAccounts,
      cards: activeCards,
      liquidPaise,
      outstandingPaise,
      hasForeignCurrency:
        activeAccounts.some((account) => (account.currency || "INR") !== "INR") ||
        activeCards.some((card) => (card.currency || "INR") !== "INR"),
    };
  }, [aux.accounts, aux.cards]);

  const financialHealth = useMemo(() => {
    const factors = [];
    const savingsScore =
      savingsRate === null ? 0 : Math.min(45, Math.max(0, savingsRate) * 1.5);

    factors.push({
      label: "Savings rate",
      earned: savingsScore,
      max: 45,
      detail:
        savingsRate === null
          ? "Add income this month to measure savings."
          : `${savingsRate.toFixed(1)}% of this month's income is left after expenses.`,
    });

    if (budgetSummary.items.length > 0) {
      const overspendShare =
        budgetSummary.totalLimitPaise > 0
          ? Math.min(1, Math.max(0, budgetSummary.totalSpentPaise - budgetSummary.totalLimitPaise) / budgetSummary.totalLimitPaise)
          : 0;
      factors.push({
        label: "Budget control",
        earned: (1 - overspendShare) * 35,
        max: 35,
        detail:
          budgetSummary.overCount > 0
            ? `${budgetSummary.overCount} budget${budgetSummary.overCount === 1 ? " is" : "s are"} over the limit.`
            : `${Math.round(budgetSummary.utilization)}% of this month's budgets used.`,
      });
    }

    factors.push({
      label: "Cash flow",
      earned: monthTotals.net >= 0 ? 20 : 0,
      max: 20,
      detail:
        monthTotals.net >= 0
          ? "This month's income covers its expenses."
          : "This month's expenses are above income.",
    });

    const maxPoints = factors.reduce((sum, factor) => sum + factor.max, 0);
    const earned = factors.reduce((sum, factor) => sum + factor.earned, 0);
    const score = maxPoints > 0 ? Math.round((earned / maxPoints) * 100) : 0;

    let label = "At risk";
    let tone = "rose";
    let copy = "Start with one small change: record every expense and set a monthly budget.";

    if (score >= 80) {
      label = "Strong";
      tone = "emerald";
      copy = "Your savings and spending habits are working well. Keep the rhythm.";
    } else if (score >= 60) {
      label = "Steady";
      tone = "blue";
      copy = "Foundations are healthy. A little more toward savings will strengthen them.";
    } else if (score >= 40) {
      label = "Needs attention";
      tone = "amber";
      copy = "Spending is close to income. Review flexible categories and recurring costs.";
    }

    return { score, label, tone, copy, factors };
  }, [savingsRate, budgetSummary, monthTotals.net]);

  const insights = useMemo(() => {
    if (loading) return [];

    const results = [];

    if (validTransactions.length === 0) {
      return [
        {
          icon: Lightbulb,
          tone: "emerald",
          title: "Start with your first transaction",
          text: "Add income and expenses to unlock cash flow, budget and savings insights.",
        },
      ];
    }

    if (savingsRate !== null) {
      if (savingsRate >= 20) {
        results.push({
          icon: CheckCircle2,
          tone: "emerald",
          title: "Savings rate is on track",
          text: `You kept ${savingsRate.toFixed(1)}% of ${currentMonthLabel} income after expenses.`,
        });
      } else if (savingsRate < 0) {
        results.push({
          icon: AlertTriangle,
          tone: "rose",
          title: "Spending is above income",
          text: `${formatCurrency(fromPaise(Math.abs(monthTotals.net)))} more went out than came in this month.`,
        });
      } else {
        results.push({
          icon: PiggyBank,
          tone: "blue",
          title: "Room to grow savings",
          text: `Your savings rate is ${savingsRate.toFixed(1)}%. Aim for 20% or more when possible.`,
        });
      }
    }

    if (categoryBreakdown.items.length > 0) {
      const top = [...categoryBreakdown.items].sort((a, b) => b.paise - a.paise)[0];
      results.push({
        icon: BarChart3,
        tone: "blue",
        title: `${top.name} leads your spending`,
        text: `${formatCurrency(fromPaise(top.paise))} (${top.share.toFixed(0)}% of expenses) in the selected range.`,
      });
    }

    if (budgetSummary.items.length > 0) {
      if (budgetSummary.overCount > 0) {
        results.push({
          icon: AlertCircle,
          tone: "amber",
          title: `${budgetSummary.overCount} budget${budgetSummary.overCount === 1 ? "" : "s"} over limit`,
          text: "Open Budgets to see which categories need attention this month.",
        });
      } else {
        results.push({
          icon: Scale,
          tone: "emerald",
          title: "Budgets are within limits",
          text: `${formatCurrency(fromPaise(Math.max(0, budgetSummary.remainingPaise)))} remains across this month's budgets.`,
        });
      }
    } else if (recurringSummary.dueSoonCount > 0) {
      results.push({
        icon: Repeat2,
        tone: "amber",
        title: `${recurringSummary.dueSoonCount} recurring payment${recurringSummary.dueSoonCount === 1 ? "" : "s"} due soon`,
        text: "Check upcoming payments so they do not crowd out savings.",
      });
    }

    if (results.length === 0) {
      results.push({
        icon: Lightbulb,
        tone: "emerald",
        title: "Keep tracking consistently",
        text: "More activity will unlock clearer patterns across your income and spending.",
      });
    }

    return results.slice(0, 3);
  }, [
    loading,
    validTransactions.length,
    savingsRate,
    currentMonthLabel,
    monthTotals.net,
    categoryBreakdown,
    budgetSummary,
    recurringSummary.dueSoonCount,
  ]);

  const recentTransactions = useMemo(
    () =>
      [...validTransactions]
        .sort((a, b) => b._date - a._date)
        .slice(0, 5),
    [validTransactions]
  );

  const openTransactionForm = (type = "expense") => {
    setSelectedTransaction(null);
    setInitialType(String(type).toLowerCase() === "income" ? "income" : "expense");
    setFormOpen(true);
  };

  const openEditForm = (transaction) => {
    setSelectedTransaction(transaction);
    setInitialType(String(transaction?.type || "expense").toLowerCase() === "income" ? "income" : "expense");
    setFormOpen(true);
  };

  const closeTransactionForm = () => {
    if (saving) return;
    setFormOpen(false);
    setSelectedTransaction(null);
  };

  const handleSubmitTransaction = async (formData) => {
    if (saving) return;
    setSaving(true);

    try {
      if (selectedTransaction) {
        const id = selectedTransaction._id ?? selectedTransaction.id;
        if (!id) throw new Error("Transaction ID is missing.");
        await editExpense(id, formData);
      } else {
        await addExpense(formData);
      }

      setFormOpen(false);
      setSelectedTransaction(null);
      window.dispatchEvent(new CustomEvent("finora:notifications-changed"));
    } catch (err) {
      console.error("Dashboard transaction save failed:", err);
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await Promise.all([fetchTransactions?.(), loadAux()]);
      window.dispatchEvent(new CustomEvent("finora:notifications-changed"));
    } catch (err) {
      console.error("Dashboard refresh failed:", err);
    } finally {
      setRefreshing(false);
    }
  };

  const userName =
    user?.name ||
    user?.fullName ||
    user?.username ||
    user?.email?.split("@")[0] ||
    "there";

  const greeting =
    now.getHours() < 12 ? "Good morning" : now.getHours() < 17 ? "Good afternoon" : "Good evening";

  const transactionErrorMessage =
    typeof error === "string" ? error : error?.message || "Unable to load transactions.";

  const isInitialLoading = loading && validTransactions.length === 0;

  const kpiCards = [
    {
      key: "balance",
      title: "Total balance",
      value: formatCurrency(fromPaise(currentRangeTotals.net)),
      icon: Wallet,
      dark: true,
      note: (
        <DeltaNote current={currentRangeTotals.net} previous={previousTotals?.net ?? null} goodWhenUp />
      ),
      helper: "Income minus expenses in range",
    },
    {
      key: "income",
      title: "Total income",
      value: formatCurrency(fromPaise(currentRangeTotals.income)),
      icon: TrendingUp,
      note: (
        <DeltaNote
          current={currentRangeTotals.income}
          previous={previousTotals?.income ?? null}
          goodWhenUp
        />
      ),
      helper: "Money received in range",
    },
    {
      key: "expense",
      title: "Total expenses",
      value: formatCurrency(fromPaise(currentRangeTotals.expense)),
      icon: TrendingDown,
      note: (
        <DeltaNote
          current={currentRangeTotals.expense}
          previous={previousTotals?.expense ?? null}
          goodWhenUp={false}
        />
      ),
      helper: "Money spent in range",
    },
    {
      key: "savings",
      title: "Monthly savings",
      value: formatCurrency(fromPaise(monthlySavingsPaise)),
      icon: PiggyBank,
      note: (
        <span
          className={`text-[11px] font-semibold ${
            monthlySavingsPaise >= 0 ? "text-emerald-600" : "text-rose-600"
          }`}
        >
          {monthlySavingsPaise >= 0 ? "Surplus" : "Deficit"} in {currentMonthLabel}
        </span>
      ),
      helper: "Income minus expenses this month",
    },
    {
      key: "rate",
      title: "Savings rate",
      value: savingsRate === null ? "—" : `${savingsRate.toFixed(1)}%`,
      icon: Percent,
      note: (
        <span className="text-[11px] font-medium text-slate-400">
          {savingsRate === null
            ? "Add income this month to calculate"
            : savingsRate >= 20
              ? "At or above the 20% guide"
              : "Below the 20% guide"}
        </span>
      ),
      helper: "Share of this month's income kept",
    },
  ];

  return (
    <div className="finora-fade-up min-w-0 space-y-5">
      {/* Header */}
      <section className="flex min-w-0 flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <p className="finora-eyebrow">{greeting}, {userName}</p>
          <h1 className="mt-1.5 text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-slate-900 sm:text-[30px]">
            Your financial overview
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">
            Balance, cash flow, budgets and goals from your real records — all in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing || loading || auxLoading}
            className="finora-btn finora-btn-secondary finora-btn-sm"
          >
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => openTransactionForm("income")}
            className="finora-btn finora-btn-soft finora-btn-sm"
          >
            <TrendingUp size={15} />
            Add income
          </button>

          <button
            type="button"
            onClick={() => openTransactionForm("expense")}
            className="finora-btn finora-btn-primary finora-btn-sm"
          >
            <Plus size={16} />
            Add transaction
          </button>
        </div>
      </section>

      {/* Range controls */}
      <section className="finora-card flex min-w-0 flex-col gap-3 p-3 sm:p-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="no-scrollbar flex min-w-0 items-center gap-2 overflow-x-auto">
          <span className="hidden shrink-0 items-center gap-1.5 pl-1 pr-1 text-xs font-semibold text-slate-500 sm:flex">
            <CalendarDays size={15} />
            Period
          </span>

          <div className="flex items-center gap-1 rounded-xl bg-slate-100/80 p-1" role="group" aria-label="Date range">
            {RANGE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setRangePreset(option.value)}
                aria-pressed={rangePreset === option.value}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-all ${
                  rangePreset === option.value
                    ? "bg-white text-emerald-800 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
          {rangePreset === "custom" && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={customStart}
                onChange={(event) => setCustomStart(event.target.value)}
                aria-label="Start date"
                className="finora-input h-9 min-h-9 w-[145px] px-2.5 text-xs"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(event) => setCustomEnd(event.target.value)}
                aria-label="End date"
                className="finora-input h-9 min-h-9 w-[145px] px-2.5 text-xs"
              />
            </div>
          )}

          <p
            className={`truncate text-xs font-medium ${
              range.invalid ? "text-amber-700" : "text-slate-500"
            }`}
            title={range.label}
          >
            {range.label}
          </p>
        </div>
      </section>

      {/* Errors */}
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="flex items-start gap-2.5">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            {transactionErrorMessage}
          </span>
          <button type="button" onClick={handleRefresh} className="finora-btn finora-btn-secondary finora-btn-sm">
            Try again
          </button>
        </div>
      )}

      {auxError && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-800 sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="flex items-start gap-2.5">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            {auxError}
          </span>
          <button type="button" onClick={loadAux} className="finora-btn finora-btn-secondary finora-btn-sm">
            Retry
          </button>
        </div>
      )}

      {range.invalid && rangePreset === "custom" && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Choose a start date and an end date. The start date must be on or before the end date.
        </div>
      )}

      {/* KPI cards */}
      <section aria-label="Financial summary" aria-busy={isInitialLoading} className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {kpiCards.map((card) => {
          const Icon = card.icon;

          return (
            <article
              key={card.key}
              className={`finora-card finora-card-hover relative min-w-0 overflow-hidden p-5 ${
                card.dark
                  ? "border-transparent !bg-[#0c1f2a] text-white shadow-[0_20px_44px_-28px_rgba(8,27,31,0.85)]"
                  : ""
              }`}
            >
              {card.dark && (
                <>
                  <span className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-emerald-400/15 blur-2xl" aria-hidden="true" />
                  <span className="pointer-events-none absolute bottom-0 right-5 h-20 w-20 rounded-full border border-white/[0.06]" aria-hidden="true" />
                </>
              )}

              <div className="relative flex items-start justify-between gap-3">
                <p className={`text-[12px] font-semibold ${card.dark ? "text-slate-300" : "text-slate-500"}`}>
                  {card.title}
                </p>
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    card.dark
                      ? "bg-white/[0.08] text-emerald-300 ring-1 ring-white/[0.06]"
                      : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  <Icon size={18} strokeWidth={1.9} />
                </span>
              </div>

              {isInitialLoading ? (
                <div className="relative mt-3 space-y-2.5">
                  <Skeleton className={`h-8 w-32 ${card.dark ? "!bg-white/10" : ""}`} />
                  <Skeleton className={`h-3 w-36 ${card.dark ? "!bg-white/10" : ""}`} />
                </div>
              ) : (
                <>
                  <p
                    className={`relative mt-3 break-words text-[25px] font-extrabold leading-none tracking-[-0.03em] tabular-nums ${
                      card.dark ? "text-white" : "text-slate-900"
                    }`}
                  >
                    {card.value}
                  </p>
                  <div className="relative mt-3.5 border-t border-slate-100/80 pt-3 dark:border-white/10"
                    style={card.dark ? { borderColor: "rgba(255,255,255,0.08)" } : undefined}
                  >
                    {card.note}
                    <p className={`mt-1 text-[11px] leading-4 ${card.dark ? "text-slate-400" : "text-slate-400"}`}>
                      {card.helper}
                    </p>
                  </div>
                </>
              )}
            </article>
          );
        })}
      </section>

      {/* Cash flow + financial health */}
      <section className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-12">
        <article className="finora-card min-w-0 p-5 sm:p-6 xl:col-span-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <PanelHeader
              icon={BarChart3}
              title="Cash flow"
              description={
                chartMode === "yearly"
                  ? "Income compared with expenses over the last five years"
                  : "Income compared with expenses across the selected period"
              }
            />

            <div className="flex w-fit shrink-0 rounded-xl bg-slate-100/80 p-1" role="group" aria-label="Cash flow grouping">
              {[
                { value: "monthly", label: "Monthly" },
                { value: "yearly", label: "Yearly" },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setChartMode(option.value)}
                  aria-pressed={chartMode === option.value}
                  className={`rounded-lg px-3 py-1.5 text-[11.5px] font-semibold transition-all ${
                    chartMode === option.value
                      ? "bg-white text-emerald-800 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="flex items-center gap-2 text-[11.5px] font-semibold text-slate-500">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
              Income
            </span>
            <span className="flex items-center gap-2 text-[11.5px] font-semibold text-slate-500">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
              Expenses
            </span>
            <span className="flex items-center gap-2 text-[11.5px] font-semibold text-slate-500">
              <span className="h-[2px] w-4 rounded-full bg-slate-700" />
              Net cash flow
            </span>
            {chartMode === "monthly" && monthlySeries.truncated && (
              <span className="finora-chip ml-auto">Showing last 12 months of range</span>
            )}
          </div>

          {isInitialLoading ? (
            <div className="mt-6 flex h-[300px] items-end gap-4 px-2" aria-hidden="true">
              {[45, 70, 52, 85, 62, 78].map((height, index) => (
                <div key={index} className="flex h-full flex-1 items-end gap-1.5">
                  <Skeleton className="w-1/2" style={{ height: `${height}%` }} />
                  <Skeleton className="w-1/2" style={{ height: `${height * 0.62}%` }} />
                </div>
              ))}
            </div>
          ) : !hasChartData ? (
            <div className="mt-6">
              <EmptyPanel
                icon={BarChart3}
                title="No cash flow to show yet"
                description="Add income or expenses in this period to see how money moves in and out."
                actionLabel="Add transaction"
                onAction={() => openTransactionForm("expense")}
              />
            </div>
          ) : (
            <div className="mt-4 h-[300px] min-w-0" role="img" aria-label="Cash flow chart comparing income, expenses and net cash flow">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 10, right: 6, left: -14, bottom: 0 }} barGap={4}>
                  <CartesianGrid vertical={false} stroke="#e9efec" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#687c78", fontSize: 11, fontWeight: 500 }}
                    dy={8}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#7b8f8a", fontSize: 11 }}
                    tickFormatter={(value) => formatCurrency(value, "INR", true)}
                    width={62}
                  />
                  <Tooltip content={<CashflowTooltip />} cursor={{ fill: "rgba(13, 122, 95, 0.05)", radius: 8 }} />
                  <Bar dataKey="income" name="Income" fill="#0d7a5f" radius={[6, 6, 0, 0]} maxBarSize={26} />
                  <Bar dataKey="expense" name="Expenses" fill="#f0a3a8" radius={[6, 6, 0, 0]} maxBarSize={26} />
                  <Line
                    type="monotone"
                    dataKey="net"
                    name="Net cash flow"
                    stroke="#1e3639"
                    strokeWidth={2}
                    dot={{ r: 3, fill: "#ffffff", stroke: "#1e3639", strokeWidth: 2 }}
                    activeDot={{ r: 5, fill: "#0d7a5f", stroke: "#ffffff", strokeWidth: 2 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>

        {/* Financial health */}
        <article className="finora-card min-w-0 p-5 sm:p-6 xl:col-span-4">
          <PanelHeader
            icon={Scale}
            title="Financial health"
            description={`A practical check-in for ${currentMonthLabel}`}
          />

          {isInitialLoading ? (
            <div className="mt-6 space-y-4">
              <Skeleton className="mx-auto h-32 w-32 rounded-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
            </div>
          ) : (
            <>
              <div className="mt-6 flex items-center justify-center">
                <div className="relative flex h-[156px] w-[156px] items-center justify-center">
                  <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90" aria-hidden="true">
                    <circle cx="80" cy="80" r="64" fill="none" stroke="#edf2ef" strokeWidth="12" />
                    <circle
                      cx="80"
                      cy="80"
                      r="64"
                      fill="none"
                      stroke={
                        financialHealth.tone === "emerald"
                          ? "#0d7a5f"
                          : financialHealth.tone === "blue"
                            ? "#2f6fde"
                            : financialHealth.tone === "amber"
                              ? "#d99a2b"
                              : "#e15b64"
                      }
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeDasharray={`${(financialHealth.score / 100) * 402.12} 402.12`}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-[34px] font-extrabold leading-none tracking-[-0.04em] text-slate-900 tabular-nums">
                      {financialHealth.score}
                    </span>
                    <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                      out of 100
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-3 text-center">
                <span className="finora-chip !bg-emerald-50 !text-emerald-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {financialHealth.label}
                </span>
                <p className="mx-auto mt-2.5 max-w-xs text-xs leading-5 text-slate-500">
                  {financialHealth.copy}
                </p>
              </div>

              <div className="mt-5 space-y-3.5 border-t border-slate-100 pt-4">
                {financialHealth.factors.map((factor) => {
                  const pct = factor.max > 0 ? Math.min(100, (factor.earned / factor.max) * 100) : 0;
                  return (
                    <div key={factor.label}>
                      <div className="flex items-center justify-between gap-2 text-[11.5px]">
                        <span className="font-semibold text-slate-700">{factor.label}</span>
                        <span className="font-bold tabular-nums text-slate-500">
                          {Math.round(pct)}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            pct >= 70 ? "bg-emerald-600" : pct >= 40 ? "bg-amber-500" : "bg-rose-400"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="mt-1 text-[10.5px] leading-4 text-slate-400">{factor.detail}</p>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </article>
      </section>

      {/* Spending breakdown, budgets, insights */}
      <section className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-12">
        {/* Spending breakdown */}
        <article className="finora-card min-w-0 p-5 sm:p-6 xl:col-span-5">
          <PanelHeader
            icon={Wallet}
            title="Spending breakdown"
            description={`Expense categories for the selected range`}
            action={
              <span className="finora-chip hidden sm:inline-flex">
                {categoryBreakdown.items.length} categories
              </span>
            }
          />

          {isInitialLoading ? (
            <div className="mt-6 grid grid-cols-1 items-center gap-5 sm:grid-cols-2">
              <Skeleton className="mx-auto h-44 w-44 rounded-full" />
              <div className="space-y-3">
                {[0, 1, 2, 3].map((item) => (
                  <Skeleton key={item} className="h-4 w-full" />
                ))}
              </div>
            </div>
          ) : categoryBreakdown.items.length === 0 ? (
            <div className="mt-5">
              <EmptyPanel
                icon={Wallet}
                title="No expenses in this period"
                description="Record an expense or choose a wider date range to see where your money goes."
                actionLabel="Add expense"
                onAction={() => openTransactionForm("expense")}
              />
            </div>
          ) : (
            <div className="mt-5 grid min-w-0 grid-cols-1 items-center gap-5 sm:grid-cols-[190px_minmax(0,1fr)]">
              <div className="relative mx-auto h-[190px] w-[190px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown.items}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={86}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {categoryBreakdown.items.map((item) => (
                        <Cell key={item.name} fill={item.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<PieTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                    Spent
                  </span>
                  <span className="mt-0.5 max-w-[110px] truncate text-base font-extrabold tracking-tight text-slate-900 tabular-nums">
                    {formatCurrency(fromPaise(categoryBreakdown.totalPaise), "INR", true)}
                  </span>
                </div>
              </div>

              <ul className="min-w-0 space-y-3">
                {categoryBreakdown.items.map((item) => (
                  <li key={item.name} className="min-w-0">
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: item.color }} />
                        <span className="truncate text-[12.5px] font-medium text-slate-700">{item.name}</span>
                      </span>
                      <span className="shrink-0 text-[12.5px] font-bold tabular-nums text-slate-800">
                        {formatCurrency(item.value)}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${Math.max(2, item.share)}%`, background: item.color }}
                        />
                      </div>
                      <span className="w-9 shrink-0 text-right text-[10.5px] font-semibold tabular-nums text-slate-400">
                        {item.share.toFixed(0)}%
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </article>

        {/* Budget utilisation */}
        <article className="finora-card min-w-0 p-5 sm:p-6 xl:col-span-4">
          <PanelHeader
            icon={Target}
            title="Budget utilisation"
            description={`${currentMonthLabel} category budgets`}
            action={
              <button
                type="button"
                onClick={() => navigate("/budgets")}
                className="hidden items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 sm:inline-flex"
              >
                Manage
                <ChevronRight size={14} />
              </button>
            }
          />

          {auxLoading && aux.budgets.length === 0 ? (
            <div className="mt-6 space-y-4">
              <Skeleton className="h-16 w-full" />
              {[0, 1, 2].map((item) => (
                <div key={item} className="space-y-2">
                  <Skeleton className="h-3.5 w-2/3" />
                  <Skeleton className="h-2 w-full" />
                </div>
              ))}
            </div>
          ) : budgetSummary.items.length === 0 ? (
            <div className="mt-5">
              <EmptyPanel
                icon={Target}
                title="No budgets for this month"
                description="Set category limits to see utilisation and get alerts before you overspend."
                actionLabel="Create a budget"
                onAction={() => navigate("/budgets")}
              />
            </div>
          ) : (
            <>
              <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                      Used this month
                    </p>
                    <p className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                      {formatCurrency(fromPaise(budgetSummary.totalSpentPaise))}
                    </p>
                  </div>
                  <p className="text-right text-[11.5px] text-slate-500">
                    of {formatCurrency(fromPaise(budgetSummary.totalLimitPaise))}
                  </p>
                </div>

                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200/70">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      budgetSummary.utilization > 100
                        ? "bg-rose-500"
                        : budgetSummary.utilization >= 80
                          ? "bg-amber-500"
                          : "bg-emerald-600"
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, budgetSummary.utilization))}%` }}
                  />
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-3 text-[11.5px]">
                  <span className="font-semibold text-slate-600">
                    {Math.round(budgetSummary.utilization)}% used
                  </span>
                  <span
                    className={`font-semibold ${
                      budgetSummary.remainingPaise >= 0 ? "text-emerald-700" : "text-rose-600"
                    }`}
                  >
                    {budgetSummary.remainingPaise >= 0
                      ? `${formatCurrency(fromPaise(budgetSummary.remainingPaise))} left`
                      : `${formatCurrency(fromPaise(Math.abs(budgetSummary.remainingPaise)))} over`}
                  </span>
                </div>
              </div>

              <div className="mt-5 space-y-4">
                {budgetSummary.items.slice(0, 4).map((budget) => {
                  const over = budget.overPaise > 0;
                  const pct = Math.min(100, Math.max(0, budget.percentage));

                  return (
                    <div key={budget.id}>
                      <div className="mb-1.5 flex items-center justify-between gap-3">
                        <span className="truncate text-[12.5px] font-semibold text-slate-700">
                          {budget.category}
                        </span>
                        <span className="shrink-0 text-[11.5px] font-medium text-slate-500 tabular-nums">
                          <span className={over ? "font-bold text-rose-600" : "font-bold text-slate-800"}>
                            {formatCurrency(fromPaise(budget.spentPaise), "INR", true)}
                          </span>{" "}
                          / {formatCurrency(fromPaise(budget.limitPaise), "INR", true)}
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            over ? "bg-rose-500" : budget.percentage >= 80 ? "bg-amber-500" : "bg-emerald-600"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className={`mt-1 text-[10.5px] font-medium ${over ? "text-rose-600" : "text-slate-400"}`}>
                        {over
                          ? `${formatCurrency(fromPaise(budget.overPaise))} over limit`
                          : `${formatCurrency(fromPaise(budget.remainingPaise))} remaining`}
                      </p>
                    </div>
                  );
                })}
              </div>

              {budgetSummary.items.length > 4 && (
                <button
                  type="button"
                  onClick={() => navigate("/budgets")}
                  className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  View all {budgetSummary.items.length} budgets
                  <ChevronRight size={14} />
                </button>
              )}
            </>
          )}
        </article>

        {/* Insights */}
        <article className="finora-card min-w-0 p-5 sm:p-6 lg:col-span-2 xl:col-span-3">
          <PanelHeader
            icon={Lightbulb}
            title="Financial insights"
            description="Patterns from your recorded activity"
          />

          {isInitialLoading ? (
            <div className="mt-5 space-y-3">
              {[0, 1, 2].map((item) => (
                <div key={item} className="rounded-xl border border-slate-100 p-3.5">
                  <Skeleton className="h-3.5 w-1/2" />
                  <Skeleton className="mt-2 h-3 w-full" />
                  <Skeleton className="mt-1.5 h-3 w-4/5" />
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {insights.map((insight, index) => {
                const Icon = insight.icon;
                const tone =
                  insight.tone === "rose"
                    ? "bg-rose-50 text-rose-600"
                    : insight.tone === "amber"
                      ? "bg-amber-50 text-amber-700"
                      : insight.tone === "blue"
                        ? "bg-sky-50 text-sky-700"
                        : "bg-emerald-50 text-emerald-700";

                return (
                  <div
                    key={`${insight.title}-${index}`}
                    className="rounded-xl border border-slate-100 bg-slate-50/50 p-3.5 transition-colors hover:border-slate-200 hover:bg-white"
                  >
                    <div className="flex items-start gap-3">
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tone}`}>
                        <Icon size={16} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-bold leading-5 text-slate-800">{insight.title}</p>
                        <p className="mt-1 text-[11.5px] leading-5 text-slate-500">{insight.text}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <p className="mt-4 flex items-start gap-1.5 text-[10.5px] leading-4 text-slate-400">
            <Info size={12} className="mt-0.5 shrink-0" />
            Insights use your recorded data and are not financial advice.
          </p>
        </article>
      </section>

      {/* Recent transactions + accounts and recurring */}
      <section className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-12">
        <article className="finora-card min-w-0 p-5 sm:p-6 xl:col-span-7">
          <PanelHeader
            icon={ReceiptText}
            title="Recent transactions"
            description="Your latest recorded money movements"
            action={
              <button
                type="button"
                onClick={() => navigate("/transactions")}
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                View all
                <ChevronRight size={14} />
              </button>
            }
          />

          {isInitialLoading ? (
            <div className="mt-5 space-y-3">
              {[0, 1, 2, 3, 4].map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3.5 w-2/5" />
                    <Skeleton className="h-3 w-1/4" />
                  </div>
                  <Skeleton className="h-4 w-20" />
                </div>
              ))}
            </div>
          ) : recentTransactions.length === 0 ? (
            <div className="mt-5">
              <EmptyPanel
                icon={ReceiptText}
                title="No transactions yet"
                description="Record your first income or expense to bring this dashboard to life."
                actionLabel="Add transaction"
                onAction={() => openTransactionForm("expense")}
              />
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {recentTransactions.map((transaction) => {
                const id = transaction._id ?? transaction.id;
                const isIncome = transaction.type === "income";

                return (
                  <li key={id} className="group flex items-center gap-3 py-3 first:pt-1 last:pb-0">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        isIncome ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"
                      }`}
                    >
                      {isIncome ? <TrendingUp size={17} /> : <TrendingDown size={17} />}
                    </span>

                    <button
                      type="button"
                      onClick={() => openEditForm(transaction)}
                      className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 rounded-lg"
                    >
                      <span className="block truncate text-[13px] font-semibold text-slate-800 group-hover:text-emerald-800">
                        {transaction.title || transaction.name || "Untitled transaction"}
                      </span>
                      <span className="mt-0.5 block truncate text-[11.5px] text-slate-500">
                        {getCategoryName(transaction)} · {longDate(transaction._date)}
                      </span>
                    </button>

                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`text-[13px] font-bold tabular-nums ${
                          isIncome ? "text-emerald-700" : "text-slate-800"
                        }`}
                      >
                        {formatSigned(transaction._paise, transaction.type)}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditForm(transaction)}
                        aria-label={`Edit ${transaction.title || "transaction"}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 opacity-100 transition hover:bg-slate-100 hover:text-emerald-700 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                      >
                        <Pencil size={14} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </article>

        <div className="min-w-0 space-y-5 xl:col-span-5">
          {/* Account balances */}
          <article className="finora-card min-w-0 p-5 sm:p-6">
            <PanelHeader
              icon={Landmark}
              title="Account balances"
              description="Bank, cash and credit card positions"
              action={
                <button
                  type="button"
                  onClick={() => navigate("/banking")}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  Banking
                  <ChevronRight size={14} />
                </button>
              }
            />

            {auxLoading && aux.accounts.length === 0 && aux.cards.length === 0 ? (
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            ) : accountSummary.accounts.length === 0 && accountSummary.cards.length === 0 ? (
              <div className="mt-5">
                <EmptyPanel
                  icon={Landmark}
                  title="No accounts added"
                  description="Add a bank or cash account to track real balances and transfers."
                  actionLabel="Add account"
                  onAction={() => navigate("/banking/accounts/add")}
                />
              </div>
            ) : (
              <>
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800">
                      <Wallet size={13} />
                      Available balance
                    </p>
                    <p className="mt-2 break-words text-xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                      {formatCurrency(fromPaise(accountSummary.liquidPaise))}
                    </p>
                    <p className="mt-1 text-[10.5px] text-emerald-800/70">
                      {accountSummary.accounts.length} active account{accountSummary.accounts.length === 1 ? "" : "s"} in INR
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                      <CreditCard size={13} />
                      Card outstanding
                    </p>
                    <p className="mt-2 break-words text-xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                      {formatCurrency(fromPaise(accountSummary.outstandingPaise))}
                    </p>
                    <p className="mt-1 text-[10.5px] text-slate-500">
                      {accountSummary.cards.length} credit card{accountSummary.cards.length === 1 ? "" : "s"}
                    </p>
                  </div>
                </div>

                <ul className="mt-4 space-y-2.5">
                  {accountSummary.accounts.slice(0, 3).map((account) => (
                    <li
                      key={account._id || account.id}
                      className="flex items-center justify-between gap-3 rounded-xl px-1 py-1.5"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
                          {account.accountType === "Cash" || account.accountType === "Cash Wallet" ? (
                            <Wallet size={15} />
                          ) : (
                            <Landmark size={15} />
                          )}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[12.5px] font-semibold text-slate-800">
                            {account.accountName}
                          </span>
                          <span className="block truncate text-[10.5px] text-slate-400">
                            {account.bankName} · {account.accountType}
                            {account.lastFour ? ` · ••${account.lastFour}` : ""}
                          </span>
                        </span>
                      </span>
                      <span className="shrink-0 text-[12.5px] font-bold text-slate-800 tabular-nums">
                        {formatCurrency(account.currentBalance, account.currency || "INR")}
                      </span>
                    </li>
                  ))}
                </ul>

                {accountSummary.hasForeignCurrency && (
                  <p className="mt-3 text-[10.5px] leading-4 text-slate-400">
                    Totals above include INR accounts only. Foreign-currency balances are listed separately in Banking.
                  </p>
                )}
              </>
            )}
          </article>

          {/* Upcoming recurring */}
          <article className="finora-card min-w-0 p-5 sm:p-6">
            <PanelHeader
              icon={Repeat2}
              title="Upcoming recurring payments"
              description="Active schedules ordered by next due date"
              action={
                <button
                  type="button"
                  onClick={() => navigate("/recurring")}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  Manage
                  <ChevronRight size={14} />
                </button>
              }
            />

            {auxLoading && aux.recurring.length === 0 ? (
              <div className="mt-5 space-y-3">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="flex items-center gap-3">
                    <Skeleton className="h-9 w-9 rounded-xl" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3.5 w-1/2" />
                      <Skeleton className="h-3 w-1/3" />
                    </div>
                    <Skeleton className="h-4 w-16" />
                  </div>
                ))}
              </div>
            ) : recurringSummary.upcoming.length === 0 ? (
              <div className="mt-5">
                <EmptyPanel
                  icon={Repeat2}
                  title="No active recurring schedules"
                  description="Add rent, subscriptions or salary so due dates and reminders stay visible."
                  actionLabel="Add recurring"
                  onAction={() => navigate("/recurring")}
                />
              </div>
            ) : (
              <>
                <ul className="mt-4 space-y-2">
                  {recurringSummary.upcoming.map((record) => {
                    const id = record._id || record.id;
                    const isIncome = record.type === "income";
                    const days = record.days;
                    const timing =
                      days === null
                        ? ""
                        : days < 0
                          ? `${Math.abs(days)}d overdue`
                          : days === 0
                            ? "Due today"
                            : days === 1
                              ? "Due tomorrow"
                              : `In ${days} days`;
                    const urgent = days !== null && days <= 3;
                    const overdue = days !== null && days < 0;

                    return (
                      <li
                        key={id}
                        className="flex items-center gap-3 rounded-xl border border-transparent px-1 py-2 transition-colors hover:border-slate-100 hover:bg-slate-50/70"
                      >
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            isIncome ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {isIncome ? <TrendingUp size={16} /> : <Clock size={16} />}
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[12.5px] font-semibold text-slate-800">
                            {record.title || "Recurring payment"}
                          </span>
                          <span className="mt-0.5 block truncate text-[10.5px] text-slate-400">
                            {getFrequencyLabel(record.frequency)} · {shortDate(record.date)}
                          </span>
                        </span>

                        <span className="shrink-0 text-right">
                          <span
                            className={`block text-[12.5px] font-bold tabular-nums ${
                              isIncome ? "text-emerald-700" : "text-slate-800"
                            }`}
                          >
                            {isIncome ? "+" : "−"}
                            {formatCurrency(record.amount)}
                          </span>
                          <span
                            className={`mt-0.5 block text-[10px] font-semibold ${
                              overdue ? "text-rose-600" : urgent ? "text-amber-600" : "text-slate-400"
                            }`}
                          >
                            {timing}
                          </span>
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5 text-[11px]">
                  <span className="text-slate-500">
                    Estimated monthly expense load
                  </span>
                  <span className="font-bold text-slate-700 tabular-nums">
                    {formatCurrency(fromPaise(recurringSummary.monthlyExpenseLoadPaise))}
                  </span>
                </div>
              </>
            )}
          </article>
        </div>
      </section>

      {/* Footer note */}
      <footer className="flex flex-col items-start justify-between gap-2 border-t border-slate-200/80 pb-2 pt-5 text-[11px] text-slate-400 sm:flex-row sm:items-center">
        <span>Finora Personal Finance · Figures are based on your recorded accounts and transactions.</span>
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 size={13} className="text-emerald-600" />
          Transfers are excluded from income and expenses
        </span>
      </footer>

      <TransactionForm
        open={formOpen}
        transaction={selectedTransaction}
        initialType={initialType}
        onSubmit={handleSubmitTransaction}
        onClose={closeTransactionForm}
        loading={saving}
      />
    </div>
  );
}
