
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeftRight,
  ArrowRight,
  Plus,
  Search,
  ArrowUpRight,
  Wallet,
  X,
  Download,
  RefreshCw,
  Landmark,
  CheckCircle2,
  AlertCircle,
  Ban,
} from "lucide-react";

import useBankAccount from "../../hooks/useBankAccount";
import useTransfer from "../../hooks/useTransfer";

const initialForm = {
  fromAccountId: "",
  toAccountId: "",
  amount: "",
  date: getToday(),
  reference: "",
  notes: "",
};

function getToday() {
  const date = new Date();
  const offset = date.getTimezoneOffset();

  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
}

const getAccountId = (account) =>
  account?._id ?? account?.id ?? "";

const getTransferId = (transfer) =>
  transfer?._id ?? transfer?.id ?? "";

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.message ||
  fallback;

const formatCurrency = (amount, currency = "INR") => {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(Number(amount) || 0);
  } catch {
    return `${currency} ${(Number(amount) || 0).toLocaleString("en-IN")}`;
  }
};

const formatDate = (value) => {
  if (!value) return "—";

  // Keep YYYY-MM-DD values from shifting due to UTC parsing.
  const dateOnly = String(value).match(/^(\d{4})-(\d{2})-(\d{2})(?:T00:00:00(?:\.000)?Z?)?$/);

  const date = dateOnly
    ? new Date(
        Number(dateOnly[1]),
        Number(dateOnly[2]) - 1,
        Number(dateOnly[3])
      )
    : new Date(value);

  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const normalizeStatus = (status) =>
  String(status || "Pending").trim().toLowerCase();

const escapeCSV = (value) => {
  let text = String(value ?? "");

  // Prevent spreadsheet formula injection.
  if (/^[\s]*[=+\-@]/.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""')}"`;
};

export default function MoneyTransfers() {
  const {
    accounts = [],
    loading: accountsLoading = false,
    error: accountError,
    fetchAccounts,
  } = useBankAccount({ autoFetch: true });

  const {
    transfers = [],
    fetchTransfers,
    createTransfer,
    cancelTransfer,
    loading: transfersLoading = false,
    error: transferError,
    clearError,
  } = useTransfer({ autoFetch: true });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [cancellingId, setCancellingId] = useState("");

  const activeAccounts = useMemo(
    () =>
      accounts.filter(
        (account) =>
          normalizeStatus(account.status || "Active") === "active" &&
          getAccountId(account)
      ),
    [accounts]
  );

  const selectedFromAccount = useMemo(
    () =>
      activeAccounts.find(
        (account) =>
          String(getAccountId(account)) === String(form.fromAccountId)
      ),
    [activeAccounts, form.fromAccountId]
  );

  const selectedToAccount = useMemo(
    () =>
      activeAccounts.find(
        (account) =>
          String(getAccountId(account)) === String(form.toAccountId)
      ),
    [activeAccounts, form.toAccountId]
  );

  const accountMap = useMemo(() => {
    const map = new Map();

    accounts.forEach((account) => {
      map.set(String(getAccountId(account)), account);
    });

    return map;
  }, [accounts]);

  const getAccountName = (accountId, fallback) => {
    const account = accountMap.get(String(accountId));

    return (
      account?.accountName ||
      account?.bankName ||
      fallback ||
      "Bank account"
    );
  };

  const filteredTransfers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return transfers
      .filter((transfer) => {
        const fromName = getAccountName(
          transfer.fromAccountId,
          transfer.fromAccountName
        );

        const toName = getAccountName(
          transfer.toAccountId,
          transfer.toAccountName
        );

        const searchableText = [
          fromName,
          toName,
          transfer.reference,
          transfer.notes,
          transfer.date,
          transfer.status,
          transfer.amount,
          transfer.currency,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        const matchesSearch = searchableText.includes(query);

        const matchesStatus =
          statusFilter === "All" ||
          normalizeStatus(transfer.status) === statusFilter.toLowerCase();

        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        const dateA = new Date(a.date || a.createdAt || 0).getTime();
        const dateB = new Date(b.date || b.createdAt || 0).getTime();

        return dateB - dateA;
      });
  }, [transfers, accountMap, search, statusFilter]);

  const completedTransfers = useMemo(
    () =>
      transfers.filter(
        (transfer) => normalizeStatus(transfer.status) === "completed"
      ),
    [transfers]
  );

  // Never combine INR, USD, or other currencies into one misleading total.
  const totalsByCurrency = useMemo(() => {
    return completedTransfers.reduce((totals, transfer) => {
      const currency = transfer.currency || "INR";
      const amount = Number(transfer.amount);

      if (!Number.isFinite(amount) || amount < 0) return totals;

      totals[currency] = (totals[currency] || 0) + amount;

      return totals;
    }, {});
  }, [completedTransfers]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  };

  const handleRefresh = async () => {
    setError("");
    setSuccess("");
    clearError?.();

    try {
      await Promise.all([
        fetchAccounts?.(),
        fetchTransfers?.(),
      ]);
    } catch (err) {
      setError(
        getErrorMessage(err, "Banking records refresh nahi ho paaye.")
      );
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) return;

    setError("");
    setSuccess("");
    clearError?.();

    if (activeAccounts.length < 2) {
      setError("Transfer ke liye kam se kam 2 active bank accounts required hain.");
      return;
    }

    if (!form.fromAccountId || !form.toAccountId) {
      setError("Source aur destination account select karo.");
      return;
    }

    if (String(form.fromAccountId) === String(form.toAccountId)) {
      setError("Source aur destination accounts different hone chahiye.");
      return;
    }

    const amount = Number(form.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Transfer amount zero se greater hona chahiye.");
      return;
    }

    if (!form.date) {
      setError("Transfer date select karo.");
      return;
    }

    if (!selectedFromAccount || !selectedToAccount) {
      setError("Selected bank account active nahi hai ya available nahi hai.");
      return;
    }

    const fromCurrency = selectedFromAccount.currency || "INR";
    const toCurrency = selectedToAccount.currency || "INR";

    if (fromCurrency !== toCurrency) {
      setError(
        "Dono accounts ki currency same honi chahiye. Currency conversion abhi supported nahi hai."
      );
      return;
    }

    const fromBalance = Number(
      selectedFromAccount.currentBalance ??
      selectedFromAccount.balance
    );

    if (
      Number.isFinite(fromBalance) &&
      amount > fromBalance
    ) {
      setError(
        "Transfer amount available account balance se zyada hai. Latest balance refresh karke check karo."
      );
      return;
    }

    const payload = {
      fromAccountId: getAccountId(selectedFromAccount),
      toAccountId: getAccountId(selectedToAccount),
      fromAccountName:
        selectedFromAccount.accountName ||
        selectedFromAccount.bankName ||
        "Source account",
      toAccountName:
        selectedToAccount.accountName ||
        selectedToAccount.bankName ||
        "Destination account",
      amount,
      currency: fromCurrency,
      date: form.date,
      reference: form.reference.trim(),
      notes: form.notes.trim(),
    };

    if (typeof createTransfer !== "function") {
      setError("Transfer service available nahi hai. Hook integration check karo.");
      return;
    }

    setSubmitting(true);

    try {
      await createTransfer(payload);

      setSuccess(
        "Transfer request successfully backend par submit ho gayi."
      );

      setForm({
        ...initialForm,
        date: getToday(),
      });

      setShowForm(false);

      // Refresh both records after the server has processed the request.
      await Promise.all([
        fetchTransfers?.(),
        fetchAccounts?.(),
      ]);
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Transfer create nahi ho paya. Account records verify karo."
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (transfer) => {
    const transferId = getTransferId(transfer);

    if (!transferId || cancellingId) return;

    if (normalizeStatus(transfer.status) !== "pending") {
      setError("Sirf pending transfers cancel kiye ja sakte hain.");
      return;
    }

    const confirmed = window.confirm(
      "Kya tum is pending transfer ko cancel karna chahti ho?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    clearError?.();
    setCancellingId(String(transferId));

    try {
      if (typeof cancelTransfer !== "function") {
        throw new Error("Transfer cancellation service available nahi hai.");
      }

      await cancelTransfer(transferId);

      setSuccess(
        "Cancellation request process ho gayi. Latest transfer status refresh kar diya gaya hai."
      );

      await Promise.all([
        fetchTransfers?.(),
        fetchAccounts?.(),
      ]);
    } catch (err) {
      setError(
        getErrorMessage(err, "Transfer cancel nahi ho paya.")
      );
    } finally {
      setCancellingId("");
    }
  };

  const exportCSV = () => {
    setError("");

    if (filteredTransfers.length === 0) {
      setError("Export karne ke liye koi transfer record nahi hai.");
      return;
    }

    const headers = [
      "Date",
      "From Account",
      "To Account",
      "Reference",
      "Amount",
      "Currency",
      "Status",
      "Notes",
    ];

    const rows = filteredTransfers.map((transfer) => [
      transfer.date,
      getAccountName(
        transfer.fromAccountId,
        transfer.fromAccountName
      ),
      getAccountName(
        transfer.toAccountId,
        transfer.toAccountName
      ),
      transfer.reference,
      transfer.amount,
      transfer.currency || "INR",
      transfer.status || "Pending",
      transfer.notes,
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `money-transfers-${Date.now()}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const isLoading = accountsLoading || transfersLoading;

  return (
    <main className="min-h-screen bg-slate-50 p-4 text-slate-900 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Link
              to="/banking"
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-violet-700"
            >
              <ArrowLeftRight size={16} />
              Banking Dashboard
            </Link>

            <p className="mt-4 text-sm font-semibold text-violet-700">
              Banking / Transfers
            </p>

            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              Money Transfers
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Manage and track transfers between your linked accounts.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isLoading || submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={isLoading ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={() => {
                setShowForm((previous) => !previous);
                setError("");
                setSuccess("");
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-800"
            >
              {showForm ? <X size={18} /> : <Plus size={18} />}
              {showForm ? "Close Form" : "New Transfer"}
            </button>
          </div>
        </header>

        {/* Alerts */}
        {(error || accountError || transferError) && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>
              {error || accountError || transferError}
            </span>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
          >
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            {success}
          </div>
        )}

        {/* Summary */}
        <section className="grid gap-4 sm:grid-cols-2">
          <SummaryCard
            title="Completed Transfers"
            value={completedTransfers.length.toLocaleString("en-IN")}
            icon={<ArrowLeftRight size={21} />}
          />

          <SummaryCard
            title="Total Transferred"
            value={
              Object.keys(totalsByCurrency).length > 0
                ? Object.entries(totalsByCurrency)
                    .map(([currency, amount]) =>
                      formatCurrency(amount, currency)
                    )
                    .join(" · ")
                : formatCurrency(0)
            }
            icon={<Wallet size={21} />}
          />
        </section>

        {/* Transfer Form */}
        {showForm && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
                <ArrowLeftRight size={21} />
              </div>

              <div>
                <h2 className="text-lg font-bold">
                  Create a Transfer
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Submit a transfer between your linked bank accounts.
                </p>
              </div>
            </div>

            {activeAccounts.length < 2 && (
              <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                Transfer ke liye at least 2 active accounts required hain.{" "}
                <Link
                  to="/bank-accounts/add"
                  className="font-semibold underline"
                >
                  Add bank account
                </Link>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="From Account">
                  <select
                    required
                    name="fromAccountId"
                    value={form.fromAccountId}
                    onChange={handleChange}
                    disabled={submitting || accountsLoading}
                    className={inputClass}
                  >
                    <option value="">Select source account</option>

                    {activeAccounts.map((account) => {
                      const id = getAccountId(account);

                      return (
                        <option key={id} value={String(id)}>
                          {account.accountName || "Bank Account"}
                          {" — "}
                          {account.bankName || "Bank"}
                        </option>
                      );
                    })}
                  </select>
                </Field>

                <Field label="To Account">
                  <select
                    required
                    name="toAccountId"
                    value={form.toAccountId}
                    onChange={handleChange}
                    disabled={submitting || accountsLoading}
                    className={inputClass}
                  >
                    <option value="">Select destination account</option>

                    {activeAccounts
                      .filter(
                        (account) =>
                          String(getAccountId(account)) !==
                          String(form.fromAccountId)
                      )
                      .map((account) => {
                        const id = getAccountId(account);

                        return (
                          <option key={id} value={String(id)}>
                            {account.accountName || "Bank Account"}
                            {" — "}
                            {account.bankName || "Bank"}
                          </option>
                        );
                      })}
                  </select>
                </Field>

                <Field label="Transfer Amount">
                  <input
                    required
                    type="number"
                    name="amount"
                    min="0.01"
                    step="0.01"
                    value={form.amount}
                    onChange={handleChange}
                    disabled={submitting}
                    placeholder="Enter amount"
                    className={inputClass}
                  />

                  {selectedFromAccount && (
                    <span className="block text-xs text-slate-500">
                      Currency: {selectedFromAccount.currency || "INR"}
                    </span>
                  )}
                </Field>

                <Field label="Transfer Date">
                  <input
                    required
                    type="date"
                    name="date"
                    value={form.date}
                    onChange={handleChange}
                    disabled={submitting}
                    className={inputClass}
                  />
                </Field>

                <Field label="Reference Number">
                  <input
                    name="reference"
                    maxLength={100}
                    value={form.reference}
                    onChange={handleChange}
                    disabled={submitting}
                    placeholder="Optional reference"
                    className={inputClass}
                  />
                </Field>

                <Field label="Notes">
                  <input
                    name="notes"
                    maxLength={500}
                    value={form.notes}
                    onChange={handleChange}
                    disabled={submitting}
                    placeholder="Optional notes"
                    className={inputClass}
                  />
                </Field>
              </div>

              {selectedFromAccount && selectedToAccount && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    <span className="font-semibold text-slate-800">
                      {selectedFromAccount.accountName || "Source"}
                    </span>
                    <ArrowRight size={16} className="text-violet-600" />
                    <span className="font-semibold text-slate-800">
                      {selectedToAccount.accountName || "Destination"}
                    </span>
                  </div>

                  {(
                    selectedFromAccount.currency || "INR"
                  ) !== (
                    selectedToAccount.currency || "INR"
                  ) && (
                    <p className="mt-2 text-xs font-medium text-rose-600">
                      Different currencies selected. Currency conversion is not
                      currently supported.
                    </p>
                  )}
                </div>
              )}

              <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-xs leading-5 text-blue-900">
                <strong>Security note:</strong> The backend must validate
                account ownership, available balance, duplicate requests and
                account status. It must update both balances atomically and
                determine the final transfer status. The frontend never marks a
                transfer as Completed by itself.
              </div>

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setShowForm(false);
                    setForm({
                      ...initialForm,
                      date: getToday(),
                    });
                    setError("");
                  }}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    submitting ||
                    activeAccounts.length < 2 ||
                    accountsLoading
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting && (
                    <RefreshCw size={16} className="animate-spin" />
                  )}
                  {submitting ? "Submitting..." : "Submit Transfer"}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Filters */}
        <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search accounts or reference..."
              className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className={`${inputClass} sm:max-w-[200px]`}
          >
            <option value="All">All statuses</option>
            <option value="Completed">Completed</option>
            <option value="Pending">Pending</option>
            <option value="Failed">Failed</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <button
            type="button"
            onClick={exportCSV}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Download size={17} />
            Export CSV
          </button>
        </section>

        {/* Transfer History */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 sm:p-6">
            <div>
              <h2 className="font-bold text-slate-900">
                Transfer History
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {filteredTransfers.length} transfer records
              </p>
            </div>

            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              Backend records
            </span>
          </div>

          {isLoading && transfers.length === 0 ? (
            <div className="space-y-3 p-5">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-16 animate-pulse rounded-xl bg-slate-100"
                />
              ))}
            </div>
          ) : filteredTransfers.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
                <ArrowLeftRight size={27} />
              </div>

              <h3 className="mt-4 font-semibold text-slate-900">
                No transfers found
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Create a transfer or change your filters.
              </p>

              {(search || statusFilter !== "All") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("All");
                  }}
                  className="mt-4 text-sm font-semibold text-violet-700 hover:underline"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Date</th>
                    <th className="px-5 py-4 font-semibold">Transfer Route</th>
                    <th className="px-5 py-4 font-semibold">Reference</th>
                    <th className="px-5 py-4 text-right font-semibold">Amount</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                    <th className="px-5 py-4 text-center font-semibold">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredTransfers.map((transfer) => {
                    const id = getTransferId(transfer);
                    const status = normalizeStatus(transfer.status);
                    const isCancelling = cancellingId === String(id);

                    return (
                      <tr
                        key={id || `${transfer.date}-${transfer.reference}`}
                        className="transition hover:bg-slate-50/80"
                      >
                        <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                          {formatDate(transfer.date)}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="rounded-lg bg-violet-50 p-2 text-violet-700">
                              <ArrowUpRight size={17} />
                            </div>

                            <div className="min-w-0">
                              <p className="font-semibold text-slate-800">
                                {getAccountName(
                                  transfer.fromAccountId,
                                  transfer.fromAccountName
                                )}
                              </p>

                              <div className="my-1 flex items-center gap-1 text-xs text-slate-400">
                                <ArrowRight size={12} />
                                <span>
                                  {getAccountName(
                                    transfer.toAccountId,
                                    transfer.toAccountName
                                  )}
                                </span>
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4 text-slate-500">
                          {transfer.reference || "—"}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-right font-bold text-slate-800">
                          {formatCurrency(
                            transfer.amount,
                            transfer.currency || "INR"
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge status={transfer.status} />
                        </td>

                        <td className="px-5 py-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            {id && (
                              <Link
                                to={`/transfers/${id}`}
                                title="View transfer details"
                                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-50"
                              >
                                View
                              </Link>
                            )}

                            {status === "pending" && id && (
                              <button
                                type="button"
                                disabled={Boolean(cancellingId)}
                                onClick={() => handleCancel(transfer)}
                                title="Cancel pending transfer"
                                className="rounded-lg border border-rose-100 p-2 text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                              >
                                {isCancelling ? (
                                  <RefreshCw
                                    size={15}
                                    className="animate-spin"
                                  />
                                ) : (
                                  <Ban size={15} />
                                )}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs leading-5 text-slate-500">
          <strong className="text-slate-700">Transfer integrity:</strong>{" "}
          Cancellation and balance updates must be enforced by the backend.
          A successful API response should reflect the server-confirmed transfer
          state, not a frontend-generated status.
        </div>
      </div>
    </main>
  );
}

function SummaryCard({ title, value, icon }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{title}</p>

        <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
          {icon}
        </div>
      </div>

      <p className="mt-4 break-words text-2xl font-bold text-slate-900">
        {value}
      </p>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-semibold text-slate-700">
        {label}
      </span>
      {children}
    </label>
  );
}

function StatusBadge({ status }) {
  const normalized = normalizeStatus(status);

  const color =
    normalized === "completed"
      ? "bg-emerald-50 text-emerald-700"
      : normalized === "failed"
        ? "bg-rose-50 text-rose-700"
        : normalized === "cancelled"
          ? "bg-slate-100 text-slate-600"
          : "bg-amber-50 text-amber-700";

  const label =
    normalized.charAt(0).toUpperCase() + normalized.slice(1);

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${color}`}
    >
      {label}
    </span>
  );
}

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100 disabled:cursor-not-allowed disabled:bg-slate-50";
