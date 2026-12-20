
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Wallet,
  Plus,
  Search,
  Landmark,
  Banknote,
  Pencil,
  Trash2,
  X,
  IndianRupee,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  RefreshCw,
  Eye,
  EyeOff,
  Building2,
} from "lucide-react";

import useBankAccount from "../hooks/useBankAccount";

const EMPTY_FORM = {
  accountName: "",
  bankName: "",
  accountType: "Savings",
  lastFour: "",
  openingBalance: "",
  currency: "INR",
  status: "Active",
};

const ACCOUNT_TYPES = [
  "Savings",
  "Current",
  "Salary",
  "Business",
  "Cash",
  "Other",
];

const CURRENCIES = ["INR", "USD", "EUR", "GBP"];

const TYPE_STYLES = {
  Savings: {
    color: "#0D7A5F",
    background: "bg-violet-50",
    text: "text-violet-700",
  },
  Current: {
    color: "#2F6FDE",
    background: "bg-blue-50",
    text: "text-blue-700",
  },
  Salary: {
    color: "#1F9372",
    background: "bg-teal-50",
    text: "text-teal-700",
  },
  Business: {
    color: "#D97706",
    background: "bg-amber-50",
    text: "text-amber-700",
  },
  Cash: {
    color: "#64748B",
    background: "bg-slate-100",
    text: "text-slate-700",
  },
  Other: {
    color: "#64748B",
    background: "bg-slate-100",
    text: "text-slate-700",
  },
};

function getId(account) {
  return account?._id ?? account?.id ?? "";
}

function getAccountName(account) {
  return account?.accountName || account?.name || "Unnamed account";
}

function getAccountType(account) {
  const type = account?.accountType || account?.type || "Other";

  return ACCOUNT_TYPES.find(
    (item) => item.toLowerCase() === String(type).toLowerCase()
  ) || "Other";
}

function getBankName(account) {
  return account?.bankName || account?.providerName || "";
}

function getLastFour(account) {
  const value =
    account?.lastFourDigits ??
    account?.lastFour ??
    account?.accountNumber ??
    "";

  return String(value).replace(/\D/g, "").slice(-4);
}

function getBalance(account) {
  const value =
    account?.currentBalance ??
    account?.balance ??
    account?.openingBalance ??
    0;

  const number = Number(value);

  return Number.isFinite(number) ? number : 0;
}

function getOpeningBalance(account) {
  const number = Number(account?.openingBalance ?? 0);

  return Number.isFinite(number) ? number : 0;
}

function getCurrency(account) {
  return account?.currency || "INR";
}

function getStatus(account) {
  return account?.status || "Active";
}

function getErrorMessage(error, fallback) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

function formatMoney(amount, currency = "INR") {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(Number(amount) || 0);
  } catch {
    return `${currency} ${Number(amount || 0).toFixed(2)}`;
  }
}

function getCurrencyTotals(accounts) {
  return accounts.reduce((result, account) => {
    const currency = getCurrency(account);
    result[currency] = (result[currency] || 0) + getBalance(account);
    return result;
  }, {});
}

function getAccountPayload(form, isEditing) {
  const payload = {
    accountName: form.accountName.trim(),
    bankName: form.bankName.trim(),
    accountType: form.accountType,
    accountNumber:
      form.accountType === "Cash" ? "" : form.lastFour.trim(),
    currency: form.currency,
    status: form.status,
  };

  if (!isEditing) {
    const openingBalance = Number(form.openingBalance);

    payload.openingBalance = openingBalance;
    payload.currentBalance = openingBalance;
  }

  return payload;
}

function AccountIcon({ type, size = 22 }) {
  if (type === "Cash") {
    return <Banknote size={size} />;
  }

  return <Landmark size={size} />;
}

function SummaryCard({
  title,
  value,
  description,
  icon: Icon,
  accent = "violet",
}) {
  const styles = {
    violet: "bg-violet-50 text-violet-700",
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{title}</p>

        <div className={`rounded-xl p-2.5 ${styles[accent]}`}>
          <Icon size={21} />
        </div>
      </div>

      <p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
        {value}
      </p>

      <p className="mt-2 text-xs text-slate-500">{description}</p>
    </div>
  );
}

