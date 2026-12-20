import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  Search,
  SlidersHorizontal,
  ReceiptText,
  CalendarDays,
  Pencil,
  Trash2,
  X,
  Wallet,
  TrendingUp,
  TrendingDown,
  RotateCcw,
  Eye,
  ChevronLeft,
  ChevronRight,
  Tag,
  FileText,
  Clock,
  Hash,
  Landmark,
  AlertCircle,
  Loader2,
} from "lucide-react";

import useExpense from "../hooks/useExpense";
import formatCurrency from "../utils/formatCurrency";
import TransactionForm, {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
} from "../components/Transactions/TransactionForm";
import ConfirmDialog from "../components/common/ConfirmDialog";
import { getCategories } from "../services/categoryService";
import bankAccountService from "../services/bankAccountService";

const PAGE_SIZE = 8;

const toPaise = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number * 100) : 0;
};

const localDateString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

function getTitle(transaction) {
  return transaction?.title || transaction?.name || "Untitled transaction";
}

function getNote(transaction) {
  return transaction?.note || transaction?.description || "";
}

function getAccountLabel(account, accounts) {
  if (!account) return "";
  if (typeof account === "object") {
    const name = [account.accountName, account.bankName].filter(Boolean).join(" · ");
    return name ? `${name}${account.lastFour ? ` ••${account.lastFour}` : ""}` : "Linked account";
  }
  const match = (Array.isArray(accounts) ? accounts : []).find(
    (item) => String(item._id || item.id) === String(account)
  );
  if (!match) return "Linked account";
  const name = [match.accountName, match.bankName].filter(Boolean).join(" · ");
  return `${name}${match.lastFour ? ` ••${match.lastFour}` : ""}`;
}

function getType(transaction) {
  return String(transaction?.type || transaction?.transactionType || "").toLowerCase() ===
    "income"
    ? "income"
    : "expense";
}

function getCategory(transaction) {
  const category = transaction?.category;
  if (typeof category === "string") return category.trim() || "Other";
  if (category && typeof category === "object") {
    return category.name || category.title || "Other";
  }
  return "Other";
}

function getDate(transaction) {
  const value = transaction?.date || transaction?.createdAt;
  if (!value) return "";

  const dateString = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(dateString)) return dateString.slice(0, 10);

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return localDateString(date);
}

