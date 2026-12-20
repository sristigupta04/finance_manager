
import { Link } from "react-router-dom";
import {
  Wallet,
  ArrowUpRight,
  Pencil,
  Eye,
  Building2,
  CheckCircle2,
  Clock3,
  Ban,
  CreditCard,
  Landmark,
} from "lucide-react";

const accountTypeStyles = {
  Savings: "bg-blue-50 text-blue-700 border-blue-100",
  Current: "bg-violet-50 text-violet-700 border-violet-100",
  Salary: "bg-emerald-50 text-emerald-700 border-emerald-100",
  Business: "bg-amber-50 text-amber-700 border-amber-100",
  Cash: "bg-orange-50 text-orange-700 border-orange-100",
  Other: "bg-slate-100 text-slate-700 border-slate-200",
};

const getStatusDetails = (status) => {
  const normalizedStatus = String(status || "Active").toLowerCase();

  if (normalizedStatus === "active") {
    return {
      label: "Active",
      icon: CheckCircle2,
      className: "bg-emerald-50 text-emerald-700 border-emerald-100",
    };
  }

  if (normalizedStatus === "pending") {
    return {
      label: "Pending",
      icon: Clock3,
      className: "bg-amber-50 text-amber-700 border-amber-100",
    };
  }

  if (normalizedStatus === "inactive") {
    return {
      label: "Inactive",
      icon: Ban,
      className: "bg-slate-100 text-slate-600 border-slate-200",
    };
  }

  return {
    label: String(status || "Unknown"),
    icon: Ban,
    className: "bg-slate-100 text-slate-600 border-slate-200",
  };
};

const formatCurrency = (amount, currency = "INR") => {
  const value = Number(amount);
  const safeValue = Number.isFinite(value) ? value : 0;

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(safeValue);
  } catch {
    return `₹${safeValue.toLocaleString("en-IN")}`;
  }
};

const maskAccountNumber = (accountNumber) => {
  if (!accountNumber) return "•••• ••••";

  const digits = String(accountNumber).replace(/\s/g, "");

  if (digits.length <= 4) {
    return `•••• ${digits}`;
  }

  return `•••• •••• ${digits.slice(-4)}`;
};

