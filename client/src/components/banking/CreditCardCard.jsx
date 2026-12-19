
import { Link } from "react-router-dom";
import {
  CreditCard,
  Eye,
  Pencil,
  ArrowUpRight,
  Wifi,
  ShieldCheck,
  CalendarDays,
  Landmark,
  CircleAlert,
} from "lucide-react";

const formatCurrency = (amount, currency = "INR") => {
  const value = Number(amount ?? 0);

  if (!Number.isFinite(value)) return "—";

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `₹${value.toLocaleString("en-IN")}`;
  }
};

const formatDate = (date) => {
  if (!date) return "—";

  if (/^\d{1,2}$/.test(String(date))) {
    return `Day ${date}`;
  }

  if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}(?:T00:00:00(?:\.000)?Z?)?$/.test(date)) {
    const [year, month, day] = date.slice(0, 10).split("-").map(Number);
    const parsed = new Date(year, month - 1, day);

    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return String(date);

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getCardNumber = (number) => {
  if (!number) return "•••• •••• •••• ••••";

  const digits = String(number).replace(/\D/g, "");
  const lastFour = digits.slice(-4);

  return `•••• •••• •••• ${lastFour}`;
};

const getBrandStyles = (brand = "") => {
  const normalizedBrand = String(brand).toLowerCase();

  if (normalizedBrand.includes("visa")) {
    return {
      label: "VISA",
      className: "italic font-black tracking-wide",
    };
  }

  if (normalizedBrand.includes("master")) {
    return {
      label: "mastercard",
      className: "font-bold lowercase tracking-tight",
    };
  }

  if (normalizedBrand.includes("rupay")) {
    return {
      label: "RuPay",
      className: "font-black italic",
    };
  }

  return {
    label: brand || "CARD",
    className: "font-bold uppercase tracking-wider",
  };
};

const getStatusStyles = (status) => {
  const normalizedStatus = String(status || "Active").toLowerCase();

  if (normalizedStatus === "active") {
    return "bg-emerald-50 text-emerald-700 ring-emerald-100";
  }

  if (normalizedStatus === "blocked") {
    return "bg-rose-50 text-rose-700 ring-rose-100";
  }

  if (normalizedStatus === "pending") {
    return "bg-amber-50 text-amber-700 ring-amber-100";
  }

  return "bg-slate-100 text-slate-600 ring-slate-200";
};

export default function CreditCardCard({ card }) {
  if (!card) return null;

  const {
    cardName = "My Credit Card",
    bankName = "Bank",
    cardNumber = "",
    cardHolder = "",
    cardBrand = "",
    creditLimit = 0,
    availableLimit,
    currency = "INR",
    status = "Active",
    dueDate,
    billingDate,
    outstandingBalance,
  } = card;

  const cardId = card.id ?? card._id;

  const rawLimit = Number(creditLimit);
  const limit = Number.isFinite(rawLimit) ? Math.max(0, rawLimit) : 0;

  const rawOutstanding = Number(outstandingBalance ?? 0);
  const outstanding = Number.isFinite(rawOutstanding)
    ? Math.max(0, rawOutstanding)
    : 0;

  const rawAvailable =
    availableLimit !== undefined && availableLimit !== null
      ? Number(availableLimit)
      : limit - outstanding;

  const available = Number.isFinite(rawAvailable)
    ? Math.max(0, Math.min(limit, rawAvailable))
    : 0;

  const used = Math.max(0, limit - available);

  const usagePercentage =
    limit > 0 ? Math.min(100, (used / limit) * 100) : 0;

  const brand = getBrandStyles(cardBrand);
  const normalizedStatus = String(status).toLowerCase();
  const statusClass = getStatusStyles(status);

  const progressClass =
    usagePercentage >= 80
      ? "bg-rose-500"
      : usagePercentage >= 50
        ? "bg-amber-400"
        : "bg-emerald-400";

  const usageLabel =
    usagePercentage >= 80
      ? "High utilization"
      : usagePercentage >= 50
        ? "Moderate utilization"
        : "Healthy utilization";

  return (
    <article className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.04)] transition-all duration-300 hover:-translate-y-1 hover:border-violet-200 hover:shadow-[0_16px_35px_rgba(15,23,42,0.09)]">

      <div className="p-4 sm:p-5">

        {/* Credit Card Preview */}
        <div className="relative min-h-[210px] overflow-hidden rounded-2xl bg-gradient-to-br from-[#101B3C] via-[#252F75] to-[#5145B5] p-5 text-white shadow-lg shadow-indigo-950/20 sm:p-6">

          {/* Decorative Elements */}
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-7 -top-8 h-40 w-40 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -bottom-24 left-12 h-48 w-48 rounded-full bg-violet-400/10 blur-2xl" />
          <div className="pointer-events-none absolute bottom-0 right-0 h-32 w-32 bg-white/5 blur-3xl" />

          {/* Card Header */}
          <div className="relative flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 backdrop-blur-sm">
                <CreditCard size={21} />
              </div>

              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-wide">
                  {cardName}
                </p>
                <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-indigo-100/80">
                  <Landmark size={12} />
                  {bankName}
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-white/10 bg-white/10 p-2">
              <Wifi
                size={19}
                className="rotate-90 text-white/90"
                aria-label="Contactless card"
              />
            </div>
          </div>

          {/* Card Number */}
          <div className="relative mt-8">
            <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-indigo-100/70">
              Card Number
            </p>

            <p className="mt-2 font-mono text-base tracking-[0.14em] text-white sm:text-lg">
              {getCardNumber(cardNumber)}
            </p>
          </div>

          {/* Card Footer */}
          <div className="relative mt-6 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-indigo-100/70">
                Card Holder
              </p>

              <p className="mt-1 truncate text-xs font-bold uppercase tracking-wider">
                {cardHolder || "CARD HOLDER"}
              </p>
            </div>

            <div className="shrink-0 text-right">
              <p className={`text-lg ${brand.className}`}>
                {brand.label}
              </p>
              <p className="mt-0.5 text-[9px] font-semibold tracking-[0.2em] text-indigo-100/70">
                CREDIT
              </p>
            </div>
          </div>
        </div>

        {/* Available Credit */}
        <div className="mt-5 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-500">
              Available Credit
            </p>

            <p className="mt-1 break-words text-2xl font-bold tracking-tight text-slate-900">
              {formatCurrency(available, currency)}
            </p>

            <p className="mt-1 text-[11px] text-slate-400">
              Out of {formatCurrency(limit, currency)}
            </p>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold capitalize ring-1 ring-inset ${statusClass}`}
          >
            <ShieldCheck size={13} />
            {status}
          </span>
        </div>

        {/* Credit Utilization */}
        <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-slate-700">
                Credit Utilization
              </p>
              <p className="mt-1 text-[10px] text-slate-400">
                {usageLabel}
              </p>
            </div>

            <span className="text-lg font-bold tabular-nums text-slate-900">
              {usagePercentage.toFixed(0)}%
            </span>
          </div>

          <div
            className="mt-4 h-2 overflow-hidden rounded-full bg-slate-200"
            role="progressbar"
            aria-label="Credit utilization"
            aria-valuenow={Math.round(usagePercentage)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={`h-full rounded-full transition-all duration-700 ${progressClass}`}
              style={{ width: `${usagePercentage}%` }}
            />
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] text-slate-400">Used Credit</p>
              <p className="mt-1 text-xs font-bold text-slate-700">
                {formatCurrency(used, currency)}
              </p>
            </div>

            <div className="text-right">
              <p className="text-[10px] text-slate-400">Credit Limit</p>
              <p className="mt-1 text-xs font-bold text-slate-700">
                {formatCurrency(limit, currency)}
              </p>
            </div>
          </div>

          {usagePercentage >= 80 && (
            <div className="mt-3 flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700">
              <CircleAlert size={14} className="mt-0.5 shrink-0" />
              Your credit utilization is high. Consider reducing your outstanding balance.
            </div>
          )}
        </div>

        {/* Billing Information */}
        {(billingDate || dueDate) && (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-100 bg-white p-3.5">
              <div className="flex items-center gap-2 text-slate-400">
                <CalendarDays size={14} />
                <p className="text-[10px] font-semibold uppercase tracking-wide">
                  Billing Date
                </p>
              </div>

              <p className="mt-2 text-sm font-bold text-slate-800">
                {formatDate(billingDate)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-100 bg-white p-3.5">
              <div className="flex items-center gap-2 text-slate-400">
                <CalendarDays size={14} />
                <p className="text-[10px] font-semibold uppercase tracking-wide">
                  Payment Due
                </p>
              </div>

              <p className="mt-2 text-sm font-bold text-slate-800">
                {formatDate(dueDate)}
              </p>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-4">
          {cardId != null ? (
            <>
              <Link
                to={`/credit-cards/${cardId}`}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-3 text-sm font-bold text-white shadow-sm shadow-violet-700/20 transition hover:bg-violet-800 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2"
              >
                <Eye size={16} />
                View Details
                <ArrowUpRight size={15} />
              </Link>

              <Link
                to={`/credit-cards/${cardId}/edit`}
                aria-label={`Edit ${cardName}`}
                title="Edit credit card"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2"
              >
                <Pencil size={17} />
              </Link>
            </>
          ) : (
            <p className="w-full rounded-xl bg-slate-50 px-4 py-3 text-center text-xs text-slate-500">
              Card details are unavailable because its ID is missing.
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
