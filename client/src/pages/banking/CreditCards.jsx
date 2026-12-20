
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CreditCard,
  Plus,
  Search,
  Wallet,
  TrendingUp,
  ArrowUpRight,
  Pencil,
  Eye,
  Trash2,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
  LoaderCircle,
  CheckCircle2,
  X,
} from "lucide-react";

import useCreditCard from "../../hooks/useCreditCard";

function getId(card) {
  return card?._id ?? card?.id ?? "";
}

function getCardBalances(card) {
  const limit = Math.max(0, Number(card.creditLimit) || 0);

  const rawOutstanding =
    card.outstandingAmount ?? card.outstandingBalance;

  let outstanding;

  if (rawOutstanding !== undefined && rawOutstanding !== null) {
    outstanding = Math.max(0, Number(rawOutstanding) || 0);
  } else if (card.availableLimit !== undefined && card.availableLimit !== null) {
    outstanding = Math.max(
      0,
      limit - Math.max(0, Number(card.availableLimit) || 0)
    );
  } else {
    outstanding = 0;
  }

  return {
    limit,
    outstanding,
    available: Math.max(0, limit - outstanding),
  };
}

function formatCurrency(amount, currency = "INR") {
  const value = Number(amount);
  const safeValue = Number.isFinite(value) ? value : 0;

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(safeValue);
  } catch {
    return `${currency} ${safeValue.toLocaleString("en-IN")}`;
  }
}

function formatCurrencyTotals(totals) {
  const entries = Object.entries(totals);

  if (entries.length === 0) return formatCurrency(0);

  return entries
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([currency, amount]) => formatCurrency(amount, currency))
    .join(" · ");
}

function getUtilizationGroups(cards) {
  const groups = {};

  cards.forEach((card) => {
    const currency = card.currency || "INR";
    const { limit, outstanding } = getCardBalances(card);

    if (!groups[currency]) {
      groups[currency] = {
        limit: 0,
        outstanding: 0,
      };
    }

    groups[currency].limit += limit;
    groups[currency].outstanding += outstanding;
  });

  return Object.entries(groups)
    .map(([currency, values]) => ({
      currency,
      ...values,
      percentage:
        values.limit > 0
          ? Math.min(100, (values.outstanding / values.limit) * 100)
          : 0,
    }))
    .sort((a, b) => a.currency.localeCompare(b.currency));
}

function getStatusStyle(status) {
  const value = String(status || "Active").toLowerCase();

  if (value === "active") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (value === "blocked") {
    return "bg-rose-50 text-rose-700";
  }

  if (value === "archived") {
    return "bg-slate-100 text-slate-600";
  }

  if (value === "inactive") {
    return "bg-amber-50 text-amber-700";
  }

  return "bg-slate-100 text-slate-600";
}

function formatDate(value) {
  if (!value) return "Not set";

  const text = String(value);
  const dateOnly = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  const parsed = dateOnly
    ? new Date(
        Number(dateOnly[1]),
        Number(dateOnly[2]) - 1,
        Number(dateOnly[3])
      )
    : new Date(text);

  if (Number.isNaN(parsed.getTime())) return text;

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function SummaryCard({ title, value, icon, tone = "blue", description }) {
  const tones = {
    blue: "bg-violet-50 text-violet-700",
    rose: "bg-rose-50 text-rose-600",
    emerald: "bg-emerald-50 text-emerald-700",
  };

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`rounded-xl p-2.5 ${tones[tone]}`}>
          {icon}
        </div>
      </div>

      <p className="mt-4 break-words text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </p>

      {description && (
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      )}
    </article>
  );
}

