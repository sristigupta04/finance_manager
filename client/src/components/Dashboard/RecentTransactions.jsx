
import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRight,
  ReceiptText,
  CalendarDays,
  Wallet,
} from "lucide-react";

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(Number(value)) ? Number(value) : 0);

function getTransactionDate(value) {
  if (!value) return null;

  if (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    const [year, month, day] = value.split("-").map(Number);

    const date = new Date(year, month - 1, day);

    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }

    return date;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

function formatTransactionDate(value) {
  const date = getTransactionDate(value);

  if (!date) return "Date unavailable";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function TransactionSkeleton() {
  return (
    <div
      className="flex animate-pulse items-center gap-3 px-5 py-4 sm:gap-4 sm:px-6"
      aria-hidden="true"
    >
      <div className="h-11 w-11 shrink-0 rounded-xl bg-slate-100" />

      <div className="min-w-0 flex-1">
        <div className="h-4 w-36 max-w-full rounded-md bg-slate-100" />
        <div className="mt-2 h-3 w-28 max-w-full rounded-md bg-slate-100" />
      </div>

      <div className="flex flex-col items-end gap-2">
        <div className="h-4 w-24 rounded-md bg-slate-100" />
        <div className="h-4 w-14 rounded-full bg-slate-100" />
      </div>
    </div>
  );
}

export default function RecentTransactions({
  transactions = [],
  loading = false,
  limit = 5,
  onViewAll,
}) {
  const navigate = useNavigate();

  const safeTransactions = Array.isArray(transactions)
    ? transactions
    : [];

  const latestTransactions = useMemo(() => {
    const safeLimit = Math.max(
      1,
      Math.floor(Number(limit) || 5)
    );

    return safeTransactions
      .map((transaction, index) => ({
        transaction,
        index,
        timestamp:
          getTransactionDate(
            transaction?.date ||
              transaction?.createdAt ||
              transaction?.created_at
          )?.getTime() ?? 0,
      }))
      .sort((a, b) => {
        return b.timestamp - a.timestamp || a.index - b.index;
      })
      .slice(0, safeLimit)
      .map(({ transaction }) => transaction);
  }, [safeTransactions, limit]);

  const handleViewAll = () => {
    if (onViewAll) {
      onViewAll();
    } else {
      navigate("/transactions");
    }
  };

  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-shadow duration-200 hover:shadow-md">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600 ring-1 ring-violet-100">
              <ReceiptText size={18} />
            </div>

            <h2 className="text-base font-bold tracking-tight text-slate-900">
              Recent Transactions
            </h2>
          </div>

          <p className="mt-2 text-sm text-slate-500">
            Your latest money movements
          </p>
        </div>

        <button
          type="button"
          onClick={handleViewAll}
          className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-violet-600 transition-colors hover:bg-violet-50 hover:text-violet-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2"
        >
          View all
          <ArrowRight
            size={16}
            className="transition-transform group-hover:translate-x-0.5"
          />
        </button>
      </div>

      {/* Loading */}
      {loading ? (
        <div className="divide-y divide-slate-100">
          {Array.from({ length: 5 }).map((_, index) => (
            <TransactionSkeleton key={index} />
          ))}
        </div>
      ) : latestTransactions.length === 0 ? (
        /* Empty state */
        <div className="flex min-h-64 flex-col items-center justify-center px-5 py-10 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-indigo-50 text-violet-600 shadow-sm">
            <Wallet size={27} strokeWidth={1.8} />
          </div>

          <h3 className="mt-4 text-sm font-bold text-slate-900">
            No transactions yet
          </h3>

          <p className="mt-1.5 max-w-xs text-sm leading-6 text-slate-500">
            Once you add income or expenses, your latest activity will appear here.
          </p>

          <button
            type="button"
            onClick={handleViewAll}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-violet-600 transition hover:bg-violet-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
          >
            View transactions
            <ArrowRight size={15} />
          </button>
        </div>
      ) : (
        /* Transaction list */
        <div className="divide-y divide-slate-100">
          {latestTransactions.map((item, index) => {
            const type = String(item?.type || "").toLowerCase();

            const isIncome = type === "income";
            const isExpense = type === "expense";

            const id =
              item?._id ||
              item?.id ||
              `${item?.title || item?.name || "transaction"}-${index}`;

            const amount = Number(item?.amount);
            const safeAmount = Number.isFinite(amount)
              ? Math.abs(amount)
              : 0;

            const transactionTitle =
              item?.title ||
              item?.name ||
              "Untitled transaction";

            const transactionDate =
              item?.date ||
              item?.createdAt ||
              item?.created_at;

            const Icon = isIncome
              ? ArrowDownLeft
              : isExpense
                ? ArrowUpRight
                : ReceiptText;

            const iconStyle = isIncome
              ? "bg-emerald-50 text-emerald-600"
              : isExpense
                ? "bg-rose-50 text-rose-600"
                : "bg-slate-100 text-slate-500";

            const amountStyle = isIncome
              ? "text-emerald-600"
              : isExpense
                ? "text-slate-900"
                : "text-slate-600";

            const badgeStyle = isIncome
              ? "bg-emerald-50 text-emerald-700"
              : isExpense
                ? "bg-rose-50 text-rose-700"
                : "bg-slate-100 text-slate-600";

            return (
              <article
                key={id}
                className="group flex min-w-0 items-center gap-3 px-5 py-4 transition-colors duration-200 hover:bg-slate-50/80 sm:gap-4 sm:px-6"
              >
                {/* Transaction icon */}
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${iconStyle}`}
                >
                  <Icon size={21} strokeWidth={2} />
                </div>

                {/* Transaction details */}
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-semibold text-slate-900">
                    {transactionTitle}
                  </h3>

                  <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                    <span className="max-w-28 truncate">
                      {item?.category || "Uncategorized"}
                    </span>

                    <span
                      aria-hidden="true"
                      className="text-slate-300"
                    >
                      ·
                    </span>

                    <span className="inline-flex items-center gap-1 whitespace-nowrap">
                      <CalendarDays
                        size={12}
                        className="shrink-0 text-slate-400"
                      />
                      {formatTransactionDate(transactionDate)}
                    </span>
                  </div>
                </div>

                {/* Amount and type */}
                <div className="shrink-0 text-right">
                  <p
                    className={`whitespace-nowrap text-sm font-bold tabular-nums ${amountStyle}`}
                  >
                    {isIncome ? "+" : isExpense ? "−" : ""}
                    {formatCurrency(safeAmount)}
                  </p>

                  <span
                    className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${badgeStyle}`}
                  >
                    {isIncome
                      ? "Income"
                      : isExpense
                        ? "Expense"
                        : item?.type || "Other"}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Footer */}
      {!loading && latestTransactions.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3 sm:px-6">
          <p className="text-xs font-medium text-slate-500">
            Showing{" "}
            <span className="font-bold text-slate-700">
              {latestTransactions.length}
            </span>{" "}
            of{" "}
            <span className="font-bold text-slate-700">
              {safeTransactions.length}
            </span>{" "}
            transactions
          </p>

          <button
            type="button"
            onClick={handleViewAll}
            className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 transition hover:text-violet-800"
          >
            See all activity
            <ArrowRight size={13} />
          </button>
        </div>
      )}
    </section>
  );
}
