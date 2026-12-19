
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Eye,
  ReceiptText,
  ArrowUpDown,
  Landmark,
  CalendarDays,
  Hash,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { Link } from "react-router-dom";

const formatCurrency = (amount, currency = "INR") => {
  const value = Number(amount);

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

  if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}(?:T00:00:00(?:\.000)?Z?)?$/.test(date)) {
    const [year, month, day] = date.slice(0, 10).split("-").map(Number);
    const parsed = new Date(year, month - 1, day);

    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getTransactionType = (transaction) => {
  const type = String(
    transaction.type || transaction.transactionType || ""
  ).toLowerCase();

  if (["income", "credit", "deposit"].includes(type)) return "credit";

  if (["expense", "debit", "withdrawal", "payment"].includes(type)) {
    return "debit";
  }

  if (["transfer", "fund_transfer"].includes(type)) return "transfer";

  const direction = String(transaction.direction || "").toLowerCase();

  if (["credit", "income", "deposit"].includes(direction)) return "credit";

  if (["debit", "expense", "withdrawal"].includes(direction)) return "debit";

  return "debit";
};

const typeConfig = {
  credit: {
    label: "Credit",
    icon: ArrowDownLeft,
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    amount: "text-emerald-700",
    iconBg: "bg-emerald-50 text-emerald-600",
    sign: "+",
  },
  debit: {
    label: "Debit",
    icon: ArrowUpRight,
    badge: "bg-rose-50 text-rose-700 ring-rose-200",
    amount: "text-rose-700",
    iconBg: "bg-rose-50 text-rose-600",
    sign: "−",
  },
  transfer: {
    label: "Transfer",
    icon: ArrowLeftRight,
    badge: "bg-blue-50 text-blue-700 ring-blue-200",
    amount: "text-blue-700",
    iconBg: "bg-blue-50 text-blue-600",
    sign: "",
  },
};

const statusConfig = {
  completed: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  success: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  pending: "bg-amber-50 text-amber-700 ring-amber-100",
  failed: "bg-rose-50 text-rose-700 ring-rose-100",
  cancelled: "bg-slate-100 text-slate-600 ring-slate-200",
  reconciled: "bg-blue-50 text-blue-700 ring-blue-100",
};

const getDescription = (transaction) =>
  transaction.description ||
  transaction.merchant ||
  transaction.narration ||
  "Bank transaction";

const getAccountName = (transaction) =>
  transaction.accountName ||
  transaction.bankName ||
  transaction.account?.accountName ||
  "Bank Account";

const getAmount = (transaction) => {
  const amount = Number(transaction.amount ?? 0);
  return Number.isFinite(amount) ? Math.abs(amount) : 0;
};

const getDate = (transaction) =>
  transaction.date ||
  transaction.transactionDate ||
  transaction.createdAt;

const getReference = (transaction) =>
  transaction.referenceNumber ||
  transaction.reference ||
  transaction.id ||
  transaction._id ||
  "—";

const getStatus = (transaction) =>
  String(transaction.status || "Completed").toLowerCase();

export default function BankTransactionTable({
  transactions = [],
  onView,
  onSort,
  sortBy = "newest",
  loading = false,
}) {
  if (loading) {
    return (
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-5">
          <div className="h-5 w-44 animate-pulse rounded bg-slate-100" />
          <div className="mt-2 h-3 w-64 animate-pulse rounded bg-slate-100" />
        </div>

        <div className="hidden md:block">
          <div className="flex gap-5 border-b border-slate-100 bg-slate-50 px-5 py-4">
            {[1, 2, 3, 4, 5, 6, 7].map((item) => (
              <div key={item} className="h-3 flex-1 animate-pulse rounded bg-slate-200" />
            ))}
          </div>

          <div className="divide-y divide-slate-100">
            {[1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="flex items-center gap-5 px-5 py-5">
                <div className="h-11 w-11 animate-pulse rounded-xl bg-slate-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-36 animate-pulse rounded bg-slate-100" />
                  <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
                </div>
                <div className="h-4 w-20 animate-pulse rounded bg-slate-100" />
                <div className="h-4 w-16 animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4 p-4 md:hidden">
          {[1, 2, 3].map((item) => (
            <div key={item} className="flex gap-3">
              <div className="h-11 w-11 animate-pulse rounded-xl bg-slate-100" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-2/3 animate-pulse rounded bg-slate-100" />
                <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.04)]">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700 ring-1 ring-violet-100">
            <ReceiptText size={20} />
          </div>

          <div>
            <h2 className="text-base font-bold tracking-tight text-slate-900">
              Bank Transactions
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Review and manage your bank activity
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5">
          <ReceiptText size={15} className="text-violet-600" />
          <span className="text-xs font-semibold text-slate-600">
            {transactions.length}{" "}
            {transactions.length === 1 ? "Transaction" : "Transactions"}
          </span>
        </div>
      </div>

      {/* Empty State */}
      {transactions.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-50 text-violet-600 ring-1 ring-violet-100">
            <ReceiptText size={28} />
          </div>

          <h3 className="mt-5 text-base font-bold text-slate-900">
            No transactions found
          </h3>

          <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
            There are no transactions matching your current filters.
            Try adjusting your filters or import a bank statement.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[950px] text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80">
                  {[
                    "Transaction",
                    "Account",
                    "Date",
                    "Type",
                    "Amount",
                    "Status",
                    "Action",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className={`px-5 py-4 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-500 ${
                        heading === "Amount"
                          ? "text-right"
                          : heading === "Action"
                            ? "text-center"
                            : ""
                      }`}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {transactions.map((transaction, index) => {
                  const type = getTransactionType(transaction);
                  const config = typeConfig[type];
                  const TypeIcon = config.icon;
                  const status = getStatus(transaction);
                  const statusClass =
                    statusConfig[status] || "bg-slate-100 text-slate-600 ring-slate-200";

                  const amount = getAmount(transaction);
                  const currency = transaction.currency || "INR";
                  const transactionId = transaction.id ?? transaction._id;

                  return (
                    <tr
                      key={transactionId ?? index}
                      className="group transition-colors duration-150 hover:bg-violet-50/30"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${config.iconBg}`}>
                            <TypeIcon size={19} />
                          </div>

                          <div className="min-w-0">
                            <p className="max-w-[220px] truncate text-sm font-semibold text-slate-800 group-hover:text-violet-700">
                              {getDescription(transaction)}
                            </p>

                            <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
                              <Hash size={11} />
                              {getReference(transaction)}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <Landmark size={15} className="shrink-0 text-slate-400" />
                          <p className="max-w-[170px] truncate text-sm font-medium text-slate-700">
                            {getAccountName(transaction)}
                          </p>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <CalendarDays size={14} className="text-slate-400" />
                          {formatDate(getDate(transaction))}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-bold ring-1 ring-inset ${config.badge}`}>
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          {config.label}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        <span className={`text-sm font-bold tabular-nums ${config.amount}`}>
                          {config.sign}
                          {formatCurrency(amount, currency)}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-1.5 text-[11px] font-bold capitalize ring-1 ring-inset ${statusClass}`}>
                          {status}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-center">
                        <TransactionAction
                          transaction={transaction}
                          onView={onView}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="divide-y divide-slate-100 md:hidden">
            {transactions.map((transaction, index) => {
              const type = getTransactionType(transaction);
              const config = typeConfig[type];
              const TypeIcon = config.icon;
              const status = getStatus(transaction);
              const statusClass =
                statusConfig[status] || "bg-slate-100 text-slate-600 ring-slate-200";

              const amount = getAmount(transaction);
              const currency = transaction.currency || "INR";

              return (
                <div
                  key={transaction.id ?? transaction._id ?? index}
                  className="p-4 transition-colors hover:bg-slate-50/70"
                >
                  <div className="flex items-start gap-3">
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${config.iconBg}`}>
                      <TypeIcon size={20} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <p className="min-w-0 break-words text-sm font-bold text-slate-800">
                          {getDescription(transaction)}
                        </p>

                        <p className={`shrink-0 text-sm font-bold tabular-nums ${config.amount}`}>
                          {config.sign}
                          {formatCurrency(amount, currency)}
                        </p>
                      </div>

                      <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                        <Landmark size={12} />
                        <span className="truncate">{getAccountName(transaction)}</span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${config.badge}`}>
                          {config.label}
                        </span>

                        <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ring-1 ring-inset ${statusClass}`}>
                          {status}
                        </span>

                        <span className="text-[11px] text-slate-400">
                          {formatDate(getDate(transaction))}
                        </span>
                      </div>

                      <div className="mt-2 flex items-center justify-between gap-3">
                        <span className="truncate text-[10px] text-slate-400">
                          Ref: {getReference(transaction)}
                        </span>

                        <TransactionAction
                          transaction={transaction}
                          onView={onView}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Footer */}
      {transactions.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-5 py-3.5">
          <p className="text-xs font-medium text-slate-500">
            Showing <span className="font-bold text-slate-700">{transactions.length}</span>{" "}
            {transactions.length === 1 ? "transaction" : "transactions"}
          </p>

          {onSort && (
            <button
              type="button"
              onClick={() =>
                onSort(sortBy === "newest" ? "oldest" : "newest")
              }
              className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold text-violet-700 transition hover:bg-violet-50"
            >
              {sortBy === "newest" ? (
                <ArrowDown size={14} />
              ) : (
                <ArrowUp size={14} />
              )}
              {sortBy === "newest" ? "Newest First" : "Oldest First"}
              <ArrowUpDown size={13} />
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function TransactionAction({ transaction, onView }) {
  if (onView) {
    return (
      <button
        type="button"
        onClick={() => onView(transaction)}
        aria-label="View transaction details"
        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-violet-700 transition hover:bg-violet-50"
      >
        <Eye size={14} />
        View
      </button>
    );
  }

  const id = transaction.id ?? transaction._id;

  if (id == null) return null;

  return (
    <Link
      to={`/bank-transactions/${id}`}
      aria-label="View transaction details"
      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-violet-700 transition hover:bg-violet-50"
    >
      <Eye size={14} />
      View
    </Link>
  );
}