function formatDate(value) {
  if (!value) return "—";
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getErrorMessage(error, fallback) {
  return error?.response?.data?.message || error?.message || fallback;
}

function TypeBadge({ type }) {
  const isIncome = type === "income";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${
        isIncome ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${isIncome ? "bg-emerald-500" : "bg-rose-500"}`} />
      {type}
    </span>
  );
}

function ActionIcon({ label, onClick, children, danger = false }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`flex h-8 w-8 items-center justify-center rounded-lg transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
        danger
          ? "text-slate-400 hover:bg-rose-50 hover:text-rose-600"
          : "text-slate-400 hover:bg-emerald-50 hover:text-emerald-700"
      }`}
    >
      {children}
    </button>
  );
}

function SummaryCard({ title, value, icon: Icon, tone, detail, loading }) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-700",
    rose: "bg-rose-50 text-rose-600",
    navy: "bg-slate-100 text-slate-700",
    blue: "bg-sky-50 text-sky-700",
  };

  return (
    <article className="finora-card finora-card-hover min-w-0 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-500">{title}</p>
          {loading ? (
            <div className="finora-skeleton mt-3 h-7 w-28" />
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

function DetailRow({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-100 py-3.5 last:border-b-0">
      <span className="flex shrink-0 items-center gap-2 text-xs font-medium text-slate-500">
        <Icon size={14} className="text-slate-400" />
        {label}
      </span>
      <span className="min-w-0 text-right text-[13px] font-semibold text-slate-800">{children}</span>
    </div>
  );
}

function TransactionDrawer({ transaction, onClose, onEdit, onDelete }) {
  useEffect(() => {
    if (!transaction) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (event) => {
      if (event.key === "Escape") onClose?.();
    };

    window.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [transaction, onClose]);

  if (!transaction) return null;

  const isIncome = transaction._type === "income";

  return (
    <div
      className="fixed inset-0 z-[70]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transaction-drawer-title"
    >
      <button
        type="button"
        aria-label="Close transaction details"
        onClick={onClose}
        className="finora-glass-overlay absolute inset-0 h-full w-full"
      />

      <aside className="animate-in slide-in-from-right absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-[-24px_0_60px_-30px_rgba(8,27,31,0.45)]">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-6">
          <div>
            <p className="finora-eyebrow">Transaction details</p>
            <h2
              id="transaction-drawer-title"
              className="mt-1.5 break-words text-lg font-extrabold tracking-tight text-slate-900"
            >
              {transaction._title}
            </h2>
          </div>

          <button type="button" onClick={onClose} aria-label="Close details" className="finora-icon-btn">
            <X size={18} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {/* Amount card */}
          <div
            className={`relative overflow-hidden rounded-2xl border p-5 ${
              isIncome
                ? "border-emerald-100 bg-emerald-50/70"
                : "border-slate-200 bg-slate-50/80"
            }`}
          >
            <span
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                isIncome ? "bg-white text-emerald-700" : "bg-white text-rose-600"
              }`}
            >
              {isIncome ? <ArrowDownLeft size={19} /> : <ArrowUpRight size={19} />}
            </span>

            <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
              {isIncome ? "Money received" : "Money spent"}
            </p>
            <p
              className={`mt-1 text-[30px] font-extrabold leading-none tracking-[-0.03em] tabular-nums ${
                isIncome ? "text-emerald-800" : "text-slate-900"
              }`}
            >
              {isIncome ? "+" : "−"}
              {formatCurrency(transaction._amount)}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <TypeBadge type={transaction._type} />
              <span className="finora-chip !bg-white">
                <Tag size={12} />
                {transaction._category}
              </span>
            </div>
          </div>

          <div className="mt-5">
            <DetailRow icon={CalendarDays} label="Date">
              {formatDate(transaction._date)}
            </DetailRow>

            <DetailRow icon={ReceiptText} label="Transaction type">
              <span className="capitalize">{transaction._type}</span>
            </DetailRow>

            <DetailRow icon={Tag} label="Category">
              {transaction._category}
            </DetailRow>

            <DetailRow icon={Landmark} label="Account">
              {transaction._account || "Not linked"}
            </DetailRow>

            <DetailRow icon={Hash} label="Transaction ID">
              <span className="break-all font-mono text-[11px] font-medium text-slate-500">
                {transaction._id || "—"}
              </span>
            </DetailRow>

            <DetailRow icon={Clock} label="Recorded on">
              {formatDateTime(transaction.createdAt)}
            </DetailRow>

            <DetailRow icon={Clock} label="Last updated">
              {formatDateTime(transaction.updatedAt || transaction.createdAt)}
            </DetailRow>
          </div>

          <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <p className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <FileText size={14} className="text-slate-400" />
              Notes
            </p>
            <p className="mt-2 whitespace-pre-wrap break-words text-[13px] leading-6 text-slate-600">
              {transaction._note || "No note was added to this transaction."}
            </p>
          </div>

          {transaction.recurringId && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-sky-100 bg-sky-50/70 p-3.5 text-xs leading-5 text-sky-800">
              <Clock size={15} className="mt-0.5 shrink-0" />
              This transaction was created from a recurring schedule. Editing it changes only this
              occurrence, not the schedule.
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-slate-100 bg-white px-5 py-4 sm:flex-row sm:px-6">
          <button
            type="button"
            onClick={() => onDelete(transaction)}
            className="finora-btn finora-btn-secondary !text-rose-600 hover:!border-rose-200 hover:!bg-rose-50"
          >
            <Trash2 size={16} />
            Delete
          </button>
          <button
            type="button"
            onClick={() => onEdit(transaction)}
            className="finora-btn finora-btn-primary flex-1"
          >
            <Pencil size={16} />
            Edit transaction
          </button>
        </div>
      </aside>
    </div>
  );
}

