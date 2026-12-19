
import { useMemo, useState } from "react";
import {
  FileSpreadsheet,
  Search,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ReceiptText,
  Wallet,
  X,
  Landmark,
  RefreshCw,
  FileCheck2,
  ShieldCheck,
} from "lucide-react";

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
  const parsedDate = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getTransactionType = (transaction = {}) => {
  const rawType = String(
    transaction.type ||
      transaction.transactionType ||
      transaction.direction ||
      ""
  )
    .trim()
    .toLowerCase();

  if (["credit", "income", "deposit", "cr"].includes(rawType)) {
    return "credit";
  }

  if (
    ["debit", "expense", "withdrawal", "payment", "dr"].includes(rawType)
  ) {
    return "debit";
  }

  if (toNumber(transaction.credit ?? transaction.creditAmount) > 0) {
    return "credit";
  }

  if (toNumber(transaction.debit ?? transaction.debitAmount) > 0) {
    return "debit";
  }

  return "unknown";
};

const getAmount = (transaction, type) => {
  if (type === "credit") {
    return Math.abs(
      toNumber(
        transaction.credit ??
          transaction.creditAmount ??
          transaction.amount
      )
    );
  }

  if (type === "debit") {
    return Math.abs(
      toNumber(
        transaction.debit ??
          transaction.debitAmount ??
          transaction.amount
      )
    );
  }

  return Math.abs(toNumber(transaction.amount));
};

const getDescription = (transaction) =>
  transaction.description ||
  transaction.narration ||
  transaction.particulars ||
  transaction.merchant ||
  "Bank transaction";

const getReference = (transaction) =>
  transaction.referenceNumber ||
  transaction.reference ||
  transaction.refNo ||
  "—";

const getTransactionDate = (transaction) =>
  transaction.date ||
  transaction.transactionDate ||
  transaction.valueDate ||
  transaction.createdAt;