export default function AccountCard({ account }) {
  if (!account) return null;

  const {
    id,
    _id,
    accountName = "My Account",
    bankName = "Bank",
    accountType = "Other",
    accountNumber = "",
    currentBalance,
    openingBalance = 0,
    currency = "INR",
    status = "Active",
  } = account;

  const accountId = id ?? _id;

  const balance =
    currentBalance !== undefined && currentBalance !== null
      ? currentBalance
      : openingBalance;

  const numericBalance = Number(balance);
  const safeBalance = Number.isFinite(numericBalance)
    ? numericBalance
    : 0;

  const isNegative = safeBalance < 0;

  const typeClass =
    accountTypeStyles[accountType] || accountTypeStyles.Other;

  const statusDetails = getStatusDetails(status);
  const StatusIcon = statusDetails.icon;

  const detailsPath = accountId
    ? `/bank-accounts/${accountId}`
    : "/bank-accounts";

  const editPath = accountId
    ? `/bank-accounts/${accountId}/edit`
    : "/bank-accounts";

  const canNavigate = accountId != null;

  const AccountIcon =
    accountType === "Cash"
      ? Wallet
      : accountType === "Credit"
        ? CreditCard
        : Landmark;

  return (
    <article
      className="
        group relative isolate overflow-hidden
        rounded-2xl border border-slate-200/80
        bg-white
        shadow-[0_4px_20px_rgba(15,23,42,0.04)]
        transition-all duration-300
        hover:-translate-y-1
        hover:border-violet-200
        hover:shadow-[0_14px_35px_rgba(109,40,217,0.10)]
      "
    >
      {/* Background decoration */}
      <div
        className="
          pointer-events-none absolute -right-16 -top-16
          h-48 w-48 rounded-full
          bg-violet-100/50 blur-3xl
          transition-transform duration-500
          group-hover:scale-125
        "
      />

      <div className="relative p-5 sm:p-6">

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="
                flex h-12 w-12 shrink-0 items-center justify-center
                rounded-xl bg-emerald-700
                text-white shadow-lg shadow-emerald-900/15
              "
            >
              <Building2 size={22} strokeWidth={1.8} />
            </div>

            <div className="min-w-0">
              <h3
                className="truncate text-base font-bold text-slate-900"
                title={accountName}
              >
                {accountName}
              </h3>

              <p
                className="mt-1 truncate text-sm text-slate-500"
                title={bankName}
              >
                {bankName}
              </p>
            </div>
          </div>

          <span
            className={`
              inline-flex shrink-0 items-center
              rounded-full border px-2.5 py-1
              text-[11px] font-semibold
              ${typeClass}
            `}
          >
            {accountType}
          </span>
        </div>

        {/* Account number */}
        <div className="mt-6 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
              Account number
            </p>

            <p className="mt-1.5 font-mono text-sm tracking-[0.16em] text-slate-600">
              {maskAccountNumber(accountNumber)}
            </p>
          </div>

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-100 bg-slate-50 text-slate-500">
            <AccountIcon size={17} />
          </div>
        </div>

        {/* Balance panel */}
        <div
          className="
            relative mt-5 overflow-hidden
            rounded-xl border border-slate-200/70
            bg-slate-50
            p-4 sm:p-5
          "
        >
          <div className="pointer-events-none absolute -right-5 -top-8 h-28 w-28 rounded-full bg-white/60 blur-2xl" />

          <div className="relative">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-violet-600 shadow-sm">
                  <Wallet size={16} />
                </div>

                <p className="text-xs font-semibold text-slate-500">
                  Current balance
                </p>
              </div>

              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {currency}
              </span>
            </div>

            <p
              className={`
                mt-4 break-words text-2xl font-bold
                tracking-tight sm:text-[28px]
                ${isNegative ? "text-rose-600" : "text-slate-900"}
              `}
            >
              {formatCurrency(safeBalance, currency)}
            </p>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-3">
              <span
                className={`
                  inline-flex items-center gap-1.5
                  rounded-full border px-2.5 py-1
                  text-[11px] font-semibold
                  ${statusDetails.className}
                `}
              >
                <StatusIcon size={13} />
                {statusDetails.label}
              </span>

              <span className="text-[11px] font-medium text-slate-400">
                Account balance
              </span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-5 flex items-center gap-3">
          {canNavigate ? (
            <>
              <Link
                to={detailsPath}
                className="
                  inline-flex min-h-11 flex-1 items-center
                  justify-center gap-2 rounded-xl
                  bg-emerald-700
                  px-4 py-3 text-sm font-semibold text-white
                  shadow-md shadow-emerald-900/10
                  transition-all duration-200
                  hover:-translate-y-0.5 hover:bg-emerald-800 hover:shadow-lg
                  hover:shadow-emerald-900/20
                  focus:outline-none focus:ring-2
                  focus:ring-emerald-500 focus:ring-offset-2
                "
              >
                <Eye size={16} />
                View Details
                <ArrowUpRight size={15} />
              </Link>

              <Link
                to={editPath}
                aria-label={`Edit ${accountName}`}
                title="Edit account"
                className="
                  inline-flex h-11 w-11 shrink-0
                  items-center justify-center rounded-xl
                  border border-slate-200 bg-white
                  text-slate-600 transition-all duration-200
                  hover:border-violet-200 hover:bg-violet-50
                  hover:text-violet-700
                  focus:outline-none focus:ring-2
                  focus:ring-violet-500 focus:ring-offset-2
                "
              >
                <Pencil size={17} />
              </Link>
            </>
          ) : (
            <div className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center text-xs text-slate-500">
              Account ID unavailable
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
