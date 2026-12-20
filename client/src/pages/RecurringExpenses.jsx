import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarClock,
  CircleDollarSign,
  Plus,
  RefreshCw,
  Trash2,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  X,
  AlertCircle,
  Wallet,
  TrendingUp,
  TrendingDown,
  Clock,
  Pencil,
  History,
  Bell,
  Loader2,
  Repeat2,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Tag,
  FileText,
} from "lucide-react";

import useExpense from "../hooks/useExpense";
import formatCurrency from "../utils/formatCurrency";
import ConfirmDialog from "../components/common/ConfirmDialog";
import {
  getRecurringTransactions,
  createRecurringTransaction,
  updateRecurringTransaction,
  markRecurringPaid,
  deleteRecurringTransaction,
} from "../services/recurringTransactionApi";

const EXPENSE_CATEGORIES = [
  "Bills",
  "Rent",
  "Subscription",
  "Food",
  "Groceries",
  "Transport",
  "Shopping",
  "Entertainment",
  "Health",
  "Education",
  "Investment",
  "Other",
];

const INCOME_CATEGORIES = ["Salary", "Freelance", "Business", "Investment", "Rent", "Other"];

const FREQUENCY_OPTIONS = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

const FILTER_OPTIONS = [
  { value: "all", label: "All schedules" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "due", label: "Due soon" },
  { value: "expense", label: "Expenses" },
  { value: "income", label: "Income" },
];

const toPaise = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number * 100) : 0;
};

const fromPaise = (value) => (Number(value) || 0) / 100;

const localDateString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const parseDate = (value) => {
  if (!value) return null;
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const dateInputValue = (value) => {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  const date = parseDate(value);
  return date ? localDateString(date) : "";
};

const formatDate = (value) => {
  const date = parseDate(dateInputValue(value) || value);
  if (!date) return "Not available";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

const startOfToday = () => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
};

const daysUntil = (value) => {
  const date = parseDate(value);
  if (!date) return null;
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((target - startOfToday()) / 86400000);
};

const frequencyLabel = (frequency) => {
  const item = FREQUENCY_OPTIONS.find((option) => option.value === frequency);
  return item ? item.label : "Monthly";
};

// Convert a schedule to its monthly equivalent in paise.
const monthlyEquivalentPaise = (record) => {
  const amount = toPaise(record.amount);
  switch (String(record.frequency || "monthly").toLowerCase()) {
    case "daily":
      return Math.round((amount * 365) / 12);
    case "weekly":
      return Math.round((amount * 52) / 12);
    case "yearly":
      return Math.round(amount / 12);
    case "monthly":
    default:
      return amount;
  }
};

const getInitialForm = () => ({
  title: "",
  amount: "",
  type: "expense",
  category: "Bills",
  frequency: "monthly",
  date: localDateString(new Date()),
  endDate: "",
  note: "",
});

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

const getDueInfo = (record) => {
  if (!record.isActive) {
    return { text: "Paused", tone: "bg-slate-100 text-slate-600", urgent: false, days: null };
  }

  const days = daysUntil(record.nextDueDate);

  if (days === null) {
    return { text: "Date unavailable", tone: "bg-amber-50 text-amber-700", urgent: false, days };
  }

  if (days < 0) {
    return {
      text: `Overdue by ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"}`,
      tone: "bg-rose-50 text-rose-700",
      urgent: true,
      days,
    };
  }

  if (days === 0) {
    return { text: "Due today", tone: "bg-amber-50 text-amber-800", urgent: true, days };
  }

  if (days === 1) {
    return { text: "Due tomorrow", tone: "bg-amber-50 text-amber-800", urgent: true, days };
  }

  if (days <= 3) {
    return { text: `Due in ${days} days`, tone: "bg-amber-50 text-amber-800", urgent: true, days };
  }

  return {
    text: `In ${days} day${days === 1 ? "" : "s"}`,
    tone: "bg-emerald-50 text-emerald-700",
    urgent: false,
    days,
  };
};

function SummaryCard({ label, value, detail, icon: Icon, tone, loading }) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-700",
    rose: "bg-rose-50 text-rose-600",
    navy: "bg-slate-100 text-slate-700",
    amber: "bg-amber-50 text-amber-700",
  };

  return (
    <article className="finora-card finora-card-hover min-w-0 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-500">{label}</p>
          {loading ? (
            <div className="finora-skeleton mt-3 h-7 w-24" />
          ) : (
            <p className="mt-2.5 break-words text-[22px] font-extrabold leading-none tracking-[-0.03em] text-slate-900 tabular-nums">
              {value}
            </p>
          )}
          <p className="mt-2.5 text-[11px] text-slate-400">{detail}</p>
        </div>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
          <Icon size={19} strokeWidth={1.9} />
        </span>
      </div>
    </article>
  );
}

