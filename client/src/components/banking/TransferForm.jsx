
import { useMemo, useState } from "react";
import {
  ArrowDownUp,
  ArrowRight,
  Wallet,
  CalendarDays,
  IndianRupee,
  Building2,
  FileText,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  ArrowLeftRight,
  ShieldCheck,
  ArrowDownLeft,
  ArrowUpRight,
} from "lucide-react";

const getToday = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const defaultValues = {
  fromAccountId: "",
  toAccountId: "",
  amount: "",
  transferDate: getToday(),
  transferMethod: "Bank Transfer",
  referenceNumber: "",
  notes: "",
};

const inputClass =
  "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-70";

const labelClass = "text-sm font-semibold text-slate-700";

const getAccountId = (account) =>
  account?.id ?? account?._id ?? "";

const getAccountName = (account) =>
  account?.accountName || account?.bankName || "Bank Account";

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const formatCurrency = (value, currency = "INR") => {
  const amount = toNumber(value);

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `₹${amount.toLocaleString("en-IN")}`;
  }
};

const getInitialFormData = (initialData = {}) => ({
  ...defaultValues,
  ...initialData,
  fromAccountId:
    initialData.fromAccountId != null
      ? String(initialData.fromAccountId)
      : "",
  toAccountId:
    initialData.toAccountId != null
      ? String(initialData.toAccountId)
      : "",
  amount:
    initialData.amount != null
      ? String(initialData.amount)
      : "",
  transferDate: initialData.transferDate || getToday(),
  referenceNumber: initialData.referenceNumber || "",
  notes: initialData.notes || "",
});

