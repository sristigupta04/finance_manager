
import { useEffect, useState } from "react";
import {
  Wallet,
  Building2,
  CreditCard,
  IndianRupee,
  FileText,
  Save,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";

const initialFormData = {
  accountName: "",
  bankName: "",
  accountType: "Savings",
  accountNumber: "",
  openingBalance: "0",
  currency: "INR",
  status: "Active",
  notes: "",
};

const normalizeFormData = (data = {}) => ({
  ...initialFormData,
  ...data,
  accountName: data.accountName ?? "",
  bankName: data.bankName ?? "",
  accountNumber: data.accountNumber ?? "",
  openingBalance:
    data.openingBalance !== undefined && data.openingBalance !== null
      ? String(data.openingBalance)
      : "0",
  notes: data.notes ?? "",
});

const inputClass = `
  mt-2 w-full rounded-xl border bg-white
  px-4 py-3 text-sm text-slate-800
  outline-none transition-all duration-200
  placeholder:text-slate-400
  focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10
  disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-70
`;

const labelClass = "text-sm font-semibold text-slate-700";

function ErrorMessage({ message, id }) {
  if (!message) return null;

  return (
    <p
      id={id}
      className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-rose-600"
    >
      <AlertCircle size={14} className="mt-0.5 shrink-0" />
      {message}
    </p>
  );
}

function FormSection({ icon: Icon, title, description, children }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_20px_rgba(15,23,42,0.035)]">
      <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
          <Icon size={19} strokeWidth={2} />
        </div>

        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-900 sm:text-base">
            {title}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {description}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2 sm:p-6">
        {children}
      </div>
    </section>
  );
}

function Field({ label, required, error, children }) {
  return (
    <div className="min-w-0">
      <label className={labelClass}>
        {label}
        {required && <span className="ml-1 text-rose-500">*</span>}
      </label>

      {children}

      <ErrorMessage message={error} />
    </div>
  );
}