function FormField({
  label,
  id,
  error,
  hint,
  children,
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-semibold text-slate-700"
      >
        {label}
      </label>

      {children}

      {error && (
        <p className="mt-1.5 text-xs text-red-600">{error}</p>
      )}

      {!error && hint && (
        <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      )}
    </div>
  );
}

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-50";

export default function BankAccounts() {
  const {
    accounts = [],
    fetchAccounts,
    createAccount,
    updateAccount,
    deleteAccount,
    loading,
    error: hookError,
    clearError,
  } = useBankAccount({ autoFetch: false });

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [showBalances, setShowBalances] = useState(true);

  const loadAccounts = useCallback(async () => {
    setActionError("");

    try {
      await fetchAccounts();
    } catch (error) {
      setActionError(
        getErrorMessage(error, "Unable to load bank accounts.")
      );
    }
  }, [fetchAccounts]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const filteredAccounts = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return accounts;

    return accounts.filter((account) => {
      const searchable = [
        getAccountName(account),
        getBankName(account),
        getAccountType(account),
        getLastFour(account),
        getCurrency(account),
        getStatus(account),
      ]
        .join(" ")
        .toLowerCase();

      return searchable.includes(query);
    });
  }, [accounts, search]);

  const currencyTotals = useMemo(
    () => getCurrencyTotals(accounts),
    [accounts]
  );

  const bankCount = useMemo(
    () =>
      accounts.filter(
        (account) => getAccountType(account) !== "Cash"
      ).length,
    [accounts]
  );

  const cashCount = accounts.length - bankCount;

  function clearFeedback() {
    setSuccess("");
    setActionError("");
    setFormError("");

    if (typeof clearError === "function") {
      clearError();
    }
  }

  function openAddForm() {
    clearFeedback();
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setShowForm(true);
  }

  function openEditForm(account) {
    clearFeedback();

    setEditingId(getId(account));

    setForm({
      accountName: getAccountName(account),
      bankName: getBankName(account),
      accountType: getAccountType(account),
      lastFour: getLastFour(account),
      openingBalance: String(getOpeningBalance(account)),
      currency: getCurrency(account),
      status: getStatus(account),
    });

    setShowForm(true);
  }

  function closeForm() {
    if (saving) return;

    setShowForm(false);
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setFormError("");
  }

  function updateFormField(name, value) {
    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setFormError("");
    setSuccess("");
  }

  function validateForm() {
    if (!form.accountName.trim()) {
      return "Please enter an account name.";
    }

    if (!form.bankName.trim()) {
      return "Please enter the bank or provider name.";
    }

    if (
      form.accountType !== "Cash" &&
      form.lastFour &&
      !/^\d{4}$/.test(form.lastFour)
    ) {
      return "Enter exactly the last 4 digits of the account number.";
    }

    if (!CURRENCIES.includes(form.currency)) {
      return "Please select a supported currency.";
    }

    if (!ACCOUNT_TYPES.includes(form.accountType)) {
      return "Please select a valid account type.";
    }

    if (!editingId) {
      const openingBalance = Number(form.openingBalance);

      if (
        form.openingBalance.trim() === "" ||
        !Number.isFinite(openingBalance) ||
        openingBalance < 0
      ) {
        return "Enter a valid non-negative opening balance.";
      }
    }

    const duplicate = accounts.find((account) => {
      if (getId(account) === editingId) return false;

      const sameBank =
        getBankName(account).trim().toLowerCase() ===
        form.bankName.trim().toLowerCase();

      const sameLastFour =
        getLastFour(account) === form.lastFour.trim();

      const sameType =
        getAccountType(account) === form.accountType;

      return (
        form.accountType !== "Cash" &&
        form.lastFour.trim() &&
        sameBank &&
        sameLastFour &&
        sameType
      );
    });

    if (duplicate) {
      return "An account with this bank name and last four digits already exists.";
    }

    return "";
  }

  async function handleSubmit(event) {
    event.preventDefault();

    clearFeedback();

    const validationError = validateForm();

    if (validationError) {
      setFormError(validationError);
      return;
    }

    const payload = getAccountPayload(form, Boolean(editingId));

    setSaving(true);

    try {
      if (editingId) {
        await updateAccount(editingId, payload);
        setSuccess("Account details updated successfully.");
      } else {
        await createAccount(payload);
        setSuccess("Bank account added successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm({ ...EMPTY_FORM });

      await fetchAccounts();
    } catch (error) {
      setFormError(
        getErrorMessage(
          error,
          "Unable to save this account. Please try again."
        )
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    const accountId = getId(deleteTarget);

    if (!accountId) {
      setActionError("Account ID is missing. Cannot remove this account.");
      return;
    }

    setDeleting(true);
    setActionError("");
    setSuccess("");

    try {
      await deleteAccount(accountId);

      setDeleteTarget(null);
      setSuccess("Account removed successfully.");

      await fetchAccounts();
    } catch (error) {
      setActionError(
        getErrorMessage(
          error,
          "Unable to remove this account. Please try again."
        )
      );
    } finally {
      setDeleting(false);
    }
  }

  function renderBalance(amount, currency) {
    return showBalances
      ? formatMoney(amount, currency)
      : "••••••••";
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-violet-800">
              <Landmark size={15} />
              Banking
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Bank Accounts
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500 sm:text-base">
              Manage your linked bank accounts, savings and cash balances
              in one place.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={loadAccounts}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={17}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={openAddForm}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-800 focus:outline-none focus:ring-4 focus:ring-violet-100"
            >
              <Plus size={18} />
              Add account
            </button>
          </div>
        </header>

        {(actionError || hookError) && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            <AlertCircle size={19} className="mt-0.5 shrink-0" />

            <div className="min-w-0 flex-1">
              <p className="font-semibold">Banking request failed</p>
              <p className="mt-1">
                {actionError || hookError}
              </p>
            </div>

            <button
              type="button"
              onClick={loadAccounts}
              className="shrink-0 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800"
          >
            <CheckCircle2 size={18} />
            {success}
          </div>
        )}

        <section className="mb-7 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Account balances
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Grouped by currency
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowBalances((current) => !current)}
                  aria-label={
                    showBalances ? "Hide balances" : "Show balances"
                  }
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  {showBalances ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>

                <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
                  <Wallet size={22} />
                </div>
              </div>
            </div>

            {loading && accounts.length === 0 ? (
              <div className="mt-5 h-9 w-40 animate-pulse rounded-lg bg-slate-100" />
            ) : Object.keys(currencyTotals).length > 0 ? (
              <div className="mt-4 space-y-2">
                {Object.entries(currencyTotals).map(
                  ([currency, amount]) => (
                    <p
                      key={currency}
                      className="text-2xl font-bold tracking-tight text-slate-900"
                    >
                      {renderBalance(amount, currency)}
                    </p>
                  )
                )}
              </div>
            ) : (
              <p className="mt-5 text-2xl font-bold text-slate-900">
                {formatMoney(0, "INR")}
              </p>
            )}

            <p className="mt-3 text-xs text-slate-500">
              Across {accounts.length} account
              {accounts.length === 1 ? "" : "s"}
            </p>
          </div>

          <SummaryCard
            title="Linked bank accounts"
            value={bankCount}
            description={`${cashCount} cash wallet${cashCount === 1 ? "" : "s"} · ${accounts.length} total accounts`}
            icon={Building2}
            accent="blue"
          />
        </section>

        <div className="mb-5 flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
          <Search size={19} className="shrink-0 text-slate-400" />

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search accounts, banks or last four digits..."
            aria-label="Search bank accounts"
            className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {loading && accounts.length === 0 ? (
          <section className="grid gap-4 md:grid-cols-2">
            {[1, 2].map((item) => (
              <div
                key={item}
                className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
              >
                <div className="h-5 w-40 rounded bg-slate-100" />
                <div className="mt-4 h-4 w-28 rounded bg-slate-100" />
                <div className="mt-8 h-8 w-36 rounded bg-slate-100" />
                <div className="mt-6 h-10 rounded bg-slate-100" />
              </div>
            ))}
          </section>
        ) : filteredAccounts.length > 0 ? (
          <section className="grid gap-4 md:grid-cols-2">
            {filteredAccounts.map((account) => {
              const accountId = getId(account);
              const type = getAccountType(account);
              const style = TYPE_STYLES[type];
              const currency = getCurrency(account);
              const balance = getBalance(account);
              const lastFour = getLastFour(account);
              const status = getStatus(account);

              return (
                <article
                  key={accountId}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-violet-200 hover:shadow-md"
                >
                  <div
                    className="h-1"
                    style={{ backgroundColor: style.color }}
                  />

                  <div className="p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`rounded-xl p-3 ${style.background} ${style.text}`}
                        >
                          <AccountIcon type={type} size={23} />
                        </div>

                        <div className="min-w-0">
                          <h2 className="truncate font-bold text-slate-900">
                            {getAccountName(account)}
                          </h2>

                          <p className="mt-1 truncate text-sm text-slate-500">
                            {getBankName(account)}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${style.background} ${style.text}`}
                      >
                        {type}
                      </span>
                    </div>

                    <div className="mt-7">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Current balance
                      </p>

                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <p className="text-2xl font-bold tracking-tight text-slate-900">
                          {renderBalance(balance, currency)}
                        </p>

                        <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-500">
                          {currency}
                        </span>
                      </div>

                      {lastFour && (
                        <p className="mt-2 text-sm text-slate-500">
                          Account ending in •••• {lastFour}
                        </p>
                      )}
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                      <div>
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                            status.toLowerCase() === "active"
                              ? "text-emerald-700"
                              : "text-slate-500"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              status.toLowerCase() === "active"
                                ? "bg-emerald-500"
                                : "bg-slate-400"
                            }`}
                          />
                          {status}
                        </span>

                        <p className="mt-1 text-xs text-slate-400">
                          Linked account
                        </p>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => openEditForm(account)}
                          aria-label={`Edit ${getAccountName(account)}`}
                          className="rounded-lg border border-slate-200 p-2.5 text-slate-600 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            clearFeedback();
                            setDeleteTarget(account);
                          }}
                          aria-label={`Remove ${getAccountName(account)}`}
                          className="rounded-lg border border-slate-200 p-2.5 text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
              <Landmark size={27} />
            </div>

            <h2 className="mt-4 font-bold text-slate-900">
              {search ? "No matching accounts" : "No bank accounts yet"}
            </h2>

            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
              {search
                ? "Try a different account name, bank name or last four digits."
                : "Add your first account to start organizing your banking activity."}
            </p>

            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="mt-5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Clear search
              </button>
            ) : (
              <button
                type="button"
                onClick={openAddForm}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-800"
              >
                <Plus size={17} />
                Add first account
              </button>
            )}
          </div>
        )}

        <div className="mt-7 flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <IndianRupee
            size={19}
            className="mt-0.5 shrink-0 text-violet-700"
          />

          <p className="text-xs leading-5 text-slate-500">
            Account information is managed through your Finora banking
            service. Balances shown here depend on the backend account
            records and transaction integration. This does not connect
            directly to your bank. Never enter your PIN, password, CVV or OTP.
          </p>
        </div>
      </div>

      {/* Add / Edit account modal */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="account-form-title"
            className="my-auto w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-7"
          >
            <div className="mb-6 flex items-start justify-between gap-3">
              <div>
                <h2
                  id="account-form-title"
                  className="text-xl font-bold text-slate-900"
                >
                  {editingId ? "Edit account" : "Add bank account"}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {editingId
                    ? "Update account information without changing its ledger balance."
                    : "Add an account to your Finora banking workspace."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                aria-label="Close form"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <FormField label="Account name *" id="account-name">
                <input
                  id="account-name"
                  required
                  maxLength={80}
                  value={form.accountName}
                  onChange={(event) =>
                    updateFormField("accountName", event.target.value)
                  }
                  placeholder="e.g. Personal Savings"
                  autoComplete="off"
                  className={inputClass}
                />
              </FormField>

              <FormField label="Bank / provider name *" id="bank-name">
                <input
                  id="bank-name"
                  required
                  maxLength={80}
                  value={form.bankName}
                  onChange={(event) =>
                    updateFormField("bankName", event.target.value)
                  }
                  placeholder="e.g. SBI, HDFC Bank, Cash"
                  className={inputClass}
                />
              </FormField>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Account type *" id="account-type">
                  <select
                    id="account-type"
                    value={form.accountType}
                    onChange={(event) =>
                      updateFormField("accountType", event.target.value)
                    }
                    className={inputClass}
                  >
                    {ACCOUNT_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Currency *" id="account-currency">
                  <select
                    id="account-currency"
                    value={form.currency}
                    onChange={(event) =>
                      updateFormField("currency", event.target.value)
                    }
                    className={inputClass}
                  >
                    {CURRENCIES.map((currency) => (
                      <option key={currency} value={currency}>
                        {currency}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>

              {form.accountType !== "Cash" && (
                <FormField
                  label="Last 4 digits (optional)"
                  id="account-last-four"
                  hint="Enter only the last four digits. Never enter your complete account number."
                >
                  <input
                    id="account-last-four"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={4}
                    value={form.lastFour}
                    onChange={(event) =>
                      updateFormField(
                        "lastFour",
                        event.target.value.replace(/\D/g, "").slice(0, 4)
                      )
                    }
                    placeholder="4821"
                    className={inputClass}
                  />
                </FormField>
              )}

              {!editingId ? (
                <FormField
                  label="Opening balance *"
                  id="account-opening-balance"
                  hint="Initial account balance when you add this account."
                >
                  <input
                    id="account-opening-balance"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    required
                    value={form.openingBalance}
                    onChange={(event) =>
                      updateFormField(
                        "openingBalance",
                        event.target.value
                      )
                    }
                    placeholder="0.00"
                    className={inputClass}
                  />
                </FormField>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Current ledger balance
                  </p>

                  <p className="mt-2 text-xl font-bold text-slate-900">
                    {formatMoney(
                      getBalance(
                        accounts.find(
                          (account) => getId(account) === editingId
                        )
                      ),
                      form.currency
                    )}
                  </p>

                  <p className="mt-2 text-xs leading-5 text-slate-500">
                    Current balance is read-only here. Use transactions or
                    reconciliation to change the account balance.
                  </p>
                </div>
              )}

              <FormField label="Account status" id="account-status">
                <select
                  id="account-status"
                  value={form.status}
                  onChange={(event) =>
                    updateFormField("status", event.target.value)
                  }
                  className={inputClass}
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="Archived">Archived</option>
                </select>
              </FormField>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving && (
                    <LoaderCircle size={17} className="animate-spin" />
                  )}

                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save changes"
                      : "Add account"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Delete confirmation */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !deleting
            ) {
              setDeleteTarget(null);
            }
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-account-title"
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <Trash2 size={22} />
            </div>

            <h2
              id="delete-account-title"
              className="text-xl font-bold text-slate-900"
            >
              Remove this account?
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              You are removing{" "}
              <strong className="text-slate-700">
                {getAccountName(deleteTarget)}
              </strong>{" "}
              from your Finora account records.
            </p>

            <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">
              If this account has linked transactions or transfers, the
              backend should prevent deletion or require archival to
              preserve financial history.
            </p>

            {actionError && (
              <p role="alert" className="mt-3 text-sm text-red-600">
                {actionError}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
              >
                {deleting && (
                  <LoaderCircle size={16} className="animate-spin" />
                )}
                {deleting ? "Removing..." : "Remove account"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