export default function TransferForm({
  accounts = [],
  initialData = {},
  onSubmit,
  submitLabel = "Transfer Money",
  loading = false,
}) {
  const [formData, setFormData] = useState(() =>
    getInitialFormData(initialData)
  );

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");

  const today = getToday();

  const safeAccounts = useMemo(
    () =>
      Array.isArray(accounts)
        ? accounts.filter(
            (account) =>
              account && typeof account === "object"
          )
        : [],
    [accounts]
  );

  const fromAccount = safeAccounts.find(
    (account) =>
      String(getAccountId(account)) ===
      String(formData.fromAccountId)
  );

  const toAccount = safeAccounts.find(
    (account) =>
      String(getAccountId(account)) ===
      String(formData.toAccountId)
  );

  const amount = toNumber(formData.amount);

  const fromBalance = Math.max(
    0,
    toNumber(
      fromAccount?.currentBalance ??
        fromAccount?.openingBalance ??
        0
    )
  );

  const toBalance = toNumber(
    toAccount?.currentBalance ??
      toAccount?.openingBalance ??
      0
  );

  const fromCurrency = fromAccount?.currency || "INR";
  const toCurrency = toAccount?.currency || "INR";

  const sameCurrency = fromCurrency === toCurrency;

  const updateField = (name, value) => {
    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
      currency: "",
    }));

    setSubmitError("");
  };

  const validate = () => {
    const nextErrors = {};

    if (!formData.fromAccountId) {
      nextErrors.fromAccountId =
        "Please select the source account.";
    } else if (!fromAccount) {
      nextErrors.fromAccountId =
        "Selected source account was not found.";
    }

    if (!formData.toAccountId) {
      nextErrors.toAccountId =
        "Please select the destination account.";
    } else if (!toAccount) {
      nextErrors.toAccountId =
        "Selected destination account was not found.";
    }

    if (
      formData.fromAccountId &&
      formData.toAccountId &&
      String(formData.fromAccountId) ===
        String(formData.toAccountId)
    ) {
      nextErrors.toAccountId =
        "Source and destination accounts must be different.";
    }

    if (
      formData.amount === "" ||
      !Number.isFinite(Number(formData.amount)) ||
      amount <= 0
    ) {
      nextErrors.amount =
        "Enter a transfer amount greater than zero.";
    } else if (!/^\d+(\.\d{1,2})?$/.test(formData.amount)) {
      nextErrors.amount =
        "Enter an amount with maximum two decimal places.";
    } else if (fromAccount && amount > fromBalance) {
      nextErrors.amount =
        "Insufficient balance in the source account.";
    }

    if (!formData.transferDate) {
      nextErrors.transferDate =
        "Transfer date is required.";
    } else if (formData.transferDate > today) {
      nextErrors.transferDate =
        "Transfer date cannot be in the future.";
    }

    if (fromAccount && toAccount && !sameCurrency) {
      nextErrors.currency =
        "Both accounts must use the same currency for this transfer.";
    }

    if (formData.referenceNumber.length > 100) {
      nextErrors.referenceNumber =
        "Reference number cannot exceed 100 characters.";
    }

    if (formData.notes.length > 500) {
      nextErrors.notes =
        "Notes cannot exceed 500 characters.";
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading || !validate()) return;

    if (!onSubmit) {
      setSubmitError("Transfer submit handler is not configured.");
      return;
    }

    const payload = {
      ...formData,
      amount,
      fromAccountId: formData.fromAccountId,
      toAccountId: formData.toAccountId,
      fromAccountName: getAccountName(fromAccount),
      toAccountName: getAccountName(toAccount),
      currency: fromCurrency,
      referenceNumber: formData.referenceNumber.trim(),
      notes: formData.notes.trim(),
      status: "Completed",
    };

    setSubmitError("");

    try {
      await onSubmit(payload);
    } catch (error) {
      setSubmitError(
        error?.message ||
          "Unable to save the transfer. Please try again."
      );
    }
  };

  const resetForm = () => {
    setFormData(getInitialFormData(initialData));
    setErrors({});
    setSubmitError("");
  };

  const swapAccounts = () => {
    setFormData((previous) => ({
      ...previous,
      fromAccountId: previous.toAccountId,
      toAccountId: previous.fromAccountId,
    }));

    setErrors({});
    setSubmitError("");
  };

  const canPreview =
    fromAccount && toAccount && amount > 0 && sameCurrency;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {/* Account selection */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.04)]">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
            <ArrowLeftRight size={20} />
          </div>

          <div>
            <h2 className="font-bold text-slate-900">
              Transfer Accounts
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Choose where the money comes from and where it goes.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 p-5 sm:p-6 md:grid-cols-[1fr_auto_1fr] md:items-start">
          {/* Source account */}
          <div>
            <label htmlFor="fromAccountId" className={labelClass}>
              From Account <span className="text-rose-500">*</span>
            </label>

            <div className="relative">
              <Building2
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <select
                id="fromAccountId"
                value={formData.fromAccountId}
                onChange={(event) =>
                  updateField("fromAccountId", event.target.value)
                }
                className={`${inputClass} pl-10`}
                aria-invalid={Boolean(errors.fromAccountId)}
                aria-describedby={
                  errors.fromAccountId
                    ? "fromAccountError"
                    : undefined
                }
                disabled={loading}
              >
                <option value="">Select source account</option>

                {safeAccounts.map((account, index) => {
                  const id = getAccountId(account);

                  return (
                    <option
                      key={id || `source-${index}`}
                      value={String(id)}
                      disabled={
                        String(id) ===
                        String(formData.toAccountId)
                      }
                    >
                      {getAccountName(account)}
                      {account.accountNumber
                        ? ` (••${String(account.accountNumber).slice(-4)})`
                        : ""}
                    </option>
                  );
                })}
              </select>
            </div>

            {errors.fromAccountId && (
              <div id="fromAccountError">
                <ErrorMessage message={errors.fromAccountId} />
              </div>
            )}

            {fromAccount && (
              <div className="mt-3 rounded-xl border border-violet-100 bg-violet-50/60 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-slate-500">
                    Available balance
                  </p>
                  <Wallet size={15} className="text-violet-600" />
                </div>

                <p className="mt-2 text-xl font-bold tracking-tight text-slate-900">
                  {formatCurrency(fromBalance, fromCurrency)}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {getAccountName(fromAccount)}
                </p>
              </div>
            )}
          </div>

          {/* Swap button */}
          <div className="flex items-center justify-center md:pt-9">
            <button
              type="button"
              onClick={swapAccounts}
              disabled={
                loading ||
                (!formData.fromAccountId && !formData.toAccountId)
              }
              aria-label="Swap transfer accounts"
              title="Swap accounts"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-violet-700 shadow-sm transition hover:border-violet-200 hover:bg-violet-50 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowDownUp size={19} />
            </button>
          </div>

          {/* Destination account */}
          <div>
            <label htmlFor="toAccountId" className={labelClass}>
              To Account <span className="text-rose-500">*</span>
            </label>

            <div className="relative">
              <Wallet
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <select
                id="toAccountId"
                value={formData.toAccountId}
                onChange={(event) =>
                  updateField("toAccountId", event.target.value)
                }
                className={`${inputClass} pl-10`}
                aria-invalid={Boolean(errors.toAccountId)}
                aria-describedby={
                  errors.toAccountId
                    ? "toAccountError"
                    : undefined
                }
                disabled={loading}
              >
                <option value="">Select destination account</option>

                {safeAccounts.map((account, index) => {
                  const id = getAccountId(account);

                  return (
                    <option
                      key={id || `destination-${index}`}
                      value={String(id)}
                      disabled={
                        String(id) ===
                        String(formData.fromAccountId)
                      }
                    >
                      {getAccountName(account)}
                      {account.accountNumber
                        ? ` (••${String(account.accountNumber).slice(-4)})`
                        : ""}
                    </option>
                  );
                })}
              </select>
            </div>

            {errors.toAccountId && (
              <div id="toAccountError">
                <ErrorMessage message={errors.toAccountId} />
              </div>
            )}

            {toAccount && (
              <div className="mt-3 rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-slate-500">
                    Destination account
                  </p>
                  <CheckCircle2 size={15} className="text-emerald-600" />
                </div>

                <p className="mt-2 truncate text-base font-bold text-slate-900">
                  {getAccountName(toAccount)}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {formatCurrency(toBalance, toCurrency)} current balance
                </p>
              </div>
            )}
          </div>
        </div>

        {errors.currency && (
          <div className="mx-5 mb-5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 sm:mx-6">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            {errors.currency}
          </div>
        )}
      </section>

      {/* Transfer details */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.04)]">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <IndianRupee size={20} />
          </div>

          <div>
            <h2 className="font-bold text-slate-900">
              Transfer Details
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Enter the amount and transfer information.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2 sm:p-6">
          <div>
            <label htmlFor="transferAmount" className={labelClass}>
              Transfer Amount <span className="text-rose-500">*</span>
            </label>

            <div className="relative">
              <IndianRupee
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="transferAmount"
                type="number"
                min="0.01"
                step="0.01"
                value={formData.amount}
                onChange={(event) =>
                  updateField("amount", event.target.value)
                }
                placeholder="Enter amount"
                className={`${inputClass} pl-10`}
                aria-invalid={Boolean(errors.amount)}
                aria-describedby={
                  errors.amount ? "transferAmountError" : undefined
                }
                disabled={loading}
              />
            </div>

            {errors.amount && (
              <div id="transferAmountError">
                <ErrorMessage message={errors.amount} />
              </div>
            )}
          </div>

          <div>
            <label htmlFor="transferDate" className={labelClass}>
              Transfer Date <span className="text-rose-500">*</span>
            </label>

            <div className="relative">
              <CalendarDays
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="transferDate"
                type="date"
                max={today}
                value={formData.transferDate}
                onChange={(event) =>
                  updateField("transferDate", event.target.value)
                }
                className={`${inputClass} pl-10`}
                aria-invalid={Boolean(errors.transferDate)}
                disabled={loading}
              />
            </div>

            {errors.transferDate && (
              <ErrorMessage message={errors.transferDate} />
            )}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="transferMethod" className={labelClass}>
              Transfer Method
            </label>

            <select
              id="transferMethod"
              value={formData.transferMethod}
              onChange={(event) =>
                updateField("transferMethod", event.target.value)
              }
              className={inputClass}
              disabled={loading}
            >
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="UPI">UPI</option>
              <option value="NEFT">NEFT</option>
              <option value="RTGS">RTGS</option>
              <option value="IMPS">IMPS</option>
              <option value="Internal Transfer">Internal Transfer</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="referenceNumber" className={labelClass}>
              Reference Number
              <span className="ml-1 font-normal text-slate-400">
                (Optional)
              </span>
            </label>

            <input
              id="referenceNumber"
              type="text"
              maxLength={100}
              value={formData.referenceNumber}
              onChange={(event) =>
                updateField("referenceNumber", event.target.value)
              }
              placeholder="Enter transfer reference"
              className={inputClass}
              disabled={loading}
            />

            {errors.referenceNumber && (
              <ErrorMessage message={errors.referenceNumber} />
            )}
          </div>
        </div>
      </section>

      {/* Transfer summary */}
      {canPreview && (
        <section className="overflow-hidden rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50/80 to-white p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
              <ArrowLeftRight size={20} />
            </div>

            <div>
              <h3 className="font-bold text-slate-900">
                Transfer Summary
              </h3>
              <p className="text-xs text-slate-500">
                Review the movement of funds before submitting.
              </p>
            </div>
          </div>

          <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <div className="flex-1 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <ArrowUpRight size={15} className="text-rose-600" />
                From
              </div>

              <p className="mt-2 truncate text-sm font-bold text-slate-800">
                {getAccountName(fromAccount)}
              </p>

              <p className="mt-3 text-xl font-bold text-rose-600">
                −{formatCurrency(amount, fromCurrency)}
              </p>

              <div className="mt-3 border-t border-slate-100 pt-3">
                <p className="text-xs text-slate-400">
                  Estimated remaining balance
                </p>
                <p className="mt-1 text-sm font-bold text-slate-700">
                  {formatCurrency(
                    Math.max(0, fromBalance - amount),
                    fromCurrency
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-violet-100 bg-white text-violet-700 shadow-sm">
                <ArrowRight size={19} />
              </div>
            </div>

            <div className="flex-1 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <ArrowDownLeft size={15} className="text-emerald-600" />
                To
              </div>

              <p className="mt-2 truncate text-sm font-bold text-slate-800">
                {getAccountName(toAccount)}
              </p>

              <p className="mt-3 text-xl font-bold text-emerald-700">
                +{formatCurrency(amount, toCurrency)}
              </p>

              <div className="mt-3 border-t border-slate-100 pt-3">
                <p className="text-xs text-slate-400">
                  Estimated new balance
                </p>
                <p className="mt-1 text-sm font-bold text-slate-700">
                  {formatCurrency(
                    toBalance + amount,
                    toCurrency
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl bg-white/80 p-3 text-xs leading-5 text-slate-500">
            <ShieldCheck size={15} className="mt-0.5 shrink-0 text-violet-600" />
            This is a preview. Account balances change only after your
            submit handler successfully saves the transfer.
          </div>
        </section>
      )}

      {/* Notes */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_4px_24px_rgba(15,23,42,0.04)] sm:p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
            <FileText size={20} />
          </div>

          <div>
            <h2 className="font-bold text-slate-900">
              Additional Notes
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Add an optional note about this transfer.
            </p>
          </div>
        </div>

        <label htmlFor="transferNotes" className={labelClass}>
          Notes
        </label>

        <textarea
          id="transferNotes"
          rows={3}
          maxLength={500}
          value={formData.notes}
          onChange={(event) =>
            updateField("notes", event.target.value)
          }
          placeholder="e.g. Moving monthly savings to another account"
          className={`${inputClass} resize-y`}
          disabled={loading}
        />

        <p className="mt-1 text-right text-xs text-slate-400">
          {formData.notes.length}/500
        </p>

        {errors.notes && (
          <ErrorMessage message={errors.notes} />
        )}
      </section>

      {/* Security note */}
      <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <ShieldCheck
          size={20}
          className="mt-0.5 shrink-0 text-slate-600"
        />

        <p className="text-sm leading-6 text-slate-600">
          This form records a transfer in your expense tracker. It does not
          initiate a real bank transfer or move money between bank accounts.
        </p>
      </div>

      {/* Submit error */}
      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {submitError}
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={resetForm}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-60"
        >
          <RotateCcw size={16} />
          Reset
        </button>

        <button
          type="submit"
          disabled={loading || safeAccounts.length < 2}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-6 py-3 text-sm font-bold text-white shadow-sm shadow-violet-200 transition hover:bg-violet-800 focus:outline-none focus:ring-4 focus:ring-violet-500/20 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              Processing...
            </>
          ) : (
            <>
              <ArrowLeftRight size={17} />
              {submitLabel}
            </>
          )}
        </button>
      </div>
    </form>
  );
}

function ErrorMessage({ message }) {
  return (
    <p className="mt-1.5 flex items-start gap-1.5 text-xs text-rose-600">
      <AlertCircle size={14} className="mt-0.5 shrink-0" />
      {message}
    </p>
  );
}
