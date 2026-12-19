
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CreditCard,
  Pencil,
  Wallet,
  CalendarDays,
  ShieldCheck,
  AlertCircle,
  Receipt,
  TrendingUp,
  RefreshCw,
  LoaderCircle,
  CheckCircle2,
} from "lucide-react";

import useCreditCard from "../../hooks/useCreditCard";

function getId(card) {
  return card?._id ?? card?.id ?? "";
}

function formatMoney(amount, currency = "INR") {
  const value = Number(amount);
  const safeAmount = Number.isFinite(value) ? value : 0;

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(safeAmount);
  } catch {
    return `${currency} ${safeAmount.toLocaleString("en-IN")}`;
  }
}

function formatDate(value) {
  if (!value) return "Not set";

  const text = String(value);
  const dateOnly = text.match(/^(\d{4})-(\d{2})-(\d{2})(?:T00:00:00(?:\.000)?Z?)?$/);

  const parsed = dateOnly
    ? new Date(
        Number(dateOnly[1]),
        Number(dateOnly[2]) - 1,
        Number(dateOnly[3])
      )
    : new Date(text);

  if (Number.isNaN(parsed.getTime())) return text;

  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getStatus(status) {
  const value = String(status || "Active").toLowerCase();

  if (value === "active") {
    return {
      label: "Active",
      className: "bg-emerald-50 text-emerald-700",
      dot: "bg-emerald-500",
    };
  }

  if (value === "blocked") {
    return {
      label: "Blocked",
      className: "bg-rose-50 text-rose-700",
      dot: "bg-rose-500",
    };
  }

  if (value === "archived") {
    return {
      label: "Archived",
      className: "bg-slate-100 text-slate-600",
      dot: "bg-slate-400",
    };
  }

  return {
    label: status || "Unknown",
    className: "bg-amber-50 text-amber-700",
    dot: "bg-amber-500",
  };
}

function getCardBalances(card) {
  const limit = Math.max(0, Number(card.creditLimit) || 0);

  const storedOutstanding =
    card.outstandingAmount ?? card.outstandingBalance;

  const storedAvailable = card.availableLimit;

  let outstanding;

  if (storedOutstanding !== undefined && storedOutstanding !== null) {
    outstanding = Math.max(0, Number(storedOutstanding) || 0);
  } else if (storedAvailable !== undefined && storedAvailable !== null) {
    outstanding = Math.max(
      0,
      limit - Math.max(0, Number(storedAvailable) || 0)
    );
  } else {
    outstanding = 0;
  }

  // Available credit is derived from the limit and outstanding balance.
  // This avoids showing a contradictory available amount.
  const available = Math.max(0, limit - outstanding);

  return {
    limit,
    outstanding,
    available,
  };
}

function OverviewItem({ title, value }) {
  return (
    <div className="rounded-xl border border-white/15 bg-white/10 p-4">
      <p className="text-sm text-slate-200">{title}</p>
      <p className="mt-2 break-words text-lg font-bold sm:text-xl">
        {value}
      </p>
    </div>
  );
}

function DetailRow({ label, value, emphasize = false }) {
  return (
    <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <span className="text-sm text-slate-500">{label}</span>
      <span
        className={`break-words text-sm ${
          emphasize
            ? "font-bold text-slate-900"
            : "font-semibold text-slate-700"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function EmptyCardState({ onBack }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-5">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
          <CreditCard size={30} />
        </div>

        <h1 className="mt-5 text-2xl font-bold text-slate-900">
          Credit card not found
        </h1>

        <p className="mt-2 text-sm leading-6 text-slate-500">
          This card may have been removed, or the card ID may be incorrect.
        </p>

        <button
          type="button"
          onClick={onBack}
          className="mt-6 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
        >
          Back to Credit Cards
        </button>
      </div>
    </main>
  );
}

export default function CreditCardDetails() {
  const navigate = useNavigate();
  const params = useParams();
  const id = params.cardId || params.id;

  const {
    creditCards = [],
    fetchCreditCards,
    loading = false,
    error = "",
    clearError,
  } = useCreditCard({ autoFetch: true });

  const [refreshing, setRefreshing] = useState(false);
  const [actionError, setActionError] = useState("");

  const card = useMemo(
    () =>
      creditCards.find(
        (item) => String(getId(item)) === String(id)
      ) || null,
    [creditCards, id]
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    setActionError("");

    try {
      await fetchCreditCards?.();
    } catch (refreshError) {
      setActionError(
        refreshError?.message || "Unable to refresh credit card details."
      );
    } finally {
      setRefreshing(false);
    }
  };

  const dismissError = () => {
    setActionError("");
    clearError?.();
  };

  if (loading && !card) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-5">
        <div className="text-center">
          <LoaderCircle
            size={34}
            className="mx-auto animate-spin text-violet-600"
          />
          <p className="mt-4 text-sm font-semibold text-slate-700">
            Loading credit card details...
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Fetching your saved card information.
          </p>
        </div>
      </main>
    );
  }

  if (!card) {
    return (
      <EmptyCardState
        onBack={() => navigate("/credit-cards")}
      />
    );
  }

  const cardId = getId(card);
  const currency = card.currency || "INR";
  const balances = getCardBalances(card);

  const { limit, outstanding, available } = balances;

  const minimumDue = Math.max(
    0,
    Number(card.minimumDue ?? card.minimumAmountDue) || 0
  );

  const utilization =
    limit > 0
      ? Math.min(100, (outstanding / limit) * 100)
      : 0;

  const status = getStatus(card.status);
  const isArchived = String(card.status || "").toLowerCase() === "archived";
  const isBlocked = String(card.status || "").toLowerCase() === "blocked";

  const statementDate =
    card.statementDate || card.billingDate;

  const details = [
    {
      label: "Card nickname",
      value: card.cardName || "—",
    },
    {
      label: "Bank / issuer",
      value: card.bankName || "—",
    },
    {
      label: "Card type",
      value: card.cardType || card.cardBrand || "Credit",
    },
    {
      label: "Card number",
      value: card.lastFourDigits
        ? `•••• •••• •••• ${String(card.lastFourDigits).slice(-4)}`
        : card.cardNumber
          ? `•••• •••• •••• ${String(card.cardNumber).slice(-4)}`
          : "Not provided",
    },
    {
      label: "Currency",
      value: currency,
    },
    {
      label: "Statement date",
      value: formatDate(statementDate),
    },
    {
      label: "Payment due date",
      value: formatDate(card.dueDate),
    },
    {
      label: "Minimum amount due",
      value: formatMoney(minimumDue, currency),
    },
    {
      label: "Status",
      value: status.label,
    },
    {
      label: "Date added",
      value: formatDate(card.createdAt),
    },
    {
      label: "Last updated",
      value: formatDate(card.updatedAt),
    },
  ];

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/credit-cards"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-violet-700"
          >
            <ArrowLeft size={17} />
            Back to Credit Cards
          </Link>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading || refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {(error || actionError) && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <p className="flex-1">{actionError || error}</p>
            <button
              type="button"
              onClick={dismissError}
              aria-label="Dismiss error"
              className="rounded-md p-1 hover:bg-rose-100"
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>
        )}

        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">
              Banking / Credit Cards / Details
            </p>

            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {card.cardName || "Credit Card Details"}
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              {card.bankName || "Bank issuer"} ·{" "}
              {card.cardType || card.cardBrand || "Credit card"}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to={`/credit-cards/${cardId}/edit`}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Pencil size={16} />
              Edit Card
            </Link>

            {!isArchived && !isBlocked && (
              <Link
                to={`/credit-cards/${cardId}/payment`}
                className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
              >
                <Wallet size={17} />
                Record Payment
              </Link>
            )}
          </div>
        </header>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 p-6 text-white sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm text-slate-300">
                {card.bankName || "Bank issuer"}
              </p>

              <h2 className="mt-3 text-2xl font-bold">
                {card.cardName || "My Credit Card"}
              </h2>

              <p className="mt-4 font-mono text-sm tracking-[0.2em] text-slate-300">
                •••• •••• ••••{" "}
                {card.lastFourDigits
                  ? String(card.lastFourDigits).slice(-4)
                  : card.cardNumber
                    ? String(card.cardNumber).slice(-4)
                    : "••••"}
              </p>
            </div>

            <span
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${status.className}`}
            >
              <span className={`h-2 w-2 rounded-full ${status.dot}`} />
              {status.label}
            </span>
          </div>

          <div className="mt-8">
            <p className="text-sm text-slate-300">Available credit</p>
            <p className="mt-2 break-words text-3xl font-bold sm:text-4xl">
              {formatMoney(available, currency)}
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <OverviewItem
              title="Total credit limit"
              value={formatMoney(limit, currency)}
            />
            <OverviewItem
              title="Outstanding balance"
              value={formatMoney(outstanding, currency)}
            />
            <OverviewItem
              title="Minimum due"
              value={formatMoney(minimumDue, currency)}
            />
          </div>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-2">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
                <CreditCard size={20} />
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Card Information
                </h2>
                <p className="text-xs text-slate-500">
                  Saved information for this card
                </p>
              </div>
            </div>

            <div className="mt-5 divide-y divide-slate-100">
              {details.map(({ label, value }) => (
                <DetailRow
                  key={label}
                  label={label}
                  value={value}
                  emphasize={label === "Status"}
                />
              ))}
            </div>
          </section>

          <aside className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
                  <TrendingUp size={20} />
                </div>

                <h2 className="text-lg font-bold text-slate-900">
                  Credit Utilization
                </h2>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3">
                <span className="text-sm text-slate-500">Limit used</span>
                <span className="text-xl font-bold text-slate-900">
                  {utilization.toFixed(1)}%
                </span>
              </div>

              <div
                className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-label="Credit utilization"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(utilization)}
              >
                <div
                  className={`h-full rounded-full transition-all ${
                    utilization >= 80
                      ? "bg-rose-500"
                      : utilization >= 30
                        ? "bg-amber-500"
                        : "bg-violet-600"
                  }`}
                  style={{ width: `${utilization}%` }}
                />
              </div>

              <p className="mt-3 text-sm leading-6 text-slate-500">
                {utilization >= 80
                  ? "Most of your credit limit is in use. Review your outstanding balance."
                  : utilization >= 30
                    ? "A portion of your credit limit is in use. Keep monitoring your balance."
                    : "Your current credit utilization is relatively low."}
              </p>

              <div className="mt-4 space-y-3 rounded-xl bg-slate-50 p-3">
                <div className="flex justify-between gap-3 text-xs">
                  <span className="text-slate-500">Used credit</span>
                  <span className="font-semibold text-slate-800">
                    {formatMoney(outstanding, currency)}
                  </span>
                </div>

                <div className="flex justify-between gap-3 text-xs">
                  <span className="text-slate-500">Remaining credit</span>
                  <span className="font-semibold text-emerald-700">
                    {formatMoney(available, currency)}
                  </span>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
                  <CalendarDays size={20} />
                </div>

                <h2 className="text-lg font-bold text-slate-900">
                  Payment Dates
                </h2>
              </div>

              <div className="mt-4 rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-semibold text-slate-500">
                  Statement date
                </p>
                <p className="mt-1 font-bold text-slate-900">
                  {formatDate(statementDate)}
                </p>
              </div>

              <div className="mt-3 rounded-xl bg-amber-50 p-4">
                <p className="text-xs font-semibold text-amber-700">
                  Payment due date
                </p>
                <p className="mt-1 font-bold text-amber-950">
                  {formatDate(card.dueDate)}
                </p>
              </div>

              <p className="mt-3 text-xs leading-5 text-slate-500">
                These are saved dates, not live reminders or bank-issued updates.
              </p>
            </section>
          </aside>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
              <Receipt size={20} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Payment History
              </h2>
              <p className="text-xs text-slate-500">
                Payment records for this card
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-5 py-8 text-center">
            <AlertCircle size={25} className="mx-auto text-slate-400" />

            <p className="mt-3 text-sm font-semibold text-slate-700">
              Payment history is not connected to this details page yet
            </p>

            <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-slate-500">
              The payment recording workflow is separate. A payment history
              endpoint is needed to show dated payment records here.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to="/credit-cards"
              className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              All Credit Cards
            </Link>

            {!isArchived && !isBlocked && (
              <Link
                to={`/credit-cards/${cardId}/payment`}
                className="rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
              >
                Record a Payment
              </Link>
            )}
          </div>
        </section>

        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <ShieldCheck size={19} className="mt-0.5 shrink-0 text-violet-700" />
          <p className="text-xs leading-5 text-slate-500">
            Card details are loaded through Finora's credit card service.
            Only masked card information is displayed. Never store or share
            full card numbers, CVV, PIN or OTP.
          </p>
        </div>
      </div>
    </main>
  );
}
