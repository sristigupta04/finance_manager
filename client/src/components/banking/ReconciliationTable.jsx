
import {
  CheckCircle2,
  AlertCircle,
  XCircle,
  ArrowLeftRight,
  Eye,
  Search,
  Filter,
  FileSearch,
  RefreshCw,
  Landmark,
  Wallet,
  ArrowUpRight,
} from "lucide-react";
import { useMemo, useState } from "react";

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const formatCurrency = (amount, currency = "INR") => {
  const value = toNumber(amount);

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

  const value = String(date);
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:T00:00:00(?:\.000)?Z?)?$/);
  const parsed = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const statusConfig = {
  matched: {
    label: "Matched",
    icon: CheckCircle2,
    styles: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    iconStyles: "bg-emerald-100 text-emerald-700",
    dot: "bg-emerald-500",
  },
  unmatched: {
    label: "Unmatched",
    icon: AlertCircle,
    styles: "bg-amber-50 text-amber-700 ring-amber-200",
    iconStyles: "bg-amber-100 text-amber-700",
    dot: "bg-amber-500",
  },
  "bank-only": {
    label: "Bank Only",
    icon: XCircle,
    styles: "bg-rose-50 text-rose-700 ring-rose-200",
    iconStyles: "bg-rose-100 text-rose-700",
    dot: "bg-rose-500",
  },
  "app-only": {
    label: "App Only",
    icon: FileSearch,
    styles: "bg-blue-50 text-blue-700 ring-blue-200",
    iconStyles: "bg-blue-100 text-blue-700",
    dot: "bg-blue-500",
  },
};

const normalizeStatus = (transaction = {}) => {
  const rawStatus = String(
    transaction.matchStatus ||
      transaction.reconciliationStatus ||
      transaction.status ||
      ""
  )
    .toLowerCase()
    .replace(/_/g, "-")
    .trim();

  if (["matched", "reconciled", "match", "completed"].includes(rawStatus)) {
    return "matched";
  }

  if (
    ["bank-only", "bank only", "missing-in-app", "missing-in-system"].includes(
      rawStatus
    )
  ) {
    return "bank-only";
  }

  if (
    ["app-only", "app only", "missing-in-bank", "missing-in-statement"].includes(
      rawStatus
    )
  ) {
    return "app-only";
  }

  return "unmatched";
};

const getBankAmount = (transaction) =>
  toNumber(
    transaction.bankAmount ??
      transaction.statementAmount ??
      transaction.bankTransaction?.amount ??
      0
  );

const getAppAmount = (transaction) =>
  toNumber(
    transaction.appAmount ??
      transaction.transactionAmount ??
      transaction.appTransaction?.amount ??
      0
  );

const getDescription = (transaction) =>
  transaction.description ||
  transaction.narration ||
  transaction.merchant ||
  transaction.bankTransaction?.description ||
  transaction.appTransaction?.description ||
  "Transaction";

const getReference = (transaction, fallback = "") =>
  transaction.referenceNumber ||
  transaction.reference ||
  transaction.bankTransaction?.reference ||
  transaction.appTransaction?.reference ||
  fallback;

