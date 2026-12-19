
import { useEffect, useState } from "react";
import {
  CreditCard,
  Building2,
  UserRound,
  Wallet,
  CalendarDays,
  FileText,
  Save,
  RotateCcw,
  AlertCircle,
  ShieldCheck,
  Landmark,
  CircleDollarSign,
  CheckCircle2,
} from "lucide-react";

const defaultValues = {
  cardName: "",
  bankName: "",
  cardBrand: "Visa",
  cardNumber: "",
  cardHolder: "",
  creditLimit: "0",
  availableLimit: "",
  currency: "INR",
  billingDate: "",
  dueDate: "",
  status: "Active",
  notes: "",
};

const inputClass =
  "mt-2 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-sm font-medium text-slate-800 outline-none transition-all duration-200 placeholder:font-normal placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-500/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-70";

const labelClass =
  "text-xs font-bold uppercase tracking-[0.07em] text-slate-600";

const normalizeFormData = (data = {}) => ({
  ...defaultValues,
  ...data,
  cardName: data.cardName ?? "",
  bankName: data.bankName ?? "",
  cardBrand: data.cardBrand ?? "Visa",
  cardNumber: data.cardNumber ? String(data.cardNumber) : "",
  cardHolder: data.cardHolder ?? "",
  creditLimit:
    data.creditLimit !== undefined && data.creditLimit !== null
      ? String(data.creditLimit)
      : "0",
  availableLimit:
    data.availableLimit !== undefined && data.availableLimit !== null
      ? String(data.availableLimit)
      : "",
  billingDate: data.billingDate != null ? String(data.billingDate) : "",
  dueDate: data.dueDate != null ? String(data.dueDate) : "",
  notes: data.notes ?? "",
});

