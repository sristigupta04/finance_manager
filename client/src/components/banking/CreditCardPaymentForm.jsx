
import { useEffect, useState } from "react";
import {
  CreditCard,
  Wallet,
  CalendarDays,
  IndianRupee,
  Landmark,
  FileText,
  Save,
  RotateCcw,
  AlertCircle,
  ShieldCheck,
  ArrowDownCircle,
  CheckCircle2,
  Receipt,
} from "lucide-react";

const getToday = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const defaultValues = {
  cardId: "",
  amount: "",
  paymentDate: getToday(),
  paymentMethod: "Bank Transfer",
  referenceNumber: "",
  notes: "",
};

const inputClass =
  "mt-2 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-sm font-medium text-slate-800 outline-none transition-all duration-200 placeholder:font-normal placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-500/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-70";

const getCardId = (card) => card?.id ?? card?._id;

const getOutstandingBalance = (card) => {
  if (!card) return 0;

  const limit = Math.max(0, Number(card.creditLimit) || 0);

  const available =
    card.availableLimit !== undefined && card.availableLimit !== null
      ? Number(card.availableLimit)
      : limit - (Number(card.outstandingBalance) || 0);

  if (!Number.isFinite(available)) return 0;

  return Math.max(0, limit - Math.max(0, available));
};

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

const normalizeFormData = (data = {}, cards = []) => {
  const defaultCardId =
    cards.length === 1 ? String(getCardId(cards[0]) ?? "") : "";

  return {
    ...defaultValues,
    ...data,
    cardId: data.cardId
      ? String(data.cardId)
      : defaultCardId,
    amount:
      data.amount !== undefined && data.amount !== null
        ? String(data.amount)
        : "",
    paymentDate: data.paymentDate || getToday(),
    referenceNumber: data.referenceNumber || "",
    notes: data.notes || "",
  };
};