export default function RecurringExpenses() {
  const { transactions = [], fetchTransactions } = useExpense();

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState("all");
  const [processingId, setProcessingId] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(getInitialForm);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [historyRecord, setHistoryRecord] = useState(null);

  const loadRecords = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const response = await getRecurringTransactions();
      setRecords(Array.isArray(response) ? response : []);
    } catch (err) {
      setError(getErrorMessage(err, "Recurring transactions could not be loaded. Please try again."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    if (!historyRecord) return;
    const fresh = records.find(
      (item) => String(item._id || item.id) === String(historyRecord._id || historyRecord.id)
    );
    if (fresh) setHistoryRecord(fresh);
  }, [records, historyRecord]);

  useEffect(() => {
    if (!historyRecord) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleEscape = (event) => {
      if (event.key === "Escape") setHistoryRecord(null);
    };
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [historyRecord]);

  const activeRecords = useMemo(() => records.filter((record) => record.isActive), [records]);

  const monthlyExpensePaise = useMemo(
    () =>
      activeRecords
        .filter((record) => record.type === "expense")
        .reduce((sum, record) => sum + monthlyEquivalentPaise(record), 0),
    [activeRecords]
  );

  const monthlyIncomePaise = useMemo(
    () =>
      activeRecords
        .filter((record) => record.type === "income")
        .reduce((sum, record) => sum + monthlyEquivalentPaise(record), 0),
    [activeRecords]
  );

  const dueSoonCount = useMemo(
    () =>
      activeRecords.filter((record) => {
        const days = daysUntil(record.nextDueDate);
        return days !== null && days <= 3;
      }).length,
    [activeRecords]
  );

  const filteredRecords = useMemo(() => {
    const list = records.filter((record) => {
      if (filter === "active") return record.isActive;
      if (filter === "paused") return !record.isActive;
      if (filter === "expense") return record.type === "expense";
      if (filter === "income") return record.type === "income";
      if (filter === "due") {
        const days = daysUntil(record.nextDueDate);
        return record.isActive && days !== null && days <= 3;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const dateA = parseDate(a.nextDueDate)?.getTime() ?? Infinity;
      const dateB = parseDate(b.nextDueDate)?.getTime() ?? Infinity;
      return dateA - dateB;
    });
  }, [records, filter]);

  const historyTransactions = useMemo(() => {
    if (!historyRecord) return [];
    const id = String(historyRecord._id || historyRecord.id);
    return [...(Array.isArray(transactions) ? transactions : [])]
      .filter((transaction) => String(transaction?.recurringId || "") === id)
      .sort(
        (a, b) =>
          (parseDate(b.date || b.createdAt)?.getTime() || 0) -
          (parseDate(a.date || a.createdAt)?.getTime() || 0)
      );
  }, [historyRecord, transactions]);

  const paymentMeta = useMemo(() => {
    const map = new Map();
    (Array.isArray(transactions) ? transactions : []).forEach((transaction) => {
      const key = String(transaction?.recurringId || "");
      if (!key) return;
      const date = parseDate(transaction.date || transaction.createdAt);
      const current = map.get(key) || { count: 0, lastDate: null };
      current.count += 1;
      if (date && (!current.lastDate || date > current.lastDate)) current.lastDate = date;
      map.set(key, current);
    });
    return map;
  }, [transactions]);

  const categoryOptions = form.type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const openCreate = () => {
    setEditing(null);
    setForm(getInitialForm());
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (record) => {
    setEditing(record);
    setForm({
      title: record.title || "",
      amount: record.amount != null ? String(record.amount) : "",
      type: record.type === "income" ? "income" : "expense",
      category: record.category || (record.type === "income" ? "Salary" : "Bills"),
      frequency: FREQUENCY_OPTIONS.some((option) => option.value === record.frequency)
        ? record.frequency
        : "monthly",
      date: dateInputValue(record.nextDueDate) || localDateString(new Date()),
      endDate: dateInputValue(record.endDate),
      note: record.note || "",
    });
    setFormError("");
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setEditing(null);
    setFormError("");
  };

  const updateForm = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFormError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    setFormError("");
    const title = form.title.trim();
    const amount = Number(form.amount);

    if (!title) {
      setFormError("Enter a title for this schedule.");
      return;
    }

    if (title.length > 100) {
      setFormError("Title must be 100 characters or fewer.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError("Amount must be greater than zero.");
      return;
    }

    if (Math.round(amount * 100) !== amount * 100) {
      setFormError("Amount can have at most two decimal places.");
      return;
    }

    if (!form.date) {
      setFormError(editing ? "Choose the next due date." : "Choose the first due date.");
      return;
    }

    if (form.endDate && form.endDate < form.date) {
      setFormError("End date cannot be before the due date.");
      return;
    }

    if (!FREQUENCY_OPTIONS.some((option) => option.value === form.frequency)) {
      setFormError("Choose a valid frequency.");
      return;
    }

    setSaving(true);

    try {
      let savedRecord;

      if (editing) {
        const id = editing._id || editing.id;
        savedRecord = await updateRecurringTransaction(id, {
          title,
          amount,
          type: form.type,
          category: form.category,
          frequency: form.frequency,
          nextDueDate: form.date,
          endDate: form.endDate || null,
          note: form.note.trim(),
        });
        setNotice(`"${title}" was updated.`);
      } else {
        savedRecord = await createRecurringTransaction({
          title,
          amount,
          type: form.type,
          category: form.category,
          frequency: form.frequency,
          startDate: form.date,
          endDate: form.endDate || null,
          note: form.note.trim(),
        });
        setNotice(`"${title}" was scheduled. The first occurrence is ${formatDate(form.date)}.`);
      }

      if (savedRecord) {
        setRecords((previous) => {
          const id = savedRecord._id || savedRecord.id;
          const exists = previous.some((item) => String(item._id || item.id) === String(id));
          if (exists) {
            return previous.map((item) =>
              String(item._id || item.id) === String(id) ? { ...item, ...savedRecord } : item
            );
          }
          return [...previous, savedRecord];
        });
      } else {
        await loadRecords(true);
      }

      setFormOpen(false);
      setEditing(null);
    } catch (err) {
      setFormError(getErrorMessage(err, "Unable to save this recurring schedule."));
    } finally {
      setSaving(false);
    }
  };

  const handleMarkPaid = async (record) => {
    const id = record._id || record.id;
    if (!id || processingId) return;

    setProcessingId(id);
    setError("");
    setNotice("");

    try {
      const response = await markRecurringPaid(id);
      const updatedRecord = response?.record;

      if (updatedRecord) {
        setRecords((previous) =>
          previous.map((item) =>
            String(item._id || item.id) === String(id) ? { ...item, ...updatedRecord } : item
          )
        );
      } else {
        await loadRecords(true);
      }

      if (response?.transaction) {
        setNotice(
          `"${record.title}" was recorded as a transaction. Next due date is ${formatDate(
            updatedRecord?.nextDueDate
          )}.`
        );
      } else {
        setNotice(`"${record.title}" was processed.`);
      }

      await fetchTransactions?.();
      window.dispatchEvent(new CustomEvent("finora:notifications-changed"));
    } catch (err) {
      setError(getErrorMessage(err, "Unable to record this payment."));
      await loadRecords(true);
    } finally {
      setProcessingId(null);
    }
  };

  const handleToggleActive = async (record) => {
    const id = record._id || record.id;
    if (!id || processingId) return;

    setProcessingId(id);
    setError("");
    setNotice("");

    try {
      const updated = await updateRecurringTransaction(id, { isActive: !record.isActive });

      if (updated) {
        setRecords((previous) =>
          previous.map((item) =>
            String(item._id || item.id) === String(id) ? { ...item, ...updated } : item
          )
        );
      } else {
        await loadRecords(true);
      }

      setNotice(
        record.isActive
          ? `"${record.title}" was paused. Existing transactions were kept.`
          : `"${record.title}" was resumed.`
      );
    } catch (err) {
      setError(getErrorMessage(err, "Unable to update this schedule."));
    } finally {
      setProcessingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    const id = deleteTarget._id || deleteTarget.id;

    setDeleting(true);
    setError("");

    try {
      await deleteRecurringTransaction(id);
      setRecords((previous) =>
        previous.filter((item) => String(item._id || item.id) !== String(id))
      );
      if (String(historyRecord?._id || historyRecord?.id) === String(id)) setHistoryRecord(null);
      setNotice(`"${deleteTarget.title}" was deleted. Existing transactions were kept.`);
      setDeleteTarget(null);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to delete this recurring schedule."));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const initialLoading = loading && records.length === 0;

  return (
    <div className="finora-fade-up min-w-0 space-y-5">
      <header className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="finora-eyebrow">Bills &amp; schedules</p>
          <h1 className="mt-1.5 text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-slate-900 sm:text-[30px]">
            Recurring transactions
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">
            Manage rent, subscriptions, EMIs and recurring income. Each due occurrence becomes a real
            transaction and updates your totals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => loadRecords(true)}
            disabled={refreshing || loading}
            className="finora-btn finora-btn-secondary finora-btn-sm"
          >
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
          <button type="button" onClick={openCreate} className="finora-btn finora-btn-primary finora-btn-sm">
            <Plus size={16} />
            Add schedule
          </button>
        </div>
      </header>

      {(error || notice) && (
        <div
          role={error ? "alert" : "status"}
          className={`flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-sm ${
            error
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          <span className="flex items-start gap-2.5">
            {error ? (
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
            ) : (
              <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
            )}
            {error || notice}
          </span>
          <div className="flex shrink-0 items-center gap-2">
            {error && (
              <button
                type="button"
                onClick={() => loadRecords(true)}
                className="rounded-lg px-2 py-1 text-xs font-semibold underline underline-offset-2"
              >
                Retry
              </button>
            )}
            <button
              type="button"
              aria-label="Dismiss message"
              onClick={() => {
                setError("");
                setNotice("");
              }}
              className="rounded-lg p-0.5 opacity-60 transition hover:bg-black/5 hover:opacity-100"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {dueSoonCount > 0 && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-start gap-2.5 text-sm text-amber-900">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Bell size={16} />
            </span>
            <span>
              <span className="block font-semibold">
                {dueSoonCount} schedule{dueSoonCount === 1 ? "" : "s"} due within 3 days or overdue
              </span>
              <span className="mt-0.5 block text-xs text-amber-800/80">
                Mark them paid once processed, or pause a schedule you no longer use.
              </span>
            </span>
          </span>
          <button
            type="button"
            onClick={() => setFilter("due")}
            className="finora-btn finora-btn-secondary finora-btn-sm shrink-0"
          >
            Review due
          </button>
        </div>
      )}

      <section className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Recurring summary">
        <SummaryCard
          label="Active schedules"
          value={String(activeRecords.length)}
          detail={`${records.length - activeRecords.length} paused`}
          icon={Repeat2}
          tone="navy"
          loading={initialLoading}
        />
        <SummaryCard
          label="Monthly expense load"
          value={formatCurrency(fromPaise(monthlyExpensePaise))}
          detail="Recurring expenses normalized per month"
          icon={Wallet}
          tone="rose"
          loading={initialLoading}
        />
        <SummaryCard
          label="Monthly recurring income"
          value={formatCurrency(fromPaise(monthlyIncomePaise))}
          detail="Expected recurring income per month"
          icon={TrendingUp}
          tone="emerald"
          loading={initialLoading}
        />
        <SummaryCard
          label="Needs attention"
          value={String(dueSoonCount)}
          detail="Due within 3 days or overdue"
          icon={Clock}
          tone="amber"
          loading={initialLoading}
        />
      </section>

      <section className="finora-card min-w-0 overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Your schedules</h2>
            <p className="mt-0.5 text-[11.5px] text-slate-500">
              Sorted by next due date. Daily, weekly, monthly and yearly cycles are supported.
            </p>
          </div>

          <div className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-xl bg-slate-100/80 p-1" role="group" aria-label="Filter schedules">
            {FILTER_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setFilter(option.value)}
                aria-pressed={filter === option.value}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-[11.5px] font-semibold transition ${
                  filter === option.value
                    ? "bg-white text-emerald-800 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {initialLoading ? (
          <div className="space-y-3 p-4 sm:p-5">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3.5">
                <div className="finora-skeleton h-11 w-11 rounded-2xl" />
                <div className="flex-1 space-y-2">
                  <div className="finora-skeleton h-3.5 w-2/5" />
                  <div className="finora-skeleton h-3 w-1/4" />
                </div>
                <div className="finora-skeleton hidden h-8 w-24 sm:block" />
              </div>
            ))}
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center px-5 py-12 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <CalendarClock size={25} />
            </span>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              {records.length === 0 ? "No recurring schedules yet" : "No schedules match this filter"}
            </h3>
            <p className="mt-1.5 max-w-md text-sm leading-6 text-slate-500">
              {records.length === 0
                ? "Add a recurring bill, subscription or salary. We will record each due occurrence automatically."
                : "Try a different filter or view all schedules."}
            </p>
            <button
              type="button"
              onClick={records.length === 0 ? openCreate : () => setFilter("all")}
              className="finora-btn finora-btn-primary finora-btn-sm mt-5"
            >
              {records.length === 0 ? (
                <>
                  <Plus size={16} />
                  Add schedule
                </>
              ) : (
                "View all schedules"
              )}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredRecords.map((record) => {
              const id = record._id || record.id;
              const isProcessing = processingId === id;
              const isIncome = record.type === "income";
              const due = getDueInfo(record);
              const paidMeta = paymentMeta.get(String(id)) || { count: 0, lastDate: null };

              return (
                <article
                  key={id}
                  className="flex flex-col gap-4 p-4 transition-colors hover:bg-slate-50/60 sm:p-5 xl:flex-row xl:items-center xl:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                        isIncome ? "bg-emerald-50 text-emerald-700" : "bg-sky-50 text-sky-700"
                      }`}
                    >
                      {isIncome ? <ArrowDownLeft size={20} /> : <CalendarClock size={20} />}
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="break-words text-[14px] font-bold text-slate-900">
                          {record.title || "Recurring schedule"}
                        </h3>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            record.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {record.isActive ? "Active" : "Paused"}
                        </span>
                      </div>

                      <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Tag size={12} />
                          {record.category || "Other"}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Repeat2 size={12} />
                          {frequencyLabel(record.frequency)}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className={isIncome ? "text-emerald-700" : "text-rose-600"}>
                          {isIncome ? "Income" : "Expense"}
                        </span>
                      </p>

                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${due.tone}`}>
                          <Clock size={12} />
                          {due.text}
                        </span>
                        <span className="text-[11.5px] text-slate-500">
                          Next due{" "}
                          <span className="font-semibold text-slate-700">
                            {formatDate(record.nextDueDate)}
                          </span>
                        </span>
                      </div>

                      {record.note && (
                        <p className="mt-2 flex items-start gap-1.5 break-words text-[11.5px] leading-5 text-slate-400">
                          <FileText size={12} className="mt-0.5 shrink-0" />
                          {record.note}
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={() => setHistoryRecord(record)}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-lg text-[11.5px] font-semibold text-emerald-700 transition hover:text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                      >
                        <History size={13} />
                        {paidMeta.count > 0
                          ? `${paidMeta.count} payment${paidMeta.count === 1 ? "" : "s"} recorded · Last ${formatDate(paidMeta.lastDate)}`
                          : "View payment history"}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:pl-[56px] xl:justify-end xl:pl-0">
                    <div className="sm:text-right">
                      <p
                        className={`text-[18px] font-extrabold tracking-tight tabular-nums ${
                          isIncome ? "text-emerald-700" : "text-slate-900"
                        } ${!record.isActive ? "opacity-60" : ""}`}
                      >
                        {isIncome ? "+" : "−"}
                        {formatCurrency(record.amount)}
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-slate-400">
                        per {frequencyLabel(record.frequency).toLowerCase().replace("ly", "") === "dai" ? "day" : frequencyLabel(record.frequency).toLowerCase().replace("ly", "")}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {record.isActive && (
                        <button
                          type="button"
                          onClick={() => handleMarkPaid(record)}
                          disabled={isProcessing}
                          className="finora-btn finora-btn-primary finora-btn-sm"
                        >
                          {isProcessing ? (
                            <Loader2 size={15} className="animate-spin" />
                          ) : (
                            <CheckCircle2 size={15} />
                          )}
                          Mark paid
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleToggleActive(record)}
                        disabled={isProcessing}
                        title={record.isActive ? "Pause schedule" : "Resume schedule"}
                        aria-label={record.isActive ? `Pause ${record.title}` : `Resume ${record.title}`}
                        className="finora-icon-btn !h-9 !w-9 !rounded-[10px]"
                      >
                        {record.isActive ? <PauseCircle size={17} /> : <PlayCircle size={17} />}
                      </button>

                      <button
                        type="button"
                        onClick={() => openEdit(record)}
                        disabled={isProcessing}
                        title="Edit schedule"
                        aria-label={`Edit ${record.title}`}
                        className="finora-icon-btn !h-9 !w-9 !rounded-[10px]"
                      >
                        <Pencil size={15} />
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeleteTarget(record)}
                        disabled={isProcessing}
                        title="Delete schedule"
                        aria-label={`Delete ${record.title}`}
                        className="finora-icon-btn !h-9 !w-9 !rounded-[10px] hover:!border-rose-200 hover:!bg-rose-50 hover:!text-rose-600"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Create / edit schedule modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) closeForm();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="schedule-modal-title"
            className="animate-in zoom-in-95 flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6 sm:py-5">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <CalendarClock size={19} />
                </span>
                <div>
                  <p className="finora-eyebrow">Recurring schedule</p>
                  <h2 id="schedule-modal-title" className="mt-1 text-lg font-extrabold tracking-tight text-slate-900">
                    {editing ? "Edit recurring schedule" : "Add recurring schedule"}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Set the amount, cycle and next due date.
                  </p>
                </div>
              </div>
              <button type="button" onClick={closeForm} disabled={saving} aria-label="Close form" className="finora-icon-btn">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="min-h-0 flex-1 overflow-y-auto">
              <div className="space-y-4 p-5 sm:p-6">
                <div>
                  <label htmlFor="schedule-title" className="finora-label">
                    Title
                  </label>
                  <input
                    id="schedule-title"
                    value={form.title}
                    onChange={(event) => updateForm("title", event.target.value)}
                    maxLength={100}
                    placeholder="e.g. House rent"
                    autoFocus
                    disabled={saving}
                    className="finora-input"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="schedule-amount" className="finora-label">
                      Amount (₹)
                    </label>
                    <input
                      id="schedule-amount"
                      type="number"
                      inputMode="decimal"
                      min="0.01"
                      step="0.01"
                      value={form.amount}
                      onChange={(event) => updateForm("amount", event.target.value)}
                      placeholder="0.00"
                      disabled={saving}
                      className="finora-input"
                    />
                  </div>

                  <div>
                    <span className="finora-label">Type</span>
                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        { value: "expense", label: "Expense", icon: ArrowUpRight },
                        { value: "income", label: "Income", icon: ArrowDownLeft },
                      ].map((option) => {
                        const Icon = option.icon;
                        const active = form.type === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            aria-pressed={active}
                            disabled={saving}
                            onClick={() => {
                              setForm((current) => ({
                                ...current,
                                type: option.value,
                                category:
                                  option.value === "income"
                                    ? INCOME_CATEGORIES.includes(current.category)
                                      ? current.category
                                      : "Salary"
                                    : EXPENSE_CATEGORIES.includes(current.category)
                                      ? current.category
                                      : "Bills",
                              }));
                              setFormError("");
                            }}
                            className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl border px-3 text-[13px] font-semibold transition ${
                              active
                                ? option.value === "income"
                                  ? "border-emerald-300 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/10"
                                  : "border-rose-200 bg-rose-50 text-rose-700 ring-2 ring-rose-500/10"
                                : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                            }`}
                          >
                            <Icon size={15} />
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="schedule-category" className="finora-label">
                      Category
                    </label>
                    <select
                      id="schedule-category"
                      value={form.category}
                      onChange={(event) => updateForm("category", event.target.value)}
                      disabled={saving}
                      className="finora-input"
                    >
                      {categoryOptions.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="schedule-frequency" className="finora-label">
                      Frequency
                    </label>
                    <select
                      id="schedule-frequency"
                      value={form.frequency}
                      onChange={(event) => updateForm("frequency", event.target.value)}
                      disabled={saving}
                      className="finora-input"
                    >
                      {FREQUENCY_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="schedule-date" className="finora-label">
                      {editing ? "Next due date" : "First due date"}
                    </label>
                    <input
                      id="schedule-date"
                      type="date"
                      value={form.date}
                      onChange={(event) => updateForm("date", event.target.value)}
                      disabled={saving}
                      className="finora-input"
                    />
                  </div>

                  <div>
                    <label htmlFor="schedule-end" className="finora-label">
                      End date <span className="font-normal text-slate-400">(optional)</span>
                    </label>
                    <input
                      id="schedule-end"
                      type="date"
                      value={form.endDate}
                      min={form.date || undefined}
                      onChange={(event) => updateForm("endDate", event.target.value)}
                      disabled={saving}
                      className="finora-input"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="schedule-note" className="finora-label">
                    Note <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <textarea
                    id="schedule-note"
                    rows={2}
                    maxLength={500}
                    value={form.note}
                    onChange={(event) => updateForm("note", event.target.value)}
                    placeholder="e.g. Paid from salary account"
                    disabled={saving}
                    className="finora-input resize-y"
                  />
                </div>

                <div className="flex items-start gap-2.5 rounded-xl border border-sky-100 bg-sky-50/70 p-3.5 text-xs leading-5 text-sky-800">
                  <CircleDollarSign size={15} className="mt-0.5 shrink-0" />
                  <span>
                    A due schedule creates one real transaction for each occurrence. Duplicate
                    occurrences are blocked by the server, so marking paid twice is safe.
                  </span>
                </div>

                {formError && (
                  <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    {formError}
                  </div>
                )}
              </div>

              <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                <button type="button" onClick={closeForm} disabled={saving} className="finora-btn finora-btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="finora-btn finora-btn-primary">
                  {saving ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Saving...
                    </>
                  ) : editing ? (
                    "Save changes"
                  ) : (
                    <>
                      <Plus size={16} />
                      Save schedule
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Payment history drawer */}
      {historyRecord && (
        <div
          className="fixed inset-0 z-[70]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="recurring-history-title"
        >
          <button
            type="button"
            aria-label="Close payment history"
            onClick={() => setHistoryRecord(null)}
            className="finora-glass-overlay absolute inset-0 h-full w-full"
          />

          <aside className="animate-in slide-in-from-right absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-[-24px_0_60px_-30px_rgba(8,27,31,0.45)]">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-6">
              <div className="min-w-0">
                <p className="finora-eyebrow">Payment history</p>
                <h2
                  id="recurring-history-title"
                  className="mt-1.5 break-words text-lg font-extrabold tracking-tight text-slate-900"
                >
                  {historyRecord.title}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {frequencyLabel(historyRecord.frequency)} · {formatCurrency(historyRecord.amount)} ·{" "}
                  {historyRecord.category || "Other"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryRecord(null)}
                aria-label="Close history"
                className="finora-icon-btn"
              >
                <X size={18} />
              </button>
            </div>

            <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3.5">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-emerald-800/70">
                    Next due
                  </p>
                  <p className="mt-1.5 text-sm font-extrabold text-slate-900">
                    {formatDate(historyRecord.nextDueDate)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                    Last generated
                  </p>
                  <p className="mt-1.5 text-sm font-extrabold text-slate-900">
                    {historyRecord.lastGeneratedDate
                      ? formatDate(historyRecord.lastGeneratedDate)
                      : "Not yet"}
                  </p>
                </div>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
              {historyTransactions.length === 0 ? (
                <div className="flex min-h-[240px] flex-col items-center justify-center text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                    <History size={22} />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-slate-800">No payments recorded yet</p>
                  <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
                    Transactions created from this schedule will appear here with their dates and amounts.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {historyTransactions.map((transaction) => {
                    const isIncome = String(transaction.type).toLowerCase() === "income";
                    return (
                      <li
                        key={transaction._id || transaction.id}
                        className="flex items-start gap-3 py-3.5 first:pt-1"
                      >
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            isIncome ? "bg-emerald-50 text-emerald-700" : "bg-sky-50 text-sky-700"
                          }`}
                        >
                          {isIncome ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-3">
                            <p className="truncate text-[13px] font-semibold text-slate-800">
                              {transaction.title || historyRecord.title}
                            </p>
                            <p
                              className={`shrink-0 text-[13px] font-bold tabular-nums ${
                                isIncome ? "text-emerald-700" : "text-slate-900"
                              }`}
                            >
                              {isIncome ? "+" : "−"}
                              {formatCurrency(transaction.amount)}
                            </p>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-400">
                            {formatDate(transaction.date || transaction.createdAt)}
                            {transaction.note ? ` · ${transaction.note}` : ""}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="border-t border-slate-100 px-5 py-4 sm:px-6">
              {historyRecord.isActive ? (
                <button
                  type="button"
                  onClick={() => {
                    const record = historyRecord;
                    setHistoryRecord(null);
                    handleMarkPaid(record);
                  }}
                  disabled={processingId === (historyRecord._id || historyRecord.id)}
                  className="finora-btn finora-btn-primary w-full"
                >
                  <CheckCircle2 size={16} />
                  Mark next occurrence paid
                </button>
              ) : (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-[13px] font-semibold text-slate-600">
                  <PauseCircle size={16} />
                  This schedule is paused
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this recurring schedule?"
        description={
          deleteTarget
            ? `"${deleteTarget.title}" will stop creating new transactions. Transactions that were already recorded stay in your account, so your totals do not change.`
            : ""
        }
        confirmLabel="Delete schedule"
        cancelLabel="Keep schedule"
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        loading={deleting}
        variant="danger"
      />
    </div>
  );
}