export default function CreditCardForm({
  initialData = {},
  onSubmit,
  submitLabel = "Save Credit Card",
  loading = false,
}) {
  const [formData, setFormData] = useState(() =>
    normalizeFormData(initialData)
  );

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    setFormData(normalizeFormData(initialData));
    setErrors({});
    setSubmitError("");
  }, [initialData]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => {
      const next = {
        ...previous,
        [name]: value,
      };

      if (name === "creditLimit" && previous.availableLimit === "") {
        next.availableLimit = value;
      }

      return next;
    });

    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));

    setSubmitError("");
  };

  const handleCardNumberChange = (event) => {
    const value = event.target.value.replace(/\D/g, "").slice(0, 19);

    setFormData((previous) => ({
      ...previous,
      cardNumber: value,
    }));

    setErrors((previous) => ({
      ...previous,
      cardNumber: "",
    }));

    setSubmitError("");
  };

  const validate = () => {
    const nextErrors = {};

    const cardNumber = formData.cardNumber.replace(/\s/g, "");
    const creditLimit = Number(formData.creditLimit);
    const availableLimit = Number(formData.availableLimit);

    if (!formData.cardName.trim()) {
      nextErrors.cardName = "Card name is required.";
    } else if (formData.cardName.trim().length > 60) {
      nextErrors.cardName = "Card name must be under 60 characters.";
    }

    if (!formData.bankName.trim()) {
      nextErrors.bankName = "Bank name is required.";
    } else if (formData.bankName.trim().length > 60) {
      nextErrors.bankName = "Bank name must be under 60 characters.";
    }

    if (cardNumber && !/^\d{4,19}$/.test(cardNumber)) {
      nextErrors.cardNumber =
        "Enter a valid card number containing 4–19 digits.";
    }

    if (
      formData.creditLimit.trim() === "" ||
      !Number.isFinite(creditLimit) ||
      creditLimit < 0 ||
      !/^\d+(\.\d{1,2})?$/.test(formData.creditLimit.trim())
    ) {
      nextErrors.creditLimit =
        "Enter a valid non-negative credit limit with up to 2 decimal places.";
    }

    if (
      formData.availableLimit !== "" &&
      (
        !Number.isFinite(availableLimit) ||
        availableLimit < 0 ||
        availableLimit > creditLimit ||
        !/^\d+(\.\d{1,2})?$/.test(formData.availableLimit.trim())
      )
    ) {
      nextErrors.availableLimit =
        "Available credit must be between zero and the credit limit.";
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
      cardName: formData.cardName.trim(),
      bankName: formData.bankName.trim(),
      cardHolder: formData.cardHolder.trim(),

      // Only the last four digits are sent or stored.
      cardNumber: formData.cardNumber
        ? formData.cardNumber.replace(/\s/g, "").slice(-4)
        : "",

      creditLimit: Number(formData.creditLimit),

      availableLimit:
        formData.availableLimit === ""
          ? Number(formData.creditLimit)
          : Number(formData.availableLimit),

      notes: formData.notes.trim(),
    };

    try {
      await onSubmit?.(payload);
    } catch (error) {
      setSubmitError(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to save credit card. Please try again."
      );
    }
  };

  const handleReset = () => {
    setFormData(normalizeFormData(initialData));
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

      {/* Card Information */}
      <FormSection
        icon={CreditCard}
        title="Card Information"
        description="Enter the basic details of your credit card."
        iconStyle="bg-violet-50 text-violet-700"
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

          <Field
            label="Card Name"
            required
            error={errors.cardName}
          >
            <input
              id="cardName"
              name="cardName"
              value={formData.cardName}
              onChange={handleChange}
              placeholder="e.g. Personal Credit Card"
              maxLength={60}
              disabled={loading}
              className={getInputClass(errors.cardName)}
              aria-invalid={Boolean(errors.cardName)}
            />
          </Field>

          <Field
            label="Bank Name"
            required
            error={errors.bankName}
          >
            <div className="relative">
              <Building2
                size={17}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                id="bankName"
                name="bankName"
                value={formData.bankName}
                onChange={handleChange}
                placeholder="e.g. HDFC Bank"
                maxLength={60}
                disabled={loading}
                className={`${getInputClass(errors.bankName)} pl-10`}
                aria-invalid={Boolean(errors.bankName)}
              />
            </div>
          </Field>

          <Field label="Card Network">
            <select
              id="cardBrand"
              name="cardBrand"
              value={formData.cardBrand}
              onChange={handleChange}
              disabled={loading}
              className={inputClass}
            >
              <option value="Visa">Visa</option>
              <option value="Mastercard">Mastercard</option>
              <option value="RuPay">RuPay</option>
              <option value="American Express">American Express</option>
              <option value="Other">Other</option>
            </select>
          </Field>

          <Field label="Card Holder Name">
            <div className="relative">
              <UserRound
                size={17}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                id="cardHolder"
                name="cardHolder"
                value={formData.cardHolder}
                onChange={handleChange}
                placeholder="Name on card"
                maxLength={60}
                disabled={loading}
                className={`${inputClass} pl-10`}
              />
            </div>
          </Field>

          <div className="sm:col-span-2">
            <Field
              label="Card Number"
              hint="Optional — only the last four digits will be saved."
              error={errors.cardNumber}
            >
              <input
                id="cardNumber"
                name="cardNumber"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                value={formData.cardNumber}
                onChange={handleCardNumberChange}
                placeholder="Enter card digits"
                maxLength={19}
                disabled={loading}
                className={getInputClass(errors.cardNumber)}
                aria-invalid={Boolean(errors.cardNumber)}
              />
              <p className="mt-2 text-[11px] leading-5 text-slate-400">
                Never enter your CVV, PIN or OTP. Full card numbers are not
                included in the submitted payload.
              </p>
            </Field>
          </div>
        </div>
      </FormSection>

      {/* Credit Limit */}
      <FormSection
        icon={Wallet}
        title="Credit Limit"
        description="Configure your card limit and available credit."
        iconStyle="bg-emerald-50 text-emerald-700"
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

          <Field
            label="Total Credit Limit"
            required
            error={errors.creditLimit}
          >
            <div className="relative">
              <CircleDollarSign
                size={17}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                id="creditLimit"
                name="creditLimit"
                type="number"
                min="0"
                step="0.01"
                value={formData.creditLimit}
                onChange={handleChange}
                placeholder="e.g. 100000"
                disabled={loading}
                className={`${getInputClass(errors.creditLimit)} pl-10`}
                aria-invalid={Boolean(errors.creditLimit)}
              />
            </div>
          </Field>

          <Field
            label="Available Credit"
            error={errors.availableLimit}
            hint="Cannot exceed the total credit limit."
          >
            <div className="relative">
              <Wallet
                size={17}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                id="availableLimit"
                name="availableLimit"
                type="number"
                min="0"
                step="0.01"
                value={formData.availableLimit}
                onChange={handleChange}
                placeholder="Same as credit limit"
                disabled={loading}
                className={`${getInputClass(errors.availableLimit)} pl-10`}
                aria-invalid={Boolean(errors.availableLimit)}
              />
            </div>
          </Field>

          <div className="sm:col-span-2">
            <Field label="Currency">
              <select
                id="currency"
                name="currency"
                value={formData.currency}
                onChange={handleChange}
                disabled={loading}
                className={inputClass}
              >
                <option value="INR">INR — Indian Rupee (₹)</option>
                <option value="USD">USD — US Dollar ($)</option>
                <option value="EUR">EUR — Euro (€)</option>
                <option value="GBP">GBP — British Pound (£)</option>
              </select>
            </Field>
          </div>
        </div>
      </FormSection>

      {/* Billing Information */}
      <FormSection
        icon={CalendarDays}
        title="Billing Information"
        description="Keep track of your statement and payment dates."
        iconStyle="bg-blue-50 text-blue-700"
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

          <Field label="Billing Day">
            <select
              id="billingDate"
              name="billingDate"
              value={formData.billingDate}
              onChange={handleChange}
              disabled={loading}
              className={inputClass}
            >
              <option value="">Select billing day</option>
              {Array.from({ length: 31 }, (_, index) => {
                const day = String(index + 1);
                return (
                  <option key={day} value={day}>
                    Day {day}
                  </option>
                );
              })}
            </select>
          </Field>

          <Field label="Payment Due Day">
            <select
              id="dueDate"
              name="dueDate"
              value={formData.dueDate}
              onChange={handleChange}
              disabled={loading}
              className={inputClass}
            >
              <option value="">Select due day</option>
              {Array.from({ length: 31 }, (_, index) => {
                const day = String(index + 1);
                return (
                  <option key={day} value={day}>
                    Day {day}
                  </option>
                );
              })}
            </select>
          </Field>

          <div className="sm:col-span-2">
            <Field label="Card Status">
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                disabled={loading}
                className={inputClass}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Blocked">Blocked</option>
              </select>
            </Field>
          </div>
        </div>
      </FormSection>

      {/* Additional Notes */}
      <FormSection
        icon={FileText}
        title="Additional Notes"
        description="Add optional information for your records."
        iconStyle="bg-slate-100 text-slate-700"
      >
        <Field label="Notes" error={errors.notes}>
          <textarea
            id="notes"
            name="notes"
            rows={4}
            maxLength={500}
            value={formData.notes}
            onChange={handleChange}
            placeholder="Add information about this credit card..."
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
            Your financial information matters
          </p>
          <p className="mt-1 text-xs leading-5 text-slate-600">
            Store only a card nickname and last four digits. Do not save
            your complete card number, CVV, PIN or OTP in Finora.
          </p>
        </div>
      </div>

      {/* Form Actions */}
      <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={handleReset}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RotateCcw size={16} />
          Reset
        </button>

        <button
          type="submit"
          disabled={loading}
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

/* Reusable UI Components */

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

function ErrorMessage({ message }) {
  return (
    <p className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-red-600">
      <AlertCircle size={14} className="mt-0.5 shrink-0" />
      {message}
    </p>
  );
}
