
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  LockKeyhole,
  Plus,
  ShieldCheck,
} from "lucide-react";

import useCreditCard from "../../hooks/useCreditCard";

const initialForm = {
  cardName: "",
  bankName: "",
  lastFourDigits: "",
  cardType: "Credit",
  creditLimit: "",
  outstandingAmount: "0",
  statementDate: "",
  dueDate: "",
  minimumDue: "0",
  currency: "INR",
  status: "Active",
};

const currencies = [
  { value: "INR", label: "INR — Indian Rupee (₹)" },
  { value: "USD", label: "USD — US Dollar ($)" },
  { value: "EUR", label: "EUR — Euro (€)" },
  { value: "GBP", label: "GBP — British Pound (£)" },
];

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const formatMoney = (amount, currency = "INR") => {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(toNumber(amount));
  } catch {
    return `${currency} ${toNumber(amount).toLocaleString("en-IN")}`;
  }
};

function Field({ label, name, error, required, children }) {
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

export default function AddCreditCard() {
  const navigate = useNavigate();

  const {
    creditCards = [],
    createCreditCard,
    loading: hookLoading,
    error: hookError,
    clearError,
  } = useCreditCard({ autoFetch: true });

  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState(false);
  const [showDigits, setShowDigits] = useState(false);
  const [saving, setSaving] = useState(false);

  const inputClass =
    "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-100 disabled:cursor-not-allowed disabled:bg-slate-50";

  const creditLimit = toNumber(form.creditLimit);
  const outstanding = toNumber(form.outstandingAmount);
  const availableLimit = Math.max(0, creditLimit - outstanding);

  const utilization = useMemo(() => {
    if (creditLimit <= 0) return 0;

    return Math.min(
      100,
      (outstanding / creditLimit) * 100
    );
  }, [creditLimit, outstanding]);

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

  const validateAmount = (value) => {
    if (
      value === "" ||
      !Number.isFinite(Number(value)) ||
      Number(value) < 0
    ) {
      return false;
    }

    return Number.isInteger(Number(value) * 100);
  };

  const validate = () => {
    const nextErrors = {};

    const limit = Number(form.creditLimit);
    const currentOutstanding = Number(form.outstandingAmount);
    const minimumDue = Number(form.minimumDue);

    if (!form.cardName.trim()) {
      nextErrors.cardName = "Card nickname is required.";
    }

    if (!form.bankName.trim()) {
      nextErrors.bankName = "Bank name is required.";
    }

    if (!/^\d{4}$/.test(form.lastFourDigits)) {
      nextErrors.lastFourDigits = "Enter exactly four digits.";
    }

    if (
      form.creditLimit === "" ||
      !Number.isFinite(limit) ||
      limit <= 0 ||
      !validateAmount(form.creditLimit)
    ) {
      nextErrors.creditLimit =
        "Enter a valid credit limit with maximum two decimal places.";
    }

    if (
      !validateAmount(form.outstandingAmount)
    ) {
      nextErrors.outstandingAmount =
        "Enter a valid outstanding amount.";
    } else if (
      Number.isFinite(limit) &&
      limit > 0 &&
      currentOutstanding > limit
    ) {
      nextErrors.outstandingAmount =
        "Outstanding amount cannot exceed the credit limit.";
    }

    if (!validateAmount(form.minimumDue)) {
      nextErrors.minimumDue = "Enter a valid minimum due.";
    } else if (minimumDue > currentOutstanding) {
      nextErrors.minimumDue =
        "Minimum due cannot exceed the outstanding amount.";
    }

    if (!form.statementDate) {
      nextErrors.statementDate = "Statement date is required.";
    }

    if (!form.dueDate) {
      nextErrors.dueDate = "Payment due date is required.";
    } else if (
      form.statementDate &&
      form.dueDate < form.statementDate
    ) {
      nextErrors.dueDate =
        "Due date must be on or after the statement date.";
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    setSuccess(false);

    if (!validate()) return;

    setSaving(true);
    clearError?.();

    try {
      // Duplicate check against accounts fetched from backend.
      const duplicate = creditCards.some((card) => {
        const existingBank = String(
          card.bankName || ""
        ).trim().toLowerCase();

        const existingDigits = String(
          card.lastFourDigits ??
          card.cardNumber ??
          ""
        ).replace(/\D/g, "").slice(-4);

        return (
          existingBank === form.bankName.trim().toLowerCase() &&
          existingDigits === form.lastFourDigits
        );
      });

      if (duplicate) {
        setErrors({
          lastFourDigits:
            "A card with this bank and last four digits already exists.",
        });
        return;
      }

      const payload = {
        ...form,
        cardName: form.cardName.trim(),
        bankName: form.bankName.trim(),
        lastFourDigits: form.lastFourDigits,
        creditLimit,
        outstandingAmount: outstanding,
        availableLimit,
        minimumDue: toNumber(form.minimumDue),
      };

      await createCreditCard(payload);

      setForm({ ...initialForm });
      setErrors({});
      setShowDigits(false);
      setSuccess(true);
    } catch (error) {
      setErrors({
        submit:
          error?.response?.data?.message ||
          error?.message ||
          hookError ||
          "Unable to save credit card. Please try again.",
      });
    } finally {
      setSaving(false);
    }
  };

  const busy = saving || hookLoading;

  return (
    <main className="min-h-screen bg-[#f7f8fc] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">

        {/* Back */}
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
            <span>Credit Cards</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Add Credit Card
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Track your credit limit, outstanding balance
            and upcoming payment dates.
          </p>
        </header>

        {/* Success */}
        {success && (
          <div
            role="status"
            className="mb-5 flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
              <CheckCircle2 size={19} />
              Credit card added successfully.
            </div>

            <Link
              to="/credit-cards"
              className="text-sm font-semibold text-emerald-800 underline underline-offset-4"
            >
              View cards
            </Link>
          </div>
        )}

        {/* Card Preview */}
        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
              <CreditCard size={19} className="text-violet-600" />
              Card preview
            </div>

            <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
              {form.status}
            </span>
          </div>

          <div className="mt-6 flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-500">
                {form.bankName || "Bank name"}
              </p>

              <h2 className="mt-1 break-words text-xl font-bold text-slate-900">
                {form.cardName || "Your Credit Card"}
              </h2>

              <div className="mt-4 flex items-center gap-3">
                <span className="font-mono text-base font-semibold tracking-wider text-slate-700">
                  {showDigits
                    ? `•••• •••• •••• ${form.lastFourDigits || "••••"}`
                    : `•••• •••• •••• ${form.lastFourDigits || "••••"}`}
                </span>

                <button
                  type="button"
                  onClick={() => setShowDigits((value) => !value)}
                  aria-label={
                    showDigits ? "Hide card digits" : "Show card digits"
                  }
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-violet-600"
                >
                  {showDigits ? (
                    <EyeOff size={17} />
                  ) : (
                    <Eye size={17} />
                  )}
                </button>
              </div>
            </div>

            <span className="w-fit rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">
              {form.cardType}
            </span>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-5 border-t border-slate-100 pt-5">
            <div>
              <p className="text-xs font-medium text-slate-400">
                Credit limit
              </p>
              <p className="mt-1 break-words text-lg font-bold text-slate-900 sm:text-xl">
                {formatMoney(creditLimit, form.currency)}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-400">
                Available limit
              </p>
              <p className="mt-1 break-words text-lg font-bold text-emerald-600 sm:text-xl">
                {formatMoney(availableLimit, form.currency)}
              </p>
            </div>
          </div>

          <div className="mt-6">
            <div className="flex justify-between gap-3 text-xs">
              <span className="font-medium text-slate-500">
                Credit utilization
              </span>
              <span className="font-bold text-slate-700">
                {utilization.toFixed(1)}%
              </span>
            </div>

            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all ${
                  utilization >= 75
                    ? "bg-rose-500"
                    : utilization >= 40
                      ? "bg-amber-500"
                      : "bg-emerald-500"
                }`}
                style={{ width: `${utilization}%` }}
              />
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

          <div className="mb-7 flex items-center gap-3 border-b border-slate-100 pb-5">
            <div className="rounded-xl bg-violet-50 p-3 text-violet-700">
              <CreditCard size={21} />
            </div>

            <div>
              <h2 className="font-bold text-slate-900">
                Card Information
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Enter your credit card information below.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

            <Field
              label="Card nickname"
              name="cardName"
              required
              error={errors.cardName}
            >
              <input
                id="cardName"
                name="cardName"
                value={form.cardName}
                onChange={updateField}
                placeholder="e.g. My Shopping Card"
                maxLength={50}
                className={inputClass}
                disabled={busy}
              />
            </Field>

            <Field
              label="Bank / Issuer"
              name="bankName"
              required
              error={errors.bankName}
            >
              <input
                id="bankName"
                name="bankName"
                value={form.bankName}
                onChange={updateField}
                placeholder="e.g. HDFC Bank"
                maxLength={60}
                className={inputClass}
                disabled={busy}
              />
            </Field>

            <Field
              label="Last 4 digits"
              name="lastFourDigits"
              required
              error={errors.lastFourDigits}
            >
              <input
                id="lastFourDigits"
                name="lastFourDigits"
                value={form.lastFourDigits}
                onChange={(event) => {
                  setForm((previous) => ({
                    ...previous,
                    lastFourDigits: event.target.value
                      .replace(/\D/g, "")
                      .slice(0, 4),
                  }));

                  setErrors((previous) => ({
                    ...previous,
                    lastFourDigits: "",
                    submit: "",
                  }));

                  setSuccess(false);
                  clearError?.();
                }}
                inputMode="numeric"
                autoComplete="off"
                maxLength={4}
                placeholder="1234"
                className={inputClass}
                disabled={busy}
              />

              <p className="mt-1.5 text-xs text-slate-400">
                Only the last four digits are stored.
              </p>
            </Field>

            <Field label="Card type" name="cardType">
              <select
                id="cardType"
                name="cardType"
                value={form.cardType}
                onChange={updateField}
                className={inputClass}
                disabled={busy}
              >
                <option value="Credit">Credit Card</option>
              </select>
            </Field>

            <Field
              label="Total credit limit"
              name="creditLimit"
              required
              error={errors.creditLimit}
            >
              <input
                id="creditLimit"
                name="creditLimit"
                type="number"
                min="0.01"
                step="0.01"
                value={form.creditLimit}
                onChange={updateField}
                placeholder="50000"
                className={inputClass}
                disabled={busy}
              />
            </Field>

            <Field
              label="Current outstanding"
              name="outstandingAmount"
              required
              error={errors.outstandingAmount}
            >
              <input
                id="outstandingAmount"
                name="outstandingAmount"
                type="number"
                min="0"
                step="0.01"
                value={form.outstandingAmount}
                onChange={updateField}
                placeholder="0"
                className={inputClass}
                disabled={busy}
              />
            </Field>

            <Field
              label="Statement date"
              name="statementDate"
              required
              error={errors.statementDate}
            >
              <input
                id="statementDate"
                name="statementDate"
                type="date"
                value={form.statementDate}
                onChange={updateField}
                className={inputClass}
                disabled={busy}
              />
            </Field>

            <Field
              label="Payment due date"
              name="dueDate"
              required
              error={errors.dueDate}
            >
              <input
                id="dueDate"
                name="dueDate"
                type="date"
                value={form.dueDate}
                onChange={updateField}
                min={form.statementDate || undefined}
                className={inputClass}
                disabled={busy}
              />
            </Field>

            <Field
              label="Minimum amount due"
              name="minimumDue"
              required
              error={errors.minimumDue}
            >
              <input
                id="minimumDue"
                name="minimumDue"
                type="number"
                min="0"
                step="0.01"
                value={form.minimumDue}
                onChange={updateField}
                placeholder="0"
                className={inputClass}
                disabled={busy}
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

            <Field label="Card status" name="status">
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
          </div>

          {/* Security */}
          <div className="mt-7 flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <LockKeyhole
              size={19}
              className="mt-0.5 shrink-0 text-violet-600"
            />

            <div>
              <p className="text-sm font-semibold text-slate-800">
                Keep your card information safe
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                Never enter your full card number, CVV,
                PIN or OTP. Only the last four digits are required.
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
                  Saving card...
                </>
              ) : (
                <>
                  <Plus size={17} />
                  Save Credit Card
                </>
              )}
            </button>
          </div>
        </form>

        <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck size={15} />
          Credit card information is submitted through the Finora backend API.
        </div>
      </div>
    </main>
  );
}