export default function StatementPreview({
  transactions = [],
  fileName = "Bank Statement",
  bankName = "",
  accountNumber = "",
  currency = "INR",
  loading = false,
  onClose,
  onConfirm,
}) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const validTransactions = useMemo(
    () =>
      Array.isArray(transactions)
        ? transactions.filter(
            (transaction) =>
              transaction && typeof transaction === "object"
          )
        : [],
    [transactions]
  );

  const summary = useMemo(() => {
    let credits = 0;
    let debits = 0;
    let creditCount = 0;
    let debitCount = 0;

    validTransactions.forEach((transaction) => {
      const type = getTransactionType(transaction);
      const amount = getAmount(transaction, type);

      if (type === "credit") {
        credits += amount;
        creditCount += 1;
      } else if (type === "debit") {
        debits += amount;
        debitCount += 1;
      }
    });

    return {
      credits,
      debits,
      creditCount,
      debitCount,
      total: validTransactions.length,
    };
  }, [validTransactions]);

  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLowerCase();

    return validTransactions.filter((transaction) => {
      const description = String(getDescription(transaction)).toLowerCase();
      const reference = String(getReference(transaction)).toLowerCase();
      const type = getTransactionType(transaction);

      const matchesSearch =
        !query ||
        description.includes(query) ||
        reference.includes(query);

      const matchesType =
        typeFilter === "all" || type === typeFilter;

      return matchesSearch && matchesType;
    });
  }, [validTransactions, search, typeFilter]);

  const hasFilters = search.trim() !== "" || typeFilter !== "all";

  const clearFilters = () => {
    setSearch("");
    setTypeFilter("all");
  };

  if (loading) {
    return (
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="animate-pulse space-y-5 p-5 sm:p-6">
          <div className="h-7 w-52 rounded-lg bg-slate-100" />
          <div className="h-4 w-64 max-w-full rounded bg-slate-100" />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-28 rounded-2xl bg-slate-100"
              />
            ))}
          </div>

          <div className="h-12 rounded-xl bg-slate-100" />

          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="h-14 rounded-xl bg-slate-50" />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.04)]">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 p-5 sm:p-6">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
            <FileSpreadsheet size={23} />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold tracking-tight text-slate-900">
                Statement Preview
              </h2>

              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                <ShieldCheck size={12} />
                Preview
              </span>
            </div>

            <p className="mt-1 break-all text-sm text-slate-500">
              {fileName}
            </p>

            {(bankName || accountNumber) && (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                {bankName && (
                  <span className="inline-flex items-center gap-1">
                    <Landmark size={12} />
                    {bankName}
                  </span>
                )}

                {bankName && accountNumber && (
                  <span className="text-slate-300">•</span>
                )}

                {accountNumber && (
                  <span>
                    Account •••• {String(accountNumber).slice(-4)}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close statement preview"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 focus:outline-none focus:ring-4 focus:ring-violet-500/10"
          >
            <X size={17} />
          </button>
        )}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-3 border-b border-slate-100 bg-slate-50/50 p-5 sm:grid-cols-3 sm:p-6">
        <SummaryCard
          title="Total Transactions"
          value={summary.total.toLocaleString("en-IN")}
          subtitle="Imported statement rows"
          icon={ReceiptText}
          iconStyles="bg-blue-50 text-blue-700"
        />

        <SummaryCard
          title="Total Credits"
          value={formatCurrency(summary.credits, currency)}
          subtitle={`${summary.creditCount} credit transactions`}
          icon={ArrowDownLeft}
          iconStyles="bg-emerald-50 text-emerald-700"
          valueStyles="text-emerald-700"
        />

        <SummaryCard
          title="Total Debits"
          value={formatCurrency(summary.debits, currency)}
          subtitle={`${summary.debitCount} debit transactions`}
          icon={ArrowUpRight}
          iconStyles="bg-rose-50 text-rose-700"
          valueStyles="text-rose-700"
        />
      </div>

      {/* Search and filters */}
      <div className="border-b border-slate-100 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-800">
              Transaction Details
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Review imported entries before confirming.
            </p>
          </div>

          <span className="rounded-lg bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-700">
            {filteredTransactions.length} records
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_220px]">
          <div className="relative">
            <Search
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search description or reference..."
              aria-label="Search statement transactions"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-3 pl-10 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-500/10"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
            aria-label="Filter statement transactions by type"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-sm text-slate-700 outline-none transition hover:border-slate-300 focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-500/10"
          >
            <option value="all">All transaction types</option>
            <option value="credit">Credits only</option>
            <option value="debit">Debits only</option>
            <option value="unknown">Unknown type</option>
          </select>
        </div>

        {hasFilters && (
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 transition hover:text-violet-900"
            >
              <RefreshCw size={12} />
              Clear filters
            </button>
          </div>
        )}
      </div>

      {/* Transactions */}
      {filteredTransactions.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-100 bg-slate-50 text-slate-400">
            <FileSpreadsheet size={27} />
          </div>

          <h3 className="mt-4 font-bold text-slate-900">
            {validTransactions.length === 0
              ? "No transactions yet"
              : "No matching transactions"}
          </h3>

          <p className="mt-1 max-w-sm text-sm leading-6 text-slate-500">
            {validTransactions.length === 0
              ? "Upload a statement containing transaction rows to preview it here."
              : "We couldn't find transactions matching your search or selected type."}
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
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[800px] text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80">
                  {[
                    "Transaction",
                    "Date",
                    "Type",
                    "Amount",
                    "Reference",
                  ].map((heading, index) => (
                    <th
                      key={heading}
                      className={`whitespace-nowrap px-5 py-4 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-400 ${
                        index === 3 ? "text-right" : "text-left"
                      }`}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredTransactions.map((transaction, index) => {
                  const type = getTransactionType(transaction);
                  const amount = getAmount(transaction, type);

                  return (
                    <tr
                      key={
                        transaction.id ??
                        transaction._id ??
                        `transaction-${index}`
                      }
                      className="transition-colors hover:bg-violet-50/30"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <TransactionIcon type={type} />

                          <div className="min-w-0">
                            <p className="max-w-[280px] truncate text-sm font-semibold text-slate-800">
                              {getDescription(transaction)}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              Bank statement entry
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm font-medium text-slate-500">
                        {formatDate(getTransactionDate(transaction))}
                      </td>

                      <td className="px-5 py-4">
                        <TypeBadge type={type} />
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        <AmountDisplay
                          amount={amount}
                          type={type}
                          currency={currency}
                        />
                      </td>

                      <td className="max-w-[180px] break-all px-5 py-4 text-sm text-slate-500">
                        {getReference(transaction)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="divide-y divide-slate-100 md:hidden">
            {filteredTransactions.map((transaction, index) => {
              const type = getTransactionType(transaction);
              const amount = getAmount(transaction, type);

              return (
                <article
                  key={
                    transaction.id ??
                    transaction._id ??
                    `transaction-${index}`
                  }
                  className="p-4 transition hover:bg-slate-50/60"
                >
                  <div className="flex items-start gap-3">
                    <TransactionIcon type={type} />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="min-w-0 flex-1 break-words text-sm font-semibold text-slate-800">
                          {getDescription(transaction)}
                        </p>

                        <AmountDisplay
                          amount={amount}
                          type={type}
                          currency={currency}
                        />
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <TypeBadge type={type} />

                        <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                          <CalendarDays size={12} />
                          {formatDate(getTransactionDate(transaction))}
                        </span>
                      </div>

                      <p className="mt-2 break-all text-xs text-slate-400">
                        Ref: {getReference(transaction)}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* Footer */}
      <div className="flex flex-col gap-4 border-t border-slate-100 bg-slate-50/60 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="text-sm font-semibold text-slate-700">
            Showing{" "}
            <span className="text-violet-700">
              {filteredTransactions.length}
            </span>{" "}
            of {summary.total} transactions
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Review the statement before importing its transactions.
          </p>
        </div>

        {onConfirm && (
          <button
            type="button"
            onClick={() => onConfirm(filteredTransactions)}
            disabled={filteredTransactions.length === 0}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-violet-200 transition hover:bg-violet-800 focus:outline-none focus:ring-4 focus:ring-violet-500/20 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            <CheckCircle2 size={17} />
            Confirm Import
          </button>
        )}
      </div>
    </section>
  );
}

function TransactionIcon({ type }) {
  const styles =
    type === "credit"
      ? "bg-emerald-50 text-emerald-700"
      : type === "debit"
        ? "bg-rose-50 text-rose-700"
        : "bg-slate-100 text-slate-500";

  return (
    <div
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${styles}`}
    >
      {type === "credit" ? (
        <ArrowDownLeft size={19} />
      ) : type === "debit" ? (
        <ArrowUpRight size={19} />
      ) : (
        <Wallet size={19} />
      )}
    </div>
  );
}

function AmountDisplay({ amount, type, currency }) {
  const styles =
    type === "credit"
      ? "text-emerald-700"
      : type === "debit"
        ? "text-rose-700"
        : "text-slate-700";

  return (
    <span className={`shrink-0 text-sm font-bold tabular-nums ${styles}`}>
      {type === "credit" ? "+" : type === "debit" ? "−" : ""}
      {formatCurrency(amount, currency)}
    </span>
  );
}

function SummaryCard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconStyles,
  valueStyles = "text-slate-900",
}) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.025)] transition hover:border-violet-100 hover:shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-500">
            {title}
          </p>

          <p className={`mt-2 break-words text-xl font-bold tracking-tight ${valueStyles}`}>
            {value}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {subtitle}
          </p>
        </div>

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconStyles}`}
        >
          <Icon size={19} />
        </div>
      </div>
    </div>
  );
}

function TypeBadge({ type }) {
  const config = {
    credit: {
      label: "Credit",
      styles: "bg-emerald-50 text-emerald-700",
    },
    debit: {
      label: "Debit",
      styles: "bg-rose-50 text-rose-700",
    },
    unknown: {
      label: "Unknown",
      styles: "bg-slate-100 text-slate-600",
    },
  };

  const item = config[type] || config.unknown;

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold ${item.styles}`}
    >
      {item.label}
    </span>
  );
}
