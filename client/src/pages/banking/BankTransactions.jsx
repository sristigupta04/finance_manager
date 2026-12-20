
import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Search,
  Download,
  RefreshCw,
  Trash2,
  ReceiptText,
  Wallet,
  Filter,
  X,
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";

import useBankTransaction from "../../hooks/useBankTransaction";
import useBankAccount from "../../hooks/useBankAccount";

function getId(item) {
  return item?._id ?? item?.id ?? "";
}

function getTransactionType(type) {
  const value = String(type || "").toLowerCase();

  if (["credit", "deposit", "income"].includes(value)) return "credit";
  if (["debit", "withdrawal", "expense"].includes(value)) return "debit";

  return "other";
}

function formatMoney(amount, currency = "INR") {
  const numericAmount = Number(amount);

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(Number.isFinite(numericAmount) ? numericAmount : 0);
  } catch {
    return `${currency} ${(
      Number.isFinite(numericAmount) ? numericAmount : 0
    ).toLocaleString("en-IN")}`;
  }
}

function formatDate(value) {
  if (!value) return "—";

  const text = String(value);
  const dateOnly = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  const date = dateOnly
    ? new Date(
        Number(dateOnly[1]),
        Number(dateOnly[2]) - 1,
        Number(dateOnly[3])
      )
    : new Date(text);

  if (Number.isNaN(date.getTime())) return text;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function escapeCSV(value) {
  let text = String(value ?? "");

  // Prevent spreadsheet formula execution for imported text fields.
  if (/^[\s]*[=+\-@]/.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

function exportCSV(transactions) {
  const headers = [
    "Date",
    "Description",
    "Account",
    "Category",
    "Type",
    "Amount",
    "Currency",
    "Reference",
  ];

  const rows = transactions.map((transaction) => [
    transaction.date || transaction.transactionDate || "",
    transaction.description || transaction.narration || "",
    transaction.accountName || "",
    transaction.category || "",
    transaction.type || "",
    Number(transaction.amount) || 0,
    transaction.currency || "INR",
    transaction.reference || transaction.referenceNumber || "",
  ]);

  const csv = [headers, ...rows]
    .map((row) => row.map(escapeCSV).join(","))
    .join("\r\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = `finora-bank-transactions-${new Date()
    .toISOString()
    .slice(0, 10)}.csv`;

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function SummaryCard({ title, value, icon, tone = "blue", description }) {
  const tones = {
    blue: "bg-slate-100 text-slate-700",
    emerald: "bg-emerald-50 text-emerald-700",
    rose: "bg-rose-50 text-rose-700",
  };

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`rounded-xl p-2.5 ${tones[tone] || tones.blue}`}>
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

function FilterSelect({ label, value, onChange, children }) {
  const id = `bank-filter-${label.toLowerCase().replace(/\s+/g, "-")}`;

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-xs font-semibold text-slate-600"
      >
        {label}
      </label>

      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
      >
        {children}
      </select>
    </div>
  );
}

function getCurrencyTotals(transactions, type) {
  return transactions.reduce((totals, transaction) => {
    if (getTransactionType(transaction.type) !== type) return totals;

    const currency = transaction.currency || "INR";
    const amount = Math.abs(Number(transaction.amount) || 0);

    totals[currency] = (totals[currency] || 0) + amount;
    return totals;
  }, {});
}

function formatCurrencyTotals(totals) {
  const entries = Object.entries(totals);

  if (entries.length === 0) return formatMoney(0, "INR");

  return entries
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([currency, amount]) => formatMoney(amount, currency))
    .join(" · ");
}

export default function BankTransactions() {
  const {
    transactions = [],
    fetchTransactions,
    deleteTransaction,
    loading: transactionLoading = false,
    error: transactionError = "",
    clearError: clearTransactionError,
  } = useBankTransaction({ autoFetch: true });

  const {
    accounts = [],
    fetchAccounts,
    loading: accountLoading = false,
    error: accountError = "",
  } = useBankAccount({ autoFetch: true });

  const [search, setSearch] = useState("");
  const [accountFilter, setAccountFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const loading = transactionLoading || accountLoading;
  const error = actionError || transactionError || accountError;

  const accountMap = useMemo(() => {
    return new Map(
      accounts.map((account) => [String(getId(account)), account])
    );
  }, [accounts]);

  const categories = useMemo(() => {
    return [
      ...new Set(
        transactions
          .map((transaction) => transaction.category)
          .filter(Boolean)
      ),
    ].sort((a, b) => String(a).localeCompare(String(b)));
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLowerCase();

    return transactions
      .filter((transaction) => {
        const account = accountMap.get(String(transaction.accountId));

        const searchableText = [
          transaction.description,
          transaction.narration,
          transaction.accountName,
          account?.accountName,
          account?.bankName,
          transaction.category,
          transaction.reference,
          transaction.referenceNumber,
          transaction.type,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        const matchesSearch = searchableText.includes(query);

        const matchesAccount =
          accountFilter === "all" ||
          String(transaction.accountId) === accountFilter;

        const matchesType =
          typeFilter === "all" ||
          getTransactionType(transaction.type) === typeFilter;

        const matchesCategory =
          categoryFilter === "all" ||
          transaction.category === categoryFilter;

        const transactionDate = String(
          transaction.date || transaction.transactionDate || ""
        ).slice(0, 10);

        const matchesFrom = !fromDate || transactionDate >= fromDate;
        const matchesTo = !toDate || transactionDate <= toDate;

        return (
          matchesSearch &&
          matchesAccount &&
          matchesType &&
          matchesCategory &&
          matchesFrom &&
          matchesTo
        );
      })
      .sort((a, b) => {
        const dateA = String(a.date || a.transactionDate || "");
        const dateB = String(b.date || b.transactionDate || "");
        return dateB.localeCompare(dateA);
      });
  }, [
    transactions,
    accountMap,
    search,
    accountFilter,
    typeFilter,
    categoryFilter,
    fromDate,
    toDate,
  ]);

  const creditTotals = useMemo(
    () => getCurrencyTotals(filteredTransactions, "credit"),
    [filteredTransactions]
  );

  const debitTotals = useMemo(
    () => getCurrencyTotals(filteredTransactions, "debit"),
    [filteredTransactions]
  );

  const resetFilters = useCallback(() => {
    setSearch("");
    setAccountFilter("all");
    setTypeFilter("all");
    setCategoryFilter("all");
    setFromDate("");
    setToDate("");
  }, []);

  const hasActiveFilters = Boolean(
    search ||
      accountFilter !== "all" ||
      typeFilter !== "all" ||
      categoryFilter !== "all" ||
      fromDate ||
      toDate
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    setActionError("");
    setSuccessMessage("");

    try {
      await Promise.all([
        fetchTransactions?.(),
        fetchAccounts?.(),
      ]);
    } catch (refreshError) {
      setActionError(
        refreshError?.message || "Unable to refresh bank transactions."
      );
    } finally {
      setRefreshing(false);
    }
  };

  const handleDelete = async (transaction) => {
    const transactionId = getId(transaction);

    if (!transactionId) {
      setActionError("This transaction does not have a valid ID.");
      return;
    }

    const confirmed = window.confirm(
      "Delete this bank transaction? This action cannot be undone."
    );

    if (!confirmed) return;

    setDeletingId(String(transactionId));
    setActionError("");
    setSuccessMessage("");

    try {
      await deleteTransaction(transactionId);
      setSuccessMessage("Bank transaction deleted successfully.");
    } catch (deleteError) {
      setActionError(
        deleteError?.message || "Unable to delete this transaction."
      );
    } finally {
      setDeletingId("");
    }
  };

  const dismissMessages = () => {
    setActionError("");
    setSuccessMessage("");
    clearTransactionError?.();
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">
              Banking / Transactions
            </p>

            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Bank Transactions
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Review deposits, withdrawals and activity across your bank accounts.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading || refreshing}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                size={17}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <Link
              to="/bank-statements"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <ReceiptText size={17} />
              Statements
            </Link>

            <button
              type="button"
              onClick={() => exportCSV(filteredTransactions)}
              disabled={filteredTransactions.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download size={17} />
              Export CSV
            </button>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <div className="min-w-0 flex-1">{error}</div>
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
              aria-label="Dismiss message"
              className="rounded-md p-1 hover:bg-emerald-100"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <SummaryCard
            title="Transactions Found"
            value={filteredTransactions.length.toLocaleString("en-IN")}
            icon={<ReceiptText size={20} />}
            tone="blue"
            description="Based on current filters"
          />

          <SummaryCard
            title="Total Credits"
            value={formatCurrencyTotals(creditTotals)}
            icon={<ArrowDownLeft size={20} />}
            tone="emerald"
            description="Deposits and incoming amounts"
          />

          <SummaryCard
            title="Total Debits"
            value={formatCurrencyTotals(debitTotals)}
            icon={<ArrowUpRight size={20} />}
            tone="rose"
            description="Withdrawals and outgoing amounts"
          />
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Transaction History
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Search and filter your bank activity.
                </p>
              </div>

              <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                {filteredTransactions.length} records
              </span>
            </div>

            <div className="relative mt-5">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search description, account or reference..."
                aria-label="Search bank transactions"
                className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <FilterSelect
                label="Account"
                value={accountFilter}
                onChange={setAccountFilter}
              >
                <option value="all">All accounts</option>
                {accounts.map((account) => {
                  const id = getId(account);
                  if (!id) return null;

                  return (
                    <option key={id} value={String(id)}>
                      {account.accountName || account.bankName || "Bank account"}
                    </option>
                  );
                })}
              </FilterSelect>

              <FilterSelect
                label="Transaction type"
                value={typeFilter}
                onChange={setTypeFilter}
              >
                <option value="all">All transaction types</option>
                <option value="credit">Credits</option>
                <option value="debit">Debits</option>
                <option value="other">Transfers / Others</option>
              </FilterSelect>

              <FilterSelect
                label="Category"
                value={categoryFilter}
                onChange={setCategoryFilter}
              >
                <option value="all">All categories</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </FilterSelect>

              <div>
                <label
                  htmlFor="bank-transactions-from"
                  className="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  From date
                </label>
                <input
                  id="bank-transactions-from"
                  type="date"
                  value={fromDate}
                  max={toDate || undefined}
                  onChange={(event) => setFromDate(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                />
              </div>

              <div>
                <label
                  htmlFor="bank-transactions-to"
                  className="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  To date
                </label>
                <input
                  id="bank-transactions-to"
                  type="date"
                  value={toDate}
                  min={fromDate || undefined}
                  onChange={(event) => setToDate(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={resetFilters}
                  disabled={!hasActiveFilters}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Filter size={16} />
                  Clear Filters
                </button>
              </div>
            </div>
          </div>

          {loading && transactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
              <LoaderCircle size={30} className="animate-spin text-violet-600" />
              <p className="mt-4 text-sm font-semibold text-slate-700">
                Loading bank transactions...
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Fetching your account activity.
              </p>
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
                <Wallet size={26} />
              </div>

              <h3 className="mt-4 font-semibold text-slate-900">
                {transactions.length === 0
                  ? "No bank transactions yet"
                  : "No matching transactions found"}
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                {transactions.length === 0
                  ? "Import a bank statement to add transactions to your account activity."
                  : "Try changing your search or filters to find the transactions."}
              </p>

              {transactions.length === 0 ? (
                <Link
                  to="/bank-statements"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
                >
                  <Download size={17} />
                  Open Bank Statements
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <X size={16} />
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-4 font-semibold">Date</th>
                    <th className="px-5 py-4 font-semibold">Description</th>
                    <th className="px-5 py-4 font-semibold">Account</th>
                    <th className="px-5 py-4 font-semibold">Category</th>
                    <th className="px-5 py-4 font-semibold">Reference</th>
                    <th className="px-5 py-4 text-right font-semibold">
                      Amount
                    </th>
                    <th className="px-5 py-4 text-right font-semibold">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredTransactions.map((transaction) => {
                    const id = getId(transaction);
                    const type = getTransactionType(transaction.type);
                    const amount = Math.abs(Number(transaction.amount) || 0);
                    const account = accountMap.get(
                      String(transaction.accountId)
                    );

                    const accountName =
                      transaction.accountName ||
                      account?.accountName ||
                      account?.bankName ||
                      "—";

                    return (
                      <tr
                        key={id || `${transaction.date}-${transaction.description}`}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                          {formatDate(
                            transaction.date || transaction.transactionDate
                          )}
                        </td>

                        <td className="max-w-[240px] px-5 py-4">
                          <p className="truncate font-semibold text-slate-900">
                            {transaction.description ||
                              transaction.narration ||
                              "Bank transaction"}
                          </p>
                          <p className="mt-1 text-xs capitalize text-slate-500">
                            {transaction.type || "Transaction"}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {accountName}
                        </td>

                        <td className="px-5 py-4">
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                            {transaction.category || "Uncategorized"}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-slate-500">
                          {transaction.reference ||
                            transaction.referenceNumber ||
                            "—"}
                        </td>

                        <td
                          className={`whitespace-nowrap px-5 py-4 text-right font-bold ${
                            type === "credit"
                              ? "text-emerald-700"
                              : type === "debit"
                                ? "text-rose-600"
                                : "text-slate-900"
                          }`}
                        >
                          {type === "credit"
                            ? "+"
                            : type === "debit"
                              ? "−"
                              : ""}
                          {formatMoney(
                            amount,
                            transaction.currency || "INR"
                          )}
                        </td>

                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleDelete(transaction)}
                            disabled={!id || deletingId === String(id)}
                            title="Delete transaction"
                            aria-label="Delete bank transaction"
                            className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {deletingId === String(id) ? (
                              <LoaderCircle size={16} className="animate-spin" />
                            ) : (
                              <Trash2 size={16} />
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {filteredTransactions.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 px-5 py-4">
              <p className="text-xs text-slate-500">
                Showing {filteredTransactions.length} of {transactions.length} transactions
              </p>

              <button
                type="button"
                onClick={() => exportCSV(filteredTransactions)}
                className="inline-flex items-center gap-2 text-sm font-semibold text-violet-700 transition hover:text-violet-800"
              >
                <Download size={16} />
                Download filtered records
              </button>
            </div>
          )}
        </section>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs leading-5 text-slate-500">
            Transactions shown here are retrieved through Finora's bank transaction
            service. This page does not connect directly to bank networks. Statement
            imports, duplicate detection and reconciliation must be handled by the
            corresponding backend workflows.
          </p>
        </div>
      </div>
    </main>
  );
}