export default function CreditCardPaymentForm({
  cards = [],
  initialData = {},
  onSubmit,
  submitLabel = "Record Payment",
  loading = false,
}) {
  const [formData, setFormData] = useState(() =>
    normalizeFormData(initialData, cards)
  );

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    setFormData(normalizeFormData(initialData, cards));
    setErrors({});
    setSubmitError("");
  }, [initialData, cards]);

  const selectedCard = cards.find(
    (card) => String(getCardId(card)) === String(formData.cardId)
  );

  const outstandingBalance = getOutstandingBalance(selectedCard);

  const creditLimit = Math.max(
    0,
    Number(selectedCard?.creditLimit) || 0
  );

  const availableLimit = Math.max(
    0,
    creditLimit - outstandingBalance
  );

  const enteredAmount = Number(formData.amount);
  const hasValidAmount =
    formData.amount.trim() !== "" &&
    Number.isFinite(enteredAmount) &&
    enteredAmount > 0;

  const updateField = (name, value) => {
    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));

    setSubmitError("");
  };

  const validate = () => {
    const nextErrors = {};

    const amount = Number(formData.amount);
    const paymentDate = formData.paymentDate;

    if (!formData.cardId || !selectedCard) {
      nextErrors.cardId = "Please select a valid credit card.";
    }

    if (
      formData.amount.trim() === "" ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !/^\d+(\.\d{1,2})?$/.test(formData.amount.trim())
    ) {
      nextErrors.amount =
        "Enter a valid payment amount greater than zero.";
    } else if (selectedCard && amount > outstandingBalance) {
      nextErrors.amount =
        "Payment cannot exceed the outstanding balance.";
    }

    if (!paymentDate) {
      nextErrors.paymentDate = "Payment date is required.";
    } else if (paymentDate > getToday()) {
      nextErrors.paymentDate =
        "Payment date cannot be in the future.";
    }

    if (formData.referenceNumber.length > 100) {
      nextErrors.referenceNumber =
        "Reference number cannot exceed 100 characters.";
    }

    if (formData.notes.length > 500) {
      nextErrors.notes = "Notes cannot exceed 500 characters.";
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError("");

    if (loading || !validate()) return;

    const payload = {
      ...formData,
      amount: Number(formData.amount),
      cardId: formData.cardId,
      cardName: selectedCard.cardName || selectedCard.cardHolder || "",
      bankName: selectedCard.bankName || "",
      currency: selectedCard.currency || "INR",
      referenceNumber: formData.referenceNumber.trim(),
      notes: formData.notes.trim(),
    };

    try {
      await onSubmit?.(payload);
    } catch (error) {
      setSubmitError(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to record payment. Please try again."
      );
    }
  };

  const resetForm = () => {
    setFormData(normalizeFormData(initialData, cards));
    setErrors({});
    setSubmitError("");
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">

      {/* Submit Error */}
      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {submitError}
        </div>
      )}

      {/* Card Selection */}
      <FormSection
        icon={CreditCard}
        title="Select Credit Card"
        description="Choose the card for which you made a payment."
        iconStyle="bg-violet-50 text-violet-700"
      >
        <Field
          label="Credit Card"
          required
          error={errors.cardId}
        >
          <select
            id="payment-card"
            value={formData.cardId}
            onChange={(event) =>
              updateField("cardId", event.target.value)
            }
            disabled={loading || cards.length === 0}
            className={getInputClass(errors.cardId)}
            aria-invalid={Boolean(errors.cardId)}
          >
            <option value="">Select a card</option>

            {cards.map((card) => {
              const cardId = getCardId(card);

              if (cardId == null) return null;

              return (
                <option key={cardId} value={String(cardId)}>
                  {card.cardName || "Credit Card"} —{" "}
                  {card.bankName || "Bank"}
                </option>
              );
            })}
          </select>
        </Field>

        {cards.length === 0 && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            No credit cards found. Add a credit card before recording
            a payment.
          </div>
        )}

        {selectedCard && (
          <div className="mt-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-violet-100 bg-violet-50/60 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-violet-700 shadow-sm">
                  <CreditCard size={19} />
                </div>

                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {selectedCard.cardName || "Credit Card"}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {selectedCard.bankName || "Bank"}
                  </p>
                </div>
              </div>

              <span className="rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-700">
                Selected
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <InfoCard
                label="Outstanding Balance"
                value={formatCurrency(
                  outstandingBalance,
                  selectedCard.currency
                )}
                icon={Wallet}
                accent="red"
              />

              <InfoCard
                label="Available Credit"
                value={formatCurrency(
                  availableLimit,
                  selectedCard.currency
                )}
                icon={CreditCard}
                accent="green"
              />
            </div>
          </div>
        )}
      </FormSection>

      {/* Payment Details */}
      <FormSection
        icon={IndianRupee}
        title="Payment Details"
        description="Enter the amount and payment information."
        iconStyle="bg-emerald-50 text-emerald-700"
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

          <Field
            label="Payment Amount"
            required
            error={errors.amount}
          >
            <div className="relative">
              <IndianRupee
                size={17}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="payment-amount"
                type="number"
                min="0.01"
                step="0.01"
                value={formData.amount}
                onChange={(event) =>
                  updateField("amount", event.target.value)
                }
                placeholder="Enter amount"
                disabled={loading || !selectedCard}
                className={`${getInputClass(errors.amount)} pl-10`}
                aria-invalid={Boolean(errors.amount)}
              />
            </div>

            {selectedCard && (
              <p className="mt-2 text-[11px] text-slate-500">
                Maximum payable:{" "}
                <span className="font-bold text-slate-700">
                  {formatCurrency(
                    outstandingBalance,
                    selectedCard.currency
                  )}
                </span>
              </p>
            )}
          </Field>

          <Field
            label="Payment Date"
            required
            error={errors.paymentDate}
          >
            <div className="relative">
              <CalendarDays
                size={17}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="payment-date"
                type="date"
                max={getToday()}
                value={formData.paymentDate}
                onChange={(event) =>
                  updateField("paymentDate", event.target.value)
                }
                disabled={loading}
                className={`${getInputClass(errors.paymentDate)} pl-10`}
                aria-invalid={Boolean(errors.paymentDate)}
              />
            </div>
          </Field>

          <div className="sm:col-span-2">
            <Field label="Payment Method">
              <div className="relative">
                <Landmark
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <select
                  id="payment-method"
                  value={formData.paymentMethod}
                  onChange={(event) =>
                    updateField("paymentMethod", event.target.value)
                  }
                  disabled={loading}
                  className={`${inputClass} pl-10`}
                >
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="UPI">UPI</option>
                  <option value="Net Banking">Net Banking</option>
                  <option value="Debit Card">Debit Card</option>
                  <option value="Auto Debit">Auto Debit</option>
                  <option value="Cash">Cash</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </Field>
          </div>

          <div className="sm:col-span-2">
            <Field
              label="Reference Number"
              hint="Optional — UPI reference, bank transaction ID, etc."
              error={errors.referenceNumber}
            >
              <input
                id="payment-reference"
                type="text"
                value={formData.referenceNumber}
                onChange={(event) =>
                  updateField("referenceNumber", event.target.value)
                }
                placeholder="Enter transaction reference"
                disabled={loading}
                maxLength={100}
                className={getInputClass(errors.referenceNumber)}
                aria-invalid={Boolean(errors.referenceNumber)}
              />
            </Field>
          </div>
        </div>
      </FormSection>

      {/* Payment Preview */}
      {selectedCard && hasValidAmount && (
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="text-emerald-700" />
            <p className="text-sm font-bold text-emerald-900">
              Payment Summary
            </p>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-white p-4">
              <p className="text-xs font-medium text-slate-500">
                Payment Amount
              </p>
              <p className="mt-1 text-lg font-bold text-emerald-700">
                {formatCurrency(enteredAmount, selectedCard.currency)}
              </p>
            </div>

            <div className="rounded-xl bg-white p-4">
              <p className="text-xs font-medium text-slate-500">
                Balance After Payment
              </p>
              <p className="mt-1 text-lg font-bold text-slate-900">
                {formatCurrency(
                  Math.max(0, outstandingBalance - enteredAmount),
                  selectedCard.currency
                )}
              </p>
            </div>
          </div>

          {enteredAmount > outstandingBalance && (
            <p className="mt-3 text-xs font-medium text-red-600">
              Amount exceeds the outstanding balance. Please correct it.
            </p>
          )}
        </div>
      )}

      {/* Notes */}
      <FormSection
        icon={FileText}
        title="Payment Notes"
        description="Add an optional note for your records."
        iconStyle="bg-slate-100 text-slate-700"
      >
        <Field label="Notes" error={errors.notes}>
          <textarea
            id="payment-notes"
            rows={4}
            maxLength={500}
            value={formData.notes}
            onChange={(event) =>
              updateField("notes", event.target.value)
            }
            placeholder="e.g. Monthly credit card bill payment"
            disabled={loading}
            className={`${getInputClass(errors.notes)} resize-y`}
            aria-invalid={Boolean(errors.notes)}
          />

          <p className="mt-2 text-right text-[11px] text-slate-400">
            {formData.notes.length}/500 characters
          </p>
        </Field>
      </FormSection>

      {/* Security Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-violet-100 bg-violet-50/70 p-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-violet-700 shadow-sm">
          <ShieldCheck size={19} />
        </div>

        <div>
          <p className="text-sm font-bold text-slate-800">
            Secure Payment Tracking
          </p>
          <p className="mt-1 text-xs leading-5 text-slate-600">
            Record only payment details required for expense tracking.
            Never enter your card PIN, CVV or OTP.
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={resetForm}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RotateCcw size={16} />
          Reset
        </button>

        <button
          type="submit"
          disabled={loading || cards.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-6 py-3 text-sm font-bold text-white shadow-sm shadow-violet-700/20 transition hover:bg-violet-800 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Saving...
            </>
          ) : (
            <>
              <Save size={17} />
              {submitLabel}
            </>
          )}
        </button>
      </div>
    </form>
  );
}

/* Reusable Components */

function FormSection({ icon: Icon, title, description, iconStyle, children }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_3px_18px_rgba(15,23,42,0.035)]">
      <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}>
          <Icon size={20} />
        </div>

        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-900">{title}</h2>
          <p className="mt-0.5 text-xs text-slate-500">{description}</p>
        </div>
      </div>

      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