export default function CreditCards() {
  const {
    creditCards = [],
    fetchCreditCards,
    deleteCreditCard,
    loading = false,
    error = "",
    clearError,
  } = useCreditCard({ autoFetch: true });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const cards = creditCards;

  const filteredCards = useMemo(() => {
    const query = search.trim().toLowerCase();

    return cards.filter((card) => {
      const searchableValues = [
        card.cardName,
        card.bankName,
        card.lastFourDigits,
        card.cardNumber ? String(card.cardNumber).slice(-4) : "",
        card.cardType,
        card.cardBrand,
      ];

      const matchesSearch =
        !query ||
        searchableValues.some((value) =>
          String(value || "").toLowerCase().includes(query)
        );

      const matchesStatus =
        statusFilter === "All" ||
        String(card.status || "Active").toLowerCase() ===
          statusFilter.toLowerCase();

      return matchesSearch && matchesStatus;
    });
  }, [cards, search, statusFilter]);

  const totals = useMemo(() => {
    const result = {
      limit: {},
      outstanding: {},
      available: {},
    };

    cards.forEach((card) => {
      const currency = card.currency || "INR";
      const balances = getCardBalances(card);

      result.limit[currency] =
        (result.limit[currency] || 0) + balances.limit;

      result.outstanding[currency] =
        (result.outstanding[currency] || 0) + balances.outstanding;

      result.available[currency] =
        (result.available[currency] || 0) + balances.available;
    });

    return result;
  }, [cards]);

  const utilizationGroups = useMemo(
    () => getUtilizationGroups(cards),
    [cards]
  );

  const hasActiveFilters =
    Boolean(search) || statusFilter !== "All";

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("All");
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setActionError("");
    setSuccessMessage("");

    try {
      await fetchCreditCards?.();
    } catch (refreshError) {
      setActionError(
        refreshError?.message || "Unable to refresh credit cards."
      );
    } finally {
      setRefreshing(false);
    }
  };

  const handleDelete = async (card) => {
    const cardId = getId(card);

    if (!cardId) {
      setActionError("This card does not have a valid ID.");
      return;
    }

    const confirmed = window.confirm(
      `Delete "${card.cardName || "this credit card"}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(String(cardId));
    setActionError("");
    setSuccessMessage("");

    try {
      await deleteCreditCard(cardId);
      setSuccessMessage("Credit card deleted successfully.");
    } catch (deleteError) {
      setActionError(
        deleteError?.message || "Unable to delete this credit card."
      );
    } finally {
      setDeletingId("");
    }
  };

  const dismissMessages = () => {
    setActionError("");
    setSuccessMessage("");
    clearError?.();
  };

  return (
    <main className="min-h-screen space-y-6 bg-slate-50 p-4 text-slate-900 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">
              Banking / Credit Cards
            </p>

            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Credit Cards
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Manage your cards, credit limits and outstanding balances.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading || refreshing}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <Link
              to="/credit-cards/add"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
            >
              <Plus size={18} />
              Add Credit Card
            </Link>
          </div>
        </header>

        {(error || actionError) && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <p className="flex-1">{actionError || error}</p>
            <button
              type="button"
              onClick={dismissMessages}
              aria-label="Dismiss error"
              className="rounded-md p-1 hover:bg-rose-100"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
          >
            <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
            <p className="flex-1">{successMessage}</p>
            <button
              type="button"
              onClick={dismissMessages}
              aria-label="Dismiss success message"
              className="rounded-md p-1 hover:bg-emerald-100"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            title="Total Credit Limit"
            value={formatCurrencyTotals(totals.limit)}
            icon={<CreditCard size={20} />}
            tone="blue"
            description="Across saved cards, grouped by currency"
          />

          <SummaryCard
            title="Outstanding Balance"
            value={formatCurrencyTotals(totals.outstanding)}
            icon={<Wallet size={20} />}
            tone="rose"
            description="Current recorded outstanding"
          />

          <SummaryCard
            title="Available Credit"
            value={formatCurrencyTotals(totals.available)}
            icon={<TrendingUp size={20} />}
            tone="emerald"
            description="Calculated from limit and outstanding"
          />

          <article className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-slate-500">
                Credit Utilization
              </p>
              <ArrowUpRight size={19} className="text-slate-400" />
            </div>

            {utilizationGroups.length === 0 ? (
              <p className="mt-4 text-2xl font-bold text-slate-900">0%</p>
            ) : (
              <div className="mt-4 space-y-3">
                {utilizationGroups.map((group) => (
                  <div key={group.currency}>
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-semibold text-slate-700">
                        {group.currency}
                      </span>
                      <span className="font-bold text-slate-900">
                        {group.percentage.toFixed(1)}%
                      </span>
                    </div>

                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${
                          group.percentage >= 70
                            ? "bg-rose-500"
                            : group.percentage >= 30
                              ? "bg-amber-500"
                              : "bg-emerald-500"
                        }`}
                        style={{ width: `${group.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <p className="mt-3 text-xs text-slate-500">
              Calculated separately for each currency.
            </p>
          </article>
        </section>

        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <ShieldCheck size={19} className="mt-0.5 shrink-0 text-violet-700" />
          <div>
            <p className="text-sm font-semibold text-slate-800">
              Credit utilization overview
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Monitor outstanding balances against credit limits. Lower
              utilization leaves more available credit. Figures reflect
              the information currently saved in Finora.
            </p>
          </div>
        </div>

        <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search card, bank or last 4 digits..."
              aria-label="Search credit cards"
              className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
            />
          </div>

          <div className="sm:w-52">
            <label htmlFor="credit-card-status" className="sr-only">
              Filter by status
            </label>
            <select
              id="credit-card-status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
            >
              <option value="All">All statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Blocked">Blocked</option>
              <option value="Archived">Archived</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              <X size={16} />
              Clear
            </button>
          )}
        </section>

        {loading && cards.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-5 py-16 text-center">
            <LoaderCircle
              size={30}
              className="mx-auto animate-spin text-violet-600"
            />
            <p className="mt-4 text-sm font-semibold text-slate-700">
              Loading your credit cards...
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Fetching your saved card information.
            </p>
          </div>
        ) : filteredCards.length === 0 ? (
          <EmptyState
            hasCards={cards.length > 0}
            onClear={resetFilters}
          />
        ) : (
          <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredCards.map((card) => (
              <CreditCardItem
                key={getId(card)}
                card={card}
                onDelete={handleDelete}
                deleting={deletingId === String(getId(card))}
              />
            ))}
          </section>
        )}

        <p className="text-xs leading-5 text-slate-500">
          Credit card records are loaded through Finora's credit card service.
          Displayed balances depend on the latest data saved in your account;
          they are not live bank-issued balances.
        </p>
      </div>
    </main>
  );
}

function CreditCardItem({ card, onDelete, deleting }) {
  const cardId = getId(card);
  const { limit, outstanding, available } = getCardBalances(card);

  const utilization =
    limit > 0
      ? Math.min((outstanding / limit) * 100, 100)
      : 0;

  const currency = card.currency || "INR";
  const status = card.status || "Active";
  const statusClass = getStatusStyle(status);
  const isArchived = String(status).toLowerCase() === "archived";
  const isBlocked = String(status).toLowerCase() === "blocked";

  const lastFour = card.lastFourDigits
    ? String(card.lastFourDigits).slice(-4)
    : card.cardNumber
      ? String(card.cardNumber).slice(-4)
      : "••••";

  const statementDate = card.statementDate || card.billingDate;

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:border-slate-300">
      <div className="bg-slate-900 p-5 text-white">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs text-slate-300">
              {card.bankName || "Bank"}
            </p>
            <h2 className="mt-1 truncate text-lg font-semibold">
              {card.cardName || "Credit Card"}
            </h2>
          </div>

          <CreditCard size={27} className="shrink-0 text-slate-300" />
        </div>

        <p className="mt-7 font-mono tracking-[0.2em] text-slate-200">
          •••• •••• •••• {lastFour}
        </p>

        <div className="mt-5 flex items-end justify-between gap-3">
          <div>
            <p className="text-xs text-slate-300">Credit limit</p>
            <p className="mt-1 font-semibold">
              {formatCurrency(limit, currency)}
            </p>
          </div>

          <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs text-slate-200">
            {card.cardType || card.cardBrand || "Credit"}
          </span>
        </div>
      </div>

      <div className="space-y-4 p-5">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-slate-500">Outstanding</p>
            <p className="mt-1 break-words font-semibold text-rose-600">
              {formatCurrency(outstanding, currency)}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Available</p>
            <p className="mt-1 break-words font-semibold text-emerald-700">
              {formatCurrency(available, currency)}
            </p>
          </div>
        </div>

        <div>
          <div className="mb-2 flex justify-between text-xs">
            <span className="text-slate-500">Limit used</span>
            <span className="font-semibold text-slate-800">
              {utilization.toFixed(1)}%
            </span>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all ${
                utilization >= 70
                  ? "bg-rose-500"
                  : utilization >= 30
                    ? "bg-amber-500"
                    : "bg-violet-600"
              }`}
              style={{ width: `${utilization}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs">
          <div>
            <p className="text-slate-500">Statement date</p>
            <p className="mt-1 font-medium text-slate-800">
              {formatDate(statementDate)}
            </p>
          </div>

          <div>
            <p className="text-slate-500">Payment due</p>
            <p className="mt-1 font-medium text-slate-800">
              {formatDate(card.dueDate)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${statusClass}`}
          >
            {status}
          </span>

          <div className="flex gap-2">
            {cardId && (
              <>
                <Link
                  to={`/credit-cards/${cardId}`}
                  title="View card"
                  aria-label="View card"
                  className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 hover:text-violet-700"
                >
                  <Eye size={17} />
                </Link>

                <Link
                  to={`/credit-cards/${cardId}/edit`}
                  title="Edit card"
                  aria-label="Edit card"
                  className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 hover:text-violet-700"
                >
                  <Pencil size={17} />
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => onDelete(card)}
              disabled={!cardId || deleting || isArchived}
              title={isArchived ? "Archived card" : "Delete card"}
              aria-label="Delete credit card"
              className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {deleting ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <Trash2 size={17} />
              )}
            </button>
          </div>
        </div>

        {isBlocked && (
          <p className="text-xs text-rose-600">
            This card is blocked. Review its status before recording payments.
          </p>
        )}
      </div>
    </article>
  );
}

function EmptyState({ hasCards, onClear }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
        <CreditCard size={27} />
      </div>

      <h2 className="mt-4 text-lg font-semibold text-slate-900">
        {hasCards
          ? "No matching cards found"
          : "No credit cards added yet"}
      </h2>

      <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
        {hasCards
          ? "Try changing your search or selecting another status."
          : "Add your first credit card to track its limit, available credit and outstanding balance."}
      </p>

      {hasCards ? (
        <button
          type="button"
          onClick={onClear}
          className="mt-5 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Clear Filters
        </button>
      ) : (
        <Link
          to="/credit-cards/add"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
        >
          <Plus size={17} />
          Add Your First Card
        </Link>
      )}
    </div>
  );
}