export default function Transactions() {
  const {
    transactions = [],
    loading,
    error,
    addExpense,
    editExpense,
    removeExpense,
    fetchTransactions,
  } = useExpense();

  const [searchParams, setSearchParams] = useSearchParams();
  const queryParam = searchParams.get("search") || "";

  const [search, setSearch] = useState(queryParam);
  const [typeFilter, setTypeFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [periodFilter, setPeriodFilter] = useState("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);

  const [categories, setCategories] = useState([]);
  const [accounts, setAccounts] = useState([]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const [selected, setSelected] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState("");

  // Load custom categories so the transaction form can use them.
  useEffect(() => {
    let active = true;
    getCategories()
      .then((list) => {
        if (active) setCategories(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        // Built-in categories still work when custom categories cannot load.
      });
    return () => {
      active = false;
    };
  }, []);

  // Load bank and cash accounts for the optional account link on transactions.
  useEffect(() => {
    let active = true;
    bankAccountService
      .getAll()
      .then((response) => {
        if (active) setAccounts(Array.isArray(response?.accounts) ? response.accounts : []);
      })
      .catch(() => {
        // Account linking is optional; transactions still work without it.
      });
    return () => {
      active = false;
    };
  }, []);

  // Keep the local search box in sync with ?search= from the top bar.
  useEffect(() => {
    setSearch(queryParam);
    setPage(1);
  }, [queryParam]);

  // The top navigation search emits this event on every keystroke.
  useEffect(() => {
    const handleGlobalSearch = (event) => {
      const value = typeof event.detail === "string" ? event.detail : "";
      setSearch(value);
      setPage(1);
      setSearchParams(value.trim() ? { search: value } : {}, { replace: true });
    };

    window.addEventListener("expense-tracker-search", handleGlobalSearch);
    return () => window.removeEventListener("expense-tracker-search", handleGlobalSearch);
  }, [setSearchParams]);

  useEffect(() => {
    setPage(1);
  }, [typeFilter, categoryFilter, periodFilter, customFrom, customTo, sortOrder]);

  const normalizedTransactions = useMemo(() => {
    return (Array.isArray(transactions) ? transactions : []).map((item) => ({
      ...item,
      _id: item._id || item.id,
      _title: getTitle(item),
      _amount: Number(item.amount ?? item.value ?? 0) || 0,
      _type: getType(item),
      _category: getCategory(item),
      _date: getDate(item),
      _note: getNote(item),
      _account: getAccountLabel(item.account, accounts),
    }));
  }, [transactions, accounts]);

  const totals = useMemo(() => {
    return normalizedTransactions.reduce(
      (result, item) => {
        const paise = toPaise(item._amount);
        if (item._type === "income") result.incomePaise += paise;
        else result.expensePaise += paise;
        result.netPaise = result.incomePaise - result.expensePaise;
        return result;
      },
      { incomePaise: 0, expensePaise: 0, netPaise: 0 }
    );
  }, [normalizedTransactions]);

  const availableCategories = useMemo(
    () => [...new Set(normalizedTransactions.map((item) => item._category))].sort((a, b) => a.localeCompare(b)),
    [normalizedTransactions]
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (typeFilter !== "all") count += 1;
    if (categoryFilter !== "all") count += 1;
    if (periodFilter !== "all") count += 1;
    if (sortOrder !== "newest") count += 1;
    return count;
  }, [typeFilter, categoryFilter, periodFilter, sortOrder]);

  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLowerCase();
    const now = new Date();

    const start30 = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29);
    const start30String = localDateString(start30);
    const todayString = localDateString(now);

    const result = normalizedTransactions.filter((item) => {
      const matchesSearch =
        !query ||
        item._title.toLowerCase().includes(query) ||
        item._category.toLowerCase().includes(query) ||
        item._note.toLowerCase().includes(query) ||
        item._account.toLowerCase().includes(query) ||
        item._type.includes(query) ||
        String(item._amount).includes(query);

      const matchesType = typeFilter === "all" || item._type === typeFilter;
      const matchesCategory = categoryFilter === "all" || item._category === categoryFilter;

      let matchesPeriod = true;

      if (periodFilter !== "all") {
        if (!item._date) {
          matchesPeriod = false;
        } else if (periodFilter === "month") {
          const [year, month] = item._date.split("-").map(Number);
          matchesPeriod = year === now.getFullYear() && month === now.getMonth() + 1;
        } else if (periodFilter === "30days") {
          matchesPeriod = item._date >= start30String && item._date <= todayString;
        } else if (periodFilter === "year") {
          matchesPeriod = item._date.slice(0, 4) === String(now.getFullYear());
        } else if (periodFilter === "custom") {
          if (customFrom && item._date < customFrom) matchesPeriod = false;
          if (customTo && item._date > customTo) matchesPeriod = false;
        }
      }

      return matchesSearch && matchesType && matchesCategory && matchesPeriod;
    });

    return [...result].sort((a, b) => {
      if (sortOrder === "oldest") return (a._date || "").localeCompare(b._date || "");
      if (sortOrder === "highest") return b._amount - a._amount;
      if (sortOrder === "lowest") return a._amount - b._amount;
      return (b._date || "").localeCompare(a._date || "");
    });
  }, [
    normalizedTransactions,
    search,
    typeFilter,
    categoryFilter,
    periodFilter,
    customFrom,
    customTo,
    sortOrder,
  ]);

  const totalFiltered = filteredTransactions.length;
  const pageCount = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  const safePage = Math.min(page, pageCount);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const pageItems = filteredTransactions.slice(pageStart, pageStart + PAGE_SIZE);

  const incomeCategories = useMemo(
    () => [
      ...new Set([
        ...INCOME_CATEGORIES,
        ...categories
          .filter((category) => category.type === "income" || category.type === "both")
          .map((category) => category.name)
          .filter(Boolean),
      ]),
    ],
    [categories]
  );

  const expenseCategories = useMemo(
    () => [
      ...new Set([
        ...EXPENSE_CATEGORIES,
        ...categories
          .filter((category) => category.type === "expense" || category.type === "both")
          .map((category) => category.name)
          .filter(Boolean),
      ]),
    ],
    [categories]
  );

  const openCreate = useCallback(() => {
    setEditing(null);
    setFormOpen(true);
  }, []);

  const openEdit = useCallback((transaction) => {
    setSelected(null);
    setEditing(transaction);
    setFormOpen(true);
  }, []);

  const closeForm = useCallback(() => {
    if (saving) return;
    setFormOpen(false);
    setEditing(null);
  }, [saving]);

  const handleSubmit = async (payload) => {
    if (saving) return;
    setSaving(true);
    setActionError("");

    try {
      if (editing) {
        const id = editing._id || editing.id;
        if (!id) throw new Error("Transaction ID is missing.");
        await editExpense(id, payload);
      } else {
        await addExpense(payload);
      }

      setFormOpen(false);
      setEditing(null);
      window.dispatchEvent(new CustomEvent("finora:notifications-changed"));
    } catch (err) {
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const requestDelete = useCallback((transaction) => {
    setDeleteTarget(transaction);
  }, []);

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    const id = deleteTarget._id || deleteTarget.id;
    if (!id) {
      setActionError("Transaction ID is missing.");
      setDeleteTarget(null);
      return;
    }

    setDeleting(true);
    setActionError("");

    try {
      await removeExpense(id);

      if (selected && String(selected._id) === String(id)) {
        setSelected(null);
      }

      setDeleteTarget(null);
      window.dispatchEvent(new CustomEvent("finora:notifications-changed"));
    } catch (err) {
      setActionError(getErrorMessage(err, "Unable to delete transaction."));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleSearchChange = (event) => {
    const value = event.target.value;
    setSearch(value);
    setPage(1);
    setSearchParams(value.trim() ? { search: value } : {}, { replace: true });
  };

  const resetFilters = () => {
    setSearch("");
    setTypeFilter("all");
    setCategoryFilter("all");
    setPeriodFilter("all");
    setCustomFrom("");
    setCustomTo("");
    setSortOrder("newest");
    setPage(1);
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilters =
    Boolean(search.trim()) || activeFilterCount > 0 || Boolean(customFrom) || Boolean(customTo);

  const transactionErrorMessage =
    typeof error === "string" ? error : error?.message || "Unable to load transactions.";

  const initialLoading = loading && normalizedTransactions.length === 0;

  return (
    <div className="finora-fade-up min-w-0 space-y-5">
      {/* Header */}
      <header className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="finora-eyebrow">Money management</p>
          <h1 className="mt-1.5 text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-slate-900 sm:text-[30px]">
            Transactions
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">
            Search, filter and manage every income and expense. Totals update as soon as a record
            changes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => fetchTransactions?.()}
            disabled={loading}
            className="finora-btn finora-btn-secondary finora-btn-sm"
          >
            <RotateCcw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          <button type="button" onClick={openCreate} className="finora-btn finora-btn-primary finora-btn-sm">
            <Plus size={16} />
            Add transaction
          </button>
        </div>
      </header>

      {/* Summary */}
      <section className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Transaction summary">
        <SummaryCard
          title="All transactions"
          value={String(normalizedTransactions.length)}
          icon={ReceiptText}
          tone="blue"
          detail="Income and expense records"
          loading={initialLoading}
        />
        <SummaryCard
          title="Total income"
          value={formatCurrency(totals.incomePaise / 100)}
          icon={TrendingUp}
          tone="emerald"
          detail="All recorded income"
          loading={initialLoading}
        />
        <SummaryCard
          title="Total expenses"
          value={formatCurrency(totals.expensePaise / 100)}
          icon={TrendingDown}
          tone="rose"
          detail="All recorded expenses"
          loading={initialLoading}
        />
        <SummaryCard
          title="Net balance"
          value={formatCurrency(totals.netPaise / 100)}
          icon={Wallet}
          tone="navy"
          detail="Income minus expenses"
          loading={initialLoading}
        />
      </section>

      {(error || actionError) && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="flex items-start gap-2.5">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            {actionError || transactionErrorMessage}
          </span>
          {error && (
            <button
              type="button"
              onClick={() => fetchTransactions?.()}
              className="finora-btn finora-btn-secondary finora-btn-sm"
            >
              Try again
            </button>
          )}
        </div>
      )}

      {/* Transaction workspace */}
      <section className="finora-card min-w-0 overflow-hidden" aria-busy={loading}>
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:p-5 xl:flex-row xl:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={search}
              onChange={handleSearchChange}
              placeholder="Search title, category, note or amount..."
              aria-label="Search transactions"
              className="finora-input !pl-10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value)}
              aria-label="Sort transactions"
              className="finora-input !h-10 !min-h-10 !w-auto !py-0 text-[13px]"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="highest">Highest amount</option>
              <option value="lowest">Lowest amount</option>
            </select>

            <button
              type="button"
              onClick={() => setShowFilters((previous) => !previous)}
              aria-expanded={showFilters}
              className={`finora-btn finora-btn-sm ${
                showFilters || activeFilterCount > 0 ? "finora-btn-soft" : "finora-btn-secondary"
              }`}
            >
              <SlidersHorizontal size={15} />
              Filters
              {activeFilterCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-700 px-1.5 text-[10px] font-bold text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {hasActiveFilters && (
              <button type="button" onClick={resetFilters} className="finora-btn finora-btn-ghost finora-btn-sm">
                <RotateCcw size={14} />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Advanced filters */}
        {showFilters && (
          <div className="grid grid-cols-1 gap-3 border-b border-slate-100 bg-slate-50/50 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-4">
            <div>
              <label htmlFor="filter-type" className="finora-label">
                Transaction type
              </label>
              <select
                id="filter-type"
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
                className="finora-input !min-h-10 !py-0 text-[13px]"
              >
                <option value="all">All types</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-category" className="finora-label">
                Category
              </label>
              <select
                id="filter-category"
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                className="finora-input !min-h-10 !py-0 text-[13px]"
              >
                <option value="all">All categories</option>
                {availableCategories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-period" className="finora-label">
                Period
              </label>
              <select
                id="filter-period"
                value={periodFilter}
                onChange={(event) => setPeriodFilter(event.target.value)}
                className="finora-input !min-h-10 !py-0 text-[13px]"
              >
                <option value="all">All time</option>
                <option value="month">This month</option>
                <option value="30days">Last 30 days</option>
                <option value="year">This year</option>
                <option value="custom">Custom date range</option>
              </select>
            </div>

            {periodFilter === "custom" ? (
              <div>
                <span className="finora-label">Date range</span>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={customFrom}
                    max={customTo || undefined}
                    onChange={(event) => setCustomFrom(event.target.value)}
                    aria-label="From date"
                    className="finora-input !min-h-10 !px-2.5 !py-0 text-xs"
                  />
                  <span className="text-xs text-slate-400">to</span>
                  <input
                    type="date"
                    value={customTo}
                    min={customFrom || undefined}
                    onChange={(event) => setCustomTo(event.target.value)}
                    aria-label="To date"
                    className="finora-input !min-h-10 !px-2.5 !py-0 text-xs"
                  />
                </div>
              </div>
            ) : (
              <div className="hidden xl:flex xl:items-end xl:justify-end">
                <button
                  type="button"
                  onClick={resetFilters}
                  disabled={!hasActiveFilters}
                  className="finora-btn finora-btn-secondary finora-btn-sm"
                >
                  <RotateCcw size={14} />
                  Clear all filters
                </button>
              </div>
            )}
          </div>
        )}

        {/* List header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-1 pt-4 sm:px-5">
          <div>
            <h2 className="text-sm font-bold text-slate-900">All transactions</h2>
            <p className="mt-0.5 text-[11.5px] text-slate-500">
              {loading
                ? "Updating transactions..."
                : `${totalFiltered} transaction${totalFiltered === 1 ? "" : "s"} found`}
              {hasActiveFilters && normalizedTransactions.length > 0
                ? ` out of ${normalizedTransactions.length}`
                : ""}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
            <CalendarDays size={14} />
            {new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
          </span>
        </div>

        {initialLoading ? (
          <div className="space-y-3 p-4 sm:p-5" aria-label="Loading transactions">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3">
                <div className="finora-skeleton h-10 w-10 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <div className="finora-skeleton h-3.5 w-2/5" />
                  <div className="finora-skeleton h-3 w-1/4" />
                </div>
                <div className="finora-skeleton hidden h-4 w-24 sm:block" />
              </div>
            ))}
          </div>
        ) : pageItems.length === 0 ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center px-5 py-12 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              {hasActiveFilters ? <Search size={25} /> : <ReceiptText size={25} />}
            </span>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              {hasActiveFilters ? "No matching transactions" : "No transactions yet"}
            </h3>
            <p className="mt-1.5 max-w-sm text-sm leading-6 text-slate-500">
              {hasActiveFilters
                ? "Try a different search, category, period or amount."
                : "Record your first income or expense to start tracking your money."}
            </p>
            <button
              type="button"
              onClick={hasActiveFilters ? resetFilters : openCreate}
              className="finora-btn finora-btn-primary finora-btn-sm mt-5"
            >
              {hasActiveFilters ? (
                <>
                  <RotateCcw size={15} />
                  Reset filters
                </>
              ) : (
                <>
                  <Plus size={16} />
                  Add transaction
                </>
              )}
            </button>
          </div>
        ) : (
          <>
            {/* Mobile cards */}
            <div className="divide-y divide-slate-100 px-4 sm:px-5 md:hidden">
              {pageItems.map((transaction) => {
                const isIncome = transaction._type === "income";

                return (
                  <article key={transaction._id} className="py-4">
                    <div className="flex items-start gap-3">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          isIncome ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"
                        }`}
                      >
                        {isIncome ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                      </span>

                      <button
                        type="button"
                        onClick={() => setSelected(transaction)}
                        className="min-w-0 flex-1 text-left focus-visible:outline-none"
                      >
                        <span className="block truncate text-sm font-semibold text-slate-900">
                          {transaction._title}
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-slate-500">
                          <span>{transaction._category}</span>
                          <span className="text-slate-300">·</span>
                          <span>{formatDate(transaction._date)}</span>
                        </span>
                      </button>

                      <span
                        className={`shrink-0 text-sm font-bold tabular-nums ${
                          isIncome ? "text-emerald-700" : "text-slate-900"
                        }`}
                      >
                        {isIncome ? "+" : "−"}
                        {formatCurrency(transaction._amount)}
                      </span>
                    </div>

                    {transaction._note && (
                      <p className="mt-2 line-clamp-2 pl-[52px] text-xs leading-5 text-slate-400">
                        {transaction._note}
                      </p>
                    )}

                    <div className="mt-3 flex items-center justify-between gap-2 pl-[52px]">
                      <TypeBadge type={transaction._type} />
                      <div className="flex items-center gap-0.5">
                        <ActionIcon label="View details" onClick={() => setSelected(transaction)}>
                          <Eye size={16} />
                        </ActionIcon>
                        <ActionIcon label="Edit transaction" onClick={() => openEdit(transaction)}>
                          <Pencil size={16} />
                        </ActionIcon>
                        <ActionIcon label="Delete transaction" danger onClick={() => requestDelete(transaction)}>
                          <Trash2 size={16} />
                        </ActionIcon>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto px-2 pb-2 md:block">
              <table className="w-full min-w-[820px] text-left">
                <thead>
                  <tr className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-slate-400">
                    <th className="px-4 py-3.5">Transaction</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5">Type</th>
                    <th className="px-4 py-3.5 text-right">Amount</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {pageItems.map((transaction) => {
                    const isIncome = transaction._type === "income";

                    return (
                      <tr key={transaction._id} className="group transition-colors hover:bg-slate-50/70">
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <span
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                isIncome ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"
                              }`}
                            >
                              {isIncome ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                            </span>
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => setSelected(transaction)}
                                className="block max-w-[260px] truncate text-left text-[13px] font-semibold text-slate-800 transition hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
                              >
                                {transaction._title}
                              </button>
                              {transaction._note && (
                                <p className="mt-0.5 max-w-[260px] truncate text-[11.5px] text-slate-400">
                                  {transaction._note}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100/80 px-2.5 py-1.5 text-[11.5px] font-medium text-slate-600">
                            <Tag size={12} className="text-slate-400" />
                            {transaction._category}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 text-[12.5px] text-slate-500">
                          {formatDate(transaction._date)}
                        </td>

                        <td className="px-4 py-3.5">
                          <TypeBadge type={transaction._type} />
                        </td>

                        <td
                          className={`whitespace-nowrap px-4 py-3.5 text-right text-[13px] font-bold tabular-nums ${
                            isIncome ? "text-emerald-700" : "text-slate-900"
                          }`}
                        >
                          {isIncome ? "+" : "−"}
                          {formatCurrency(transaction._amount)}
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-end gap-0.5">
                            <ActionIcon label="View details" onClick={() => setSelected(transaction)}>
                              <Eye size={16} />
                            </ActionIcon>
                            <ActionIcon label="Edit transaction" onClick={() => openEdit(transaction)}>
                              <Pencil size={16} />
                            </ActionIcon>
                            <ActionIcon label="Delete transaction" danger onClick={() => requestDelete(transaction)}>
                              <Trash2 size={16} />
                            </ActionIcon>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-xs text-slate-500">
                Showing{" "}
                <span className="font-semibold text-slate-700">
                  {pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, totalFiltered)}
                </span>{" "}
                of <span className="font-semibold text-slate-700">{totalFiltered}</span> transactions
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((previous) => Math.max(1, previous - 1))}
                  disabled={safePage <= 1}
                  className="finora-btn finora-btn-secondary finora-btn-sm"
                >
                  <ChevronLeft size={15} />
                  Previous
                </button>

                <span className="min-w-[92px] text-center text-xs font-semibold text-slate-600 tabular-nums">
                  Page {safePage} of {pageCount}
                </span>

                <button
                  type="button"
                  onClick={() => setPage((previous) => Math.min(pageCount, previous + 1))}
                  disabled={safePage >= pageCount}
                  className="finora-btn finora-btn-secondary finora-btn-sm"
                >
                  Next
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      <TransactionDrawer
        transaction={selected}
        onClose={() => setSelected(null)}
        onEdit={openEdit}
        onDelete={requestDelete}
      />

      <TransactionForm
        open={formOpen}
        transaction={editing}
        initialType={editing?._type || "expense"}
        onSubmit={handleSubmit}
        onClose={closeForm}
        loading={saving}
        incomeCategories={incomeCategories}
        expenseCategories={expenseCategories}
        accounts={accounts}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this transaction?"
        description={
          deleteTarget
            ? `"${deleteTarget._title}" will be removed permanently. Your totals, budgets and reports will update to match.`
            : ""
        }
        confirmLabel="Delete transaction"
        cancelLabel="Keep transaction"
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        loading={deleting}
        variant="danger"
      />

      {deleting && (
        <div className="sr-only" role="status">
          <Loader2 className="animate-spin" />
          Deleting transaction...
        </div>
      )}
    </div>
  );
}