function Field({ label, required = false, error, hint, children }) {
  return (
    <div className="min-w-0">
      <label
        htmlFor={children?.props?.id}
        className="text-xs font-bold uppercase tracking-[0.07em] text-slate-600"
      >
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </label>

      {children}

      {hint && !error && (
        <p className="mt-1.5 text-[11px] text-slate-400">{hint}</p>
      )}

      {error && <ErrorMessage message={error} />}
    </div>
  );
}

function getInputClass(error) {
  return `${inputClass} ${
    error
      ? "border-red-300 focus:border-red-500 focus:ring-red-500/10"
      : ""
  }`;
}

function InfoCard({ label, value, icon: Icon, accent = "violet" }) {
  const styles = {
    violet: "bg-violet-50 text-violet-700",
    green: "bg-emerald-50 text-emerald-700",
    red: "bg-rose-50 text-rose-700",
  };

  return (
    <div className="rounded-xl border border-slate-100 bg-white p-4">
      <div className="flex items-center gap-2">
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${styles[accent]}`}>
          <Icon size={16} />
        </div>

        <span className="text-xs font-semibold text-slate-500">
          {label}
        </span>
      </div>

      <p className="mt-3 break-words text-lg font-bold text-slate-900">
        {value}
      </p>
    </div>
  );
}

function ErrorMessage({ message }) {
  return (
    <p className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-red-600">
      <AlertCircle size={14} className="mt-0.5 shrink-0" />
      {message}
    </p>
  );
}
