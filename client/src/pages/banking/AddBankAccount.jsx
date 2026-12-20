
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Landmark,
  LockKeyhole,
  Plus,
  ShieldCheck,
} from "lucide-react";

import useBankAccount from "../../hooks/useBankAccount";

const initialForm = {
  accountName: "",
  bankName: "",
  accountType: "Savings",
  accountNumber: "",
  openingBalance: "",
  currency: "INR",
  status: "Active",
  notes: "",
};

const accountTypes = [
  "Savings",
  "Current",
  "Salary",
  "Cash Wallet",
  "Fixed Deposit",
];

const currencies = [
  { value: "INR", label: "INR — Indian Rupee (₹)" },
  { value: "USD", label: "USD — US Dollar ($)" },
  { value: "EUR", label: "EUR — Euro (€)" },
  { value: "GBP", label: "GBP — British Pound (£)" },
];

const formatMoney = (amount, currency = "INR") => {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(Number(amount) || 0);
  } catch {
    return `${currency} ${Number(amount) || 0}`;
  }
};

function Field({ label, name, required, error, children }) {
  return (
    <div className="min-w-0">
      <label
        htmlFor={name}
        className="text-sm font-semibold text-slate-700"
      >
        {label}
        {required && (
          <span className="ml-1 text-rose-500">*</span>
        )}
      </label>

      {children}

      {error && (
        <p className="mt-1.5 text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}

export default function AddBankAccount() {
  const navigate = useNavigate();

  const {
    accounts = [],
    createAccount,
    loading: hookLoading,
    error: hookError,
    clearError,
  } = useBankAccount({ autoFetch: true });

  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  const inputClass =
    "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-100 disabled:cursor-not-allowed disabled:bg-slate-50";

  const openingBalance = Number(form.openingBalance) || 0;

  const previewBalance = useMemo(
    () => formatMoney(openingBalance, form.currency),
    [openingBalance, form.currency]
  );

  const updateField = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
      submit: "",
    }));

    setSuccess(false);
    clearError?.();
  };

  const validateForm = () => {
    const nextErrors = {};

    if (!form.accountName.trim()) {
      nextErrors.accountName = "Please enter an account nickname.";
    }

    if (!form.bankName.trim()) {
      nextErrors.bankName = "Please enter the bank or provider name.";
    }

    if (!/^\d{4}$/.test(form.accountNumber)) {
      nextErrors.accountNumber = "Enter exactly four digits.";
    }

    if (
      form.openingBalance === "" ||
      !Number.isFinite(Number(form.openingBalance)) ||
      Number(form.openingBalance) < 0
    ) {
      nextErrors.openingBalance = "Enter a valid non-negative balance.";
    }

    if (
      form.openingBalance !== "" &&
      Number(form.openingBalance) > 999999999999
    ) {
      nextErrors.openingBalance = "Balance is too large.";
    }

    if (
      !Number.isFinite(Number(form.openingBalance)) ||
      !Number.isFinite(Number(form.openingBalance) * 100) ||
      !Number.isInteger(Number(form.openingBalance) * 100)
    ) {
      nextErrors.openingBalance =
        "Enter a balance with maximum two decimal places.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    setSuccess(false);

    if (!validateForm()) return;

    clearError?.();
    setSaving(true);

    try {
      // Duplicate check against accounts fetched from backend.
      const duplicate = accounts.some((account) => {
        const existingBank = String(
          account.bankName || ""
        ).trim().toLowerCase();

        const existingNumber = String(
          account.accountNumber ||
          account.lastFourDigits ||
          account.last4 ||
          ""
        ).replace(/\D/g, "").slice(-4);

        return (
          existingBank === form.bankName.trim().toLowerCase() &&
          existingNumber === form.accountNumber
        );
      });

      if (duplicate) {
        setErrors({
          accountNumber:
            "An account with this bank and last four digits already exists.",
        });
        return;
      }

      const balance = Number(form.openingBalance);

      const payload = {
        accountName: form.accountName.trim(),
        bankName: form.bankName.trim(),
        accountType: form.accountType,
        accountNumber: form.accountNumber,
        openingBalance: balance,
        currentBalance: balance,
        currency: form.currency,
        status: form.status,
        notes: form.notes.trim(),
      };

      await createAccount(payload);

      setForm({ ...initialForm });
      setErrors({});
      setSuccess(true);
    } catch (error) {
      setErrors({
        submit:
          error?.response?.data?.message ||
          error?.message ||
          hookError ||
          "Unable to save bank account. Please try again.",
      });
    } finally {
      setSaving(false);
    }
  };

  const busy = saving || hookLoading;

  return (
    <main className="min-h-screen bg-[#f7f8fc] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">

        {/* Back navigation */}
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-violet-700"
        >
          <ArrowLeft size={17} />
          Back
        </button>

        {/* Header */}
        <header className="mb-7">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-600">
            <span>Banking</span>
            <span className="text-slate-300">/</span>
            <span>Accounts</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Add Bank Account
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Add your bank account or cash wallet to manage
            your finances in one place.
          </p>
        </header>

        {/* Success message */}
        {success && (
          <div
            role="status"
            className="mb-5 flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
              <CheckCircle2 size={19} />
              Bank account added successfully.
            </div>

            <Link
              to="/bank-accounts"
              className="text-sm font-semibold text-emerald-800 underline underline-offset-4"
            >
              View accounts
            </Link>
          </div>
        )}

        {/* Live preview */}
        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
              <Landmark size={18} className="text-violet-600" />
              Account preview
            </div>

            <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
              {form.status}
            </span>
          </div>

          <div className="mt-6 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div className="min-w-0">
              <h2 className="break-words text-xl font-bold text-slate-900 sm:text-2xl">
                {form.accountName || "Your account nickname"}
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                {form.bankName || "Bank or provider name"}
                {form.accountNumber
                  ? ` · •••• ${form.accountNumber}`
                  : ""}
              </p>

              <span className="mt-4 inline-flex rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                {form.accountType}
              </span>
            </div>

            <div className="sm:text-right">
              <p className="text-xs font-medium text-slate-400">
                Opening balance
              </p>

              <p className="mt-1 break-words text-2xl font-bold tracking-tight text-slate-900">
                {previewBalance}
              </p>
            </div>
          </div>
        </section>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
        >
          {(errors.submit || hookError) && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
            >
              {errors.submit || hookError}
            </div>
          )}

          {/* Section heading */}
          <div className="mb-7 flex items-center gap-3 border-b border-slate-100 pb-5">
            <div className="rounded-xl bg-violet-50 p-3 text-violet-700">
              <Building2 size={21} />
            </div>

            <div>
              <h2 className="font-bold text-slate-900">
                Account Information
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Enter your account details below.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

            <Field
              label="Account nickname"
              name="accountName"
              required
              error={errors.accountName}
            >
              <input
                id="accountName"
                name="accountName"
                type="text"
                value={form.accountName}
                onChange={updateField}
                placeholder="e.g. My Savings"
                maxLength={50}
                className={inputClass}
                disabled={busy}
                aria-invalid={Boolean(errors.accountName)}
              />
            </Field>

            <Field
              label="Bank / Provider name"
              name="bankName"
              required
              error={errors.bankName}
            >
              <input
                id="bankName"
                name="bankName"
                type="text"
                value={form.bankName}
                onChange={updateField}
                placeholder="e.g. SBI, HDFC, Cash"
                maxLength={60}
                className={inputClass}
                disabled={busy}
                aria-invalid={Boolean(errors.bankName)}
              />
            </Field>

            <Field
              label="Account type"
              name="accountType"
              required
            >
              <select
                id="accountType"
                name="accountType"
                value={form.accountType}
                onChange={updateField}
                className={inputClass}
                disabled={busy}
              >
                {accountTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              label="Last 4 digits"
              name="accountNumber"
              required
              error={errors.accountNumber}
            >
              <input
                id="accountNumber"
                name="accountNumber"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={4}
                value={form.accountNumber}
                onChange={(event) => {
                  setForm((previous) => ({
                    ...previous,
                    accountNumber: event.target.value
                      .replace(/\D/g, "")
                      .slice(0, 4),
                  }));

                  setErrors((previous) => ({
                    ...previous,
                    accountNumber: "",
                    submit: "",
                  }));

                  setSuccess(false);
                  clearError?.();
                }}
                placeholder="1234"
                className={inputClass}
                disabled={busy}
                aria-invalid={Boolean(errors.accountNumber)}
              />

              <p className="mt-1.5 text-xs text-slate-400">
                Enter only the last four digits.
              </p>
            </Field>

            <Field
              label="Opening balance"
              name="openingBalance"
              required
              error={errors.openingBalance}
            >
              <input
                id="openingBalance"
                name="openingBalance"
                type="number"
                min="0"
                step="0.01"
                value={form.openingBalance}
                onChange={updateField}
                placeholder="0.00"
                className={inputClass}
                disabled={busy}
                aria-invalid={Boolean(errors.openingBalance)}
              />
            </Field>

            <Field label="Currency" name="currency">
              <select
                id="currency"
                name="currency"
                value={form.currency}
                onChange={updateField}
                className={inputClass}
                disabled={busy}
              >
                {currencies.map((currency) => (
                  <option
                    key={currency.value}
                    value={currency.value}
                  >
                    {currency.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Account status" name="status">
              <select
                id="status"
                name="status"
                value={form.status}
                onChange={updateField}
                className={inputClass}
                disabled={busy}
              >
                <option value="Active">Active</option>
                <option value="Archived">Archived</option>
              </select>
            </Field>

            <Field label="Notes" name="notes">
              <textarea
                id="notes"
                name="notes"
                value={form.notes}
                onChange={updateField}
                rows={3}
                maxLength={500}
                placeholder="Add a note about this account..."
                className={`${inputClass} resize-y`}
                disabled={busy}
              />
            </Field>
          </div>

          {/* Security information */}
          <div className="mt-7 flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <LockKeyhole
              size={19}
              className="mt-0.5 shrink-0 text-violet-600"
            />

            <div>
              <p className="text-sm font-semibold text-slate-800">
                Protect your banking information
              </p>

              <p className="mt-1 text-xs leading-5 text-slate-500">
                Never enter your complete account number,
                banking password, PIN or OTP. Only the last
                four digits are required.
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => navigate(-1)}
              disabled={busy}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Saving account...
                </>
              ) : (
                <>
                  <Plus size={17} />
                  Save Bank Account
                </>
              )}
            </button>
          </div>
        </form>

        {/* Footer */}
        <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck size={15} />
          Your account details are submitted through the Finora backend API.
        </div>
      </div>
    </main>
  );
}