export default function AccountForm({
  initialData = {},
  onSubmit,
  submitLabel = "Save Account",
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

  const validateForm = () => {
    const newErrors = {};

    const accountName = formData.accountName.trim();
    const bankName = formData.bankName.trim();
    const accountNumber = formData.accountNumber.replace(/\s/g, "");
    const balanceText = formData.openingBalance.trim();
    const balance = Number(balanceText);

    if (!accountName) {
      newErrors.accountName = "Account name is required.";
    } else if (accountName.length > 60) {
      newErrors.accountName = "Account name must be under 60 characters.";
    }

    if (!bankName) {
      newErrors.bankName = "Bank name is required.";
    } else if (bankName.length > 60) {
      newErrors.bankName = "Bank name must be under 60 characters.";
    }

    if (accountNumber && !/^\d{4,20}$/.test(accountNumber)) {
      newErrors.accountNumber =
        "Enter 4–20 digits, without letters or symbols.";
    }

    if (
      balanceText === "" ||
      !Number.isFinite(balance) ||
      balance < 0 ||
      !/^\d+(\.\d{1,2})?$/.test(balanceText)
    ) {
      newErrors.openingBalance =
        "Enter a valid non-negative balance (up to 2 decimal places).";
    }

    if (formData.notes.length > 500) {
      newErrors.notes = "Notes cannot exceed 500 characters.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading) return;

    setSubmitError("");

    if (!validateForm()) return;

    const payload = {
      ...formData,
      accountName: formData.accountName.trim(),
      bankName: formData.bankName.trim(),
      accountNumber: formData.accountNumber.replace(/\s/g, ""),
      openingBalance: Number(formData.openingBalance),
      notes: formData.notes.trim(),
    };

    try {
      await onSubmit?.(payload);
    } catch (error) {
      setSubmitError(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to save account. Please try again."
      );
    }
  };

  const handleReset = () => {
    if (loading) return;

    setFormData(normalizeFormData(initialData));
    setErrors({});
    setSubmitError("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 sm:space-y-6"
      noValidate
    >
      {/* Form introduction */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Account Details
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Add your financial account information to Finora.
          </p>
        </div>

        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
          <ShieldCheck size={14} />
          Secure account details
        </div>
      </div>

      {/* Submit error */}
      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Unable to save account</p>
            <p className="mt-1">{submitError}</p>
          </div>
        </div>
      )}

      {/* Account Information */}
      <FormSection
        icon={Wallet}
        title="Account Information"
        description="Enter your bank and account identification details."
      >
        <Field
          label="Account Name"
          required
          error={errors.accountName}
        >
          <input
            id="accountName"
            name="accountName"
            value={formData.accountName}
            onChange={handleChange}
            placeholder="e.g. Personal Savings"
            maxLength={60}
            disabled={loading}
            className={`${inputClass} ${
              errors.accountName ? "border-rose-400" : "border-slate-200"
            }`}
            aria-invalid={Boolean(errors.accountName)}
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
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              id="bankName"
              name="bankName"
              value={formData.bankName}
              onChange={handleChange}
              placeholder="e.g. State Bank of India"
              maxLength={60}
              disabled={loading}
              className={`${inputClass} pl-10 ${
                errors.bankName ? "border-rose-400" : "border-slate-200"
              }`}
              aria-invalid={Boolean(errors.bankName)}
            />
          </div>
        </Field>

        <Field label="Account Type">
          <select
            id="accountType"
            name="accountType"
            value={formData.accountType}
            onChange={handleChange}
            disabled={loading}
            className={`${inputClass} border-slate-200`}
          >
            <option value="Savings">Savings Account</option>
            <option value="Current">Current Account</option>
            <option value="Salary">Salary Account</option>
            <option value="Business">Business Account</option>
            <option value="Cash">Cash Account</option>
            <option value="Other">Other</option>
          </select>
        </Field>

        <Field
          label="Account Number"
          error={errors.accountNumber}
        >
          <div className="relative">
            <CreditCard
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              id="accountNumber"
              name="accountNumber"
              value={formData.accountNumber}
              onChange={handleChange}
              placeholder="Enter account number"
              inputMode="numeric"
              autoComplete="off"
              maxLength={24}
              disabled={loading}
              className={`${inputClass} pl-10 ${
                errors.accountNumber ? "border-rose-400" : "border-slate-200"
              }`}
              aria-invalid={Boolean(errors.accountNumber)}
            />
          </div>

          <p className="mt-1.5 text-xs text-slate-400">
            Optional. Only enter details needed to identify the account.
          </p>
        </Field>
      </FormSection>

      {/* Balance and Preferences */}
      <FormSection
        icon={IndianRupee}
        title="Balance & Preferences"
        description="Configure the initial balance, currency and account status."
      >
        <Field
          label="Opening Balance"
          required
          error={errors.openingBalance}
        >
          <div className="relative">
            <IndianRupee
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              id="openingBalance"
              name="openingBalance"
              type="number"
              min="0"
              step="0.01"
              value={formData.openingBalance}
              onChange={handleChange}
              placeholder="0.00"
              disabled={loading}
              className={`${inputClass} pl-10 ${
                errors.openingBalance
                  ? "border-rose-400"
                  : "border-slate-200"
              }`}
              aria-invalid={Boolean(errors.openingBalance)}
            />
          </div>
        </Field>

        <Field label="Currency">
          <select
            id="currency"
            name="currency"
            value={formData.currency}
            onChange={handleChange}
            disabled={loading}
            className={`${inputClass} border-slate-200`}
          >
            <option value="INR">INR — Indian Rupee (₹)</option>
            <option value="USD">USD — US Dollar ($)</option>
            <option value="EUR">EUR — Euro (€)</option>
            <option value="GBP">GBP — British Pound (£)</option>
          </select>
        </Field>

        <div className="sm:col-span-2">
          <Field label="Account Status">
            <select
              id="status"
              name="status"
              value={formData.status}
              onChange={handleChange}
              disabled={loading}
              className={`${inputClass} border-slate-200`}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Pending">Pending</option>
            </select>
          </Field>
        </div>
      </FormSection>

      {/* Notes */}
      <FormSection
        icon={FileText}
        title="Additional Notes"
        description="Keep optional information about this account."
      >
        <div className="sm:col-span-2">
          <Field label="Notes" error={errors.notes}>
            <textarea
              id="notes"
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              rows={4}
              maxLength={500}
              placeholder="Add a note about this account..."
              disabled={loading}
              className={`${inputClass} min-h-28 resize-y border-slate-200`}
              aria-invalid={Boolean(errors.notes)}
            />
          </Field>

          <div className="mt-2 flex justify-end">
            <span
              className={`text-xs font-medium ${
                formData.notes.length >= 480
                  ? "text-amber-600"
                  : "text-slate-400"
              }`}
            >
              {formData.notes.length}/500 characters
            </span>
          </div>
        </div>
      </FormSection>

      {/* Actions */}
      <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={handleReset}
          disabled={loading}
          className="
            inline-flex min-h-11 items-center justify-center gap-2
            rounded-xl border border-slate-200 bg-white
            px-5 py-3 text-sm font-semibold text-slate-700
            transition hover:border-slate-300 hover:bg-slate-50
            disabled:cursor-not-allowed disabled:opacity-60
          "
        >
          <RotateCcw size={16} />
          Reset
        </button>

        <button
          type="submit"
          disabled={loading}
          className="
            inline-flex min-h-11 items-center justify-center gap-2
            rounded-xl bg-emerald-700
            px-6 py-3 text-sm font-semibold text-white
            shadow-md shadow-emerald-900/10
            transition-all duration-200
            hover:-translate-y-0.5 hover:bg-emerald-800 hover:shadow-lg
            disabled:cursor-not-allowed disabled:opacity-60
          "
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

      <p className="flex items-center justify-center gap-1.5 text-center text-xs text-slate-400">
        <CheckCircle2 size={13} className="text-emerald-500" />
        Your account information is managed securely within Finora.
      </p>
    </form>
  );
}