export default function ReconciliationTable({
  transactions = [],
  currency = "INR",
  onView,
  onMarkMatched,
  loading = false,
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const safeTransactions = useMemo(
    () =>
      Array.isArray(transactions)
        ? transactions.filter(
            (transaction) =>
              transaction && typeof transaction === "object"
          )
        : [],
    [transactions]
  );

  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLowerCase();

    return safeTransactions.filter((transaction) => {
      const status = normalizeStatus(transaction);
      const description = getDescription(transaction);
      const reference = getReference(
        transaction,
        transaction.id ?? transaction._id ?? ""
      );

      const matchesSearch =
        !query ||
        String(description).toLowerCase().includes(query) ||
        String(reference).toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" || status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [safeTransactions, search, statusFilter]);

  const matchedCount = filteredTransactions.filter(
    (transaction) => normalizeStatus(transaction) === "matched"
  ).length;

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
  };

  const hasFilters = search.trim() !== "" || statusFilter !== "all";

  if (loading) {
    return (
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5 sm:p-6">
          <div className="h-6 w-52 animate-pulse rounded-lg bg-slate-100" />
          <div className="mt-2 h-4 w-72 max-w-full animate-pulse rounded bg-slate-100" />
          <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_220px]">
            <div className="h-11 animate-pulse rounded-xl bg-slate-100" />
            <div className="h-11 animate-pulse rounded-xl bg-slate-100" />
          </div>
        </div>

        <div className="space-y-4 p-5">
          {[1, 2, 3, 4, 5].map((item) => (
            <div
              key={item}
              className="flex items-center gap-4"
            >
              <div className="h-11 w-11 animate-pulse rounded-xl bg-slate-100" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-40 animate-pulse rounded bg-slate-100" />
                <div className="h-3 w-24 animate-pulse rounded bg-slate-50" />
              </div>
              <div className="hidden h-7 w-24 animate-pulse rounded-full bg-slate-100 sm:block" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.04)]">
      {/* Header */}
      <div className="border-b border-slate-100 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
              <ArrowLeftRight size={21} />
            </div>

            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-900">
                Reconciliation Transactions
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Compare bank statement entries against app records.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-3.5 py-2">
            <CheckCircle2 size={16} className="text-emerald-600" />
            <span className="text-sm font-bold text-emerald-700">
              {matchedCount} matched
            </span>
          </div>
        </div>

        {/* Search and filter */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_220px]">
          <div className="relative">
            <Search
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search description or reference..."
              aria-label="Search reconciliation transactions"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-3 pl-10 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-500/10"
            />
          </div>

          <div className="relative">
            <Filter
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter by reconciliation status"
              className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/60 py-3 pl-10 pr-4 text-sm text-slate-700 outline-none transition hover:border-slate-300 focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-500/10"
            >
              <option value="all">All statuses</option>
              <option value="matched">Matched</option>
              <option value="unmatched">Unmatched</option>
              <option value="bank-only">Bank Only</option>
              <option value="app-only">App Only</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-slate-400">
            {filteredTransactions.length} results found
          </p>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 transition hover:text-violet-900"
            >
              <RefreshCw size={12} />
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Empty state */}
      {filteredTransactions.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-100 bg-slate-50 text-slate-400">
            <FileSearch size={27} />
          </div>

          <h3 className="mt-4 font-bold text-slate-900">
            {safeTransactions.length === 0
              ? "No transactions yet"
              : "No matching transactions"}
          </h3>

          <p className="mt-1 max-w-sm text-sm leading-6 text-slate-500">
            {safeTransactions.length === 0
              ? "Import a bank statement or add transactions to start reconciliation."
              : "We couldn't find transactions matching your search or selected status."}
          </p>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 rounded-xl bg-violet-50 px-4 py-2.5 text-sm font-semibold text-violet-700 transition hover:bg-violet-100"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full min-w-[1050px] text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80">
                  {[
                    "Transaction",
                    "Date",
                    "Bank Amount",
                    "App Amount",
                    "Difference",
                    "Status",
                    "Action",
                  ].map((heading, index) => (
                    <th
                      key={heading}
                      className={`whitespace-nowrap px-5 py-4 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-400 ${
                        [2, 3, 4].includes(index)
                          ? "text-right"
                          : index === 6
                            ? "text-center"
                            : "text-left"
                      }`}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredTransactions.map((transaction, index) => {
                  const status = normalizeStatus(transaction);
                  const config = statusConfig[status];
                  const bankAmount = getBankAmount(transaction);
                  const appAmount = getAppAmount(transaction);
                  const difference = bankAmount - appAmount;
                  const description = getDescription(transaction);
                  const id =
                    transaction.id ?? transaction._id ?? `row-${index}`;

                  return (
                    <tr
                      key={id}
                      className="group transition-colors hover:bg-violet-50/30"
                    >
                      <td className="px-5 py-4">
                        <div className="flex min-w-[230px] items-center gap-3">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${config.iconStyles}`}
                          >
                            <config.icon size={18} />
                          </div>

                          <div className="min-w-0">
                            <p className="max-w-[240px] truncate text-sm font-semibold text-slate-800">
                              {description}
                            </p>
                            <p className="mt-1 max-w-[240px] truncate text-xs text-slate-400">
                              Ref: {getReference(transaction, id)}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm font-medium text-slate-500">
                        {formatDate(
                          transaction.date ||
                            transaction.transactionDate ||
                            transaction.createdAt
                        )}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-right text-sm font-semibold tabular-nums text-slate-700">
                        {status === "app-only"
                          ? "—"
                          : formatCurrency(bankAmount, currency)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-right text-sm font-semibold tabular-nums text-slate-700">
                        {status === "bank-only"
                          ? "—"
                          : formatCurrency(appAmount, currency)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        <span
                          className={`text-sm font-bold tabular-nums ${
                            Math.abs(difference) < 0.01
                              ? "text-emerald-700"
                              : "text-amber-700"
                          }`}
                        >
                          {formatCurrency(Math.abs(difference), currency)}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge config={config} />
                      </td>

                      <td className="px-5 py-4">
                        <ActionButtons
                          transaction={transaction}
                          status={status}
                          onView={onView}
                          onMarkMatched={onMarkMatched}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile and tablet cards */}
          <div className="divide-y divide-slate-100 lg:hidden">
            {filteredTransactions.map((transaction, index) => {
              const status = normalizeStatus(transaction);
              const config = statusConfig[status];
              const bankAmount = getBankAmount(transaction);
              const appAmount = getAppAmount(transaction);
              const difference = bankAmount - appAmount;
              const description = getDescription(transaction);
              const id =
                transaction.id ?? transaction._id ?? `row-${index}`;

              return (
                <article
                  key={id}
                  className="p-4 transition hover:bg-slate-50/60 sm:p-5"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${config.iconStyles}`}
                    >
                      <config.icon size={18} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <h3 className="break-words text-sm font-bold text-slate-800">
                            {description}
                          </h3>

                          <p className="mt-1 text-xs text-slate-400">
                            {formatDate(
                              transaction.date ||
                                transaction.transactionDate ||
                                transaction.createdAt
                            )}
                          </p>
                        </div>

                        <StatusBadge config={config} />
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-2.5">
                        <AmountCell
                          label="Bank Amount"
                          value={
                            status === "app-only"
                              ? "—"
                              : formatCurrency(bankAmount, currency)
                          }
                          icon={Landmark}
                        />

                        <AmountCell
                          label="App Amount"
                          value={
                            status === "bank-only"
                              ? "—"
                              : formatCurrency(appAmount, currency)
                          }
                          icon={Wallet}
                        />

                        <div className="col-span-2 flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-3">
                          <span className="text-xs font-medium text-slate-500">
                            Difference
                          </span>

                          <span
                            className={`text-sm font-bold tabular-nums ${
                              Math.abs(difference) < 0.01
                                ? "text-emerald-700"
                                : "text-amber-700"
                            }`}
                          >
                            {formatCurrency(Math.abs(difference), currency)}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <span className="min-w-0 break-all text-xs text-slate-400">
                          Ref: {getReference(transaction, id)}
                        </span>

                        <ActionButtons
                          transaction={transaction}
                          status={status}
                          onView={onView}
                          onMarkMatched={onMarkMatched}
                        />
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-5 py-3.5">
        <p className="text-xs font-medium text-slate-500">
          Showing{" "}
          <span className="font-bold text-slate-700">
            {filteredTransactions.length}
          </span>{" "}
          of{" "}
          <span className="font-bold text-slate-700">
            {safeTransactions.length}
          </span>{" "}
          transactions
        </p>

        <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-400">
          <ArrowLeftRight size={14} />
          Bank vs App comparison
          <ArrowUpRight size={13} />
        </div>
      </div>
    </section>
  );
}

function StatusBadge({ config }) {
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${config.styles}`}
    >
      <Icon size={12} />
      {config.label}
    </span>
  );
}

function AmountCell({ label, value, icon: Icon }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-100 bg-white p-3">
      <div className="flex items-center gap-1.5 text-slate-400">
        {Icon && <Icon size={12} />}
        <p className="text-[11px] font-semibold">{label}</p>
      </div>
      <p className="mt-1.5 break-words text-sm font-bold tabular-nums text-slate-800">
        {value}
      </p>
    </div>
  );
}

function ActionButtons({
  transaction,
  status,
  onView,
  onMarkMatched,
}) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {onView && (
        <button
          type="button"
          onClick={() => onView(transaction)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 focus:outline-none focus:ring-4 focus:ring-violet-500/10"
        >
          <Eye size={14} />
          View
        </button>
      )}

      {onMarkMatched && status !== "matched" && (
        <button
          type="button"
          onClick={() => onMarkMatched(transaction)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/20"
        >
          <CheckCircle2 size={14} />
          Mark Matched
        </button>
      )}
    </div>
  );
}
