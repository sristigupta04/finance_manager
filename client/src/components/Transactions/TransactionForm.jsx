
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  X,
  ReceiptText,
  IndianRupee,
  FileText,
  Tag,
  Landmark,
  Loader2,
} from "lucide-react";

export const EXPENSE_CATEGORIES = [
  "Food",
  "Shopping",
  "Travel",
  "Bills",
  "Health",
  "Education",
  "Entertainment",
  "Groceries",
  "Other",
];

export const INCOME_CATEGORIES = [
  "Salary",
  "Freelance",
  "Business",
  "Investment",
  "Gift",
  "Other",
];

const today = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const createInitialValues = () => ({
  title: "",
  amount: "",
  type: "expense",
  category: "Food",
  date: today(),
  description: "",
  account: "",
});

const inputClass = `
  mt-1.5 h-11 w-full rounded-xl border border-slate-200
  bg-white px-3.5 text-sm font-medium text-slate-800
  outline-none transition-all
  placeholder:font-normal placeholder:text-slate-400
  hover:border-violet-200
  focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10
  disabled:cursor-not-allowed disabled:bg-slate-50
  disabled:opacity-60
`;

const getTransactionDate = (value) => {
  if (!value) return today();

  const dateString = String(value);

  // Treat date-only values and UTC-midnight calendar dates as the same day.
  if (/^\d{4}-\d{2}-\d{2}(?:T00:00:00(?:\.000)?Z?)?$/.test(dateString)) {
    const calendarDay = dateString.slice(0, 10);
    return isValidDate(calendarDay) ? calendarDay : today();
  }

  const parsedDate = new Date(value);

  if (Number.isNaN(parsedDate.getTime())) {
    return today();
  }

  const year = parsedDate.getFullYear();
  const month = String(parsedDate.getMonth() + 1).padStart(2, "0");
  const day = String(parsedDate.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getAccountId = (account) => {
  if (!account) return "";
  if (typeof account === "object") return String(account._id || account.id || "");
  return String(account);
};

const normalizeCategory = (category) => {
  if (typeof category === "string") {
    return category.trim();
  }

  if (category && typeof category === "object") {
    return String(category.name || "").trim();
  }

  return "";
};

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function FormLabel({ htmlFor, icon: Icon, children }) {
  return (
    <label
      htmlFor={htmlFor}
      className="flex items-center gap-2 text-xs font-bold text-slate-700"
    >
      {Icon && (
        <Icon size={15} className="text-violet-500" aria-hidden="true" />
      )}
      {children}
    </label>
  );
}

export default function TransactionForm({
  open = true,
  transaction = null,
  onSubmit,
  onClose,
  loading = false,
  categories,
  incomeCategories,
  expenseCategories,
  accounts = [],
}) {
  const [form, setForm] = useState(createInitialValues);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const dialogRef = useRef(null);
  const previousFocusRef = useRef(null);
  const titleInputRef = useRef(null);

  const isEditing = Boolean(transaction);
  const isIncome = form.type === "income";
  const isBusy = loading || submitting;

  const typedCategories = isIncome ? incomeCategories : expenseCategories;

  const availableCategories = useMemo(() => {
    const rawList = Array.isArray(typedCategories) ? typedCategories : categories;
    const suppliedCategories = Array.isArray(rawList)
      ? rawList.map(normalizeCategory).filter(Boolean)
      : [];

    const defaults = isIncome
      ? INCOME_CATEGORIES
      : EXPENSE_CATEGORIES;

    const combined = suppliedCategories.length
      ? suppliedCategories
      : defaults;

    return [...new Set(combined)];
  }, [categories, typedCategories, isIncome]);

  // Initialize form when opening or changing transaction.
  useEffect(() => {
    if (!open) return;

    if (transaction) {
      const type =
        String(transaction.type || "expense").toLowerCase() === "income"
          ? "income"
          : "expense";

      setForm({
        title: transaction.title || transaction.name || "",
        amount:
          transaction.amount != null
            ? String(transaction.amount)
            : "",
        type,
        category: normalizeCategory(transaction.category) || "Other",
        date: getTransactionDate(
          transaction.date || transaction.createdAt || transaction.created_at
        ),
        description: transaction.note || transaction.description || "",
        account: getAccountId(transaction.account),
      });
    } else {
      setForm(createInitialValues());
    }

    setErrors({});
    setSubmitError("");
    setSubmitting(false);
  }, [transaction, open]);

  // Keep the selected category valid for the selected transaction type.
  useEffect(() => {
    if (!open || !availableCategories.length) return;

    if (!availableCategories.includes(form.category)) {
      setForm((current) => ({
        ...current,
        category: availableCategories[0],
      }));
    }
  }, [availableCategories, form.category, open]);

  // Modal focus and Escape handling.
  useEffect(() => {
    if (!open) return;

    previousFocusRef.current = document.activeElement;

    const focusTimer = window.setTimeout(() => {
      titleInputRef.current?.focus();
    }, 0);

    const handleEscape = (event) => {
      if (event.key === "Escape" && !isBusy) {
        onClose?.();
      }
    };

    const handleTab = (event) => {
      if (event.key !== "Tab") return;

      const dialog = dialogRef.current;
      if (!dialog) return;

      const focusable = dialog.querySelectorAll(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
      );

      if (!focusable.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    window.addEventListener("keydown", handleEscape);
    window.addEventListener("keydown", handleTab);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;

      window.removeEventListener("keydown", handleEscape);
      window.removeEventListener("keydown", handleTab);

      previousFocusRef.current?.focus?.();
    };
  }, [open, isBusy, onClose]);

  const updateField = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setErrors((current) => ({
      ...current,
      [field]: "",
    }));

    setSubmitError("");
  };

  const changeType = (type) => {
    const defaults =
      type === "income"
        ? INCOME_CATEGORIES
        : EXPENSE_CATEGORIES;

    const rawList = type === "income" ? incomeCategories : expenseCategories;
    const rawSource = Array.isArray(rawList) ? rawList : categories;
    const suppliedCategories = Array.isArray(rawSource)
      ? rawSource.map(normalizeCategory).filter(Boolean)
      : [];

    const nextCategories = suppliedCategories.length
      ? suppliedCategories
      : defaults;

    setForm((current) => ({
      ...current,
      type,
      category: nextCategories.includes(current.category)
        ? current.category
        : defaults[0],
    }));

    setErrors((current) => ({
      ...current,
      category: "",
    }));

    setSubmitError("");
  };

  const validate = () => {
    const nextErrors = {};
    const title = form.title.trim();
    const amountText = form.amount.trim();
    const amount = Number(amountText);

    if (!title) {
      nextErrors.title = "Please enter a transaction name.";
    } else if (title.length > 100) {
      nextErrors.title = "Name must be 100 characters or fewer.";
    }

    if (!amountText) {
      nextErrors.amount = "Please enter an amount.";
    } else if (!Number.isFinite(amount) || amount <= 0) {
      nextErrors.amount = "Amount must be greater than zero.";
    } else if (Math.round(amount * 100) !== amount * 100) {
      nextErrors.amount = "Maximum two decimal places are allowed.";
    } else if (!Number.isSafeInteger(Math.round(amount * 100))) {
      nextErrors.amount = "Please enter a valid amount.";
    }

    if (!isValidDate(form.date)) {
      nextErrors.date = "Please select a valid date.";
    }

    if (!form.category) {
      nextErrors.category = "Please select a category.";
    }

    if (form.description.trim().length > 500) {
      nextErrors.description = "Notes must be 500 characters or fewer.";
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isBusy || !validate()) return;

    if (typeof onSubmit !== "function") {
      setSubmitError("Save action is not connected yet.");
      return;
    }

    const transactionId = transaction?._id ?? transaction?.id;

    const payload = {
      ...(transactionId != null ? { id: transactionId } : {}),
      title: form.title.trim(),
      amount: Number(form.amount),
      type: form.type,
      category: form.category,
      date: form.date,
      // The API stores this field as `note`; keep `description` for older clients.
      note: form.description.trim(),
      description: form.description.trim(),
      // Optional link to one of the user's bank or cash accounts.
      account: form.account || null,
    };

    try {
      setSubmitting(true);
      setSubmitError("");

      await onSubmit(payload);
    } catch (error) {
      setSubmitError(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to save the transaction. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isBusy) {
      onClose?.();
    }
  };

  if (!open) return null;

  return (
    <div
      className="
        fixed inset-0 z-[90] flex items-end justify-center
        bg-slate-950/55 p-0 backdrop-blur-sm
        sm:items-center sm:p-4
      "
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="transaction-form-title"
        aria-describedby="transaction-form-description"
        className="
          flex max-h-[94dvh] w-full max-w-xl flex-col
          overflow-hidden rounded-t-3xl border border-slate-200
          bg-white shadow-2xl shadow-slate-950/20
          sm:max-h-[90dvh] sm:rounded-3xl
        "
      >
        {/* Header */}
        <div className="
          sticky top-0 z-10 flex shrink-0 items-start
          justify-between gap-4 border-b border-slate-100
          bg-white px-5 py-4 sm:px-6
        ">
          <div className="flex min-w-0 items-start gap-3">
            <div className="
              flex h-11 w-11 shrink-0 items-center justify-center
              rounded-xl bg-violet-50 text-violet-600
            ">
              <ReceiptText size={21} />
            </div>

            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-600">
                Finora Workspace
              </p>

              <h2
                id="transaction-form-title"
                className="mt-1 text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl"
              >
                {isEditing ? "Edit transaction" : "Add transaction"}
              </h2>

              <p
                id="transaction-form-description"
                className="mt-1 text-xs text-slate-500 sm:text-sm"
              >
                Record your money movement accurately.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={isBusy}
            aria-label="Close form"
            className="
              flex h-9 w-9 shrink-0 items-center justify-center
              rounded-xl text-slate-400 transition
              hover:bg-slate-100 hover:text-slate-700
              focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-violet-400
              disabled:cursor-not-allowed disabled:opacity-40
            "
          >
            <X size={19} />
          </button>
        </div>

        {/* Scrollable form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="min-h-0 flex-1 overflow-y-auto"
        >
          <div className="space-y-5 p-5 sm:p-6">
            {/* Transaction type */}
            <div>
              <p className="mb-2.5 text-xs font-bold text-slate-700">
                Transaction type
              </p>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => changeType("expense")}
                  disabled={isBusy}
                  aria-pressed={!isIncome}
                  className={`
                    flex min-h-12 items-center justify-center gap-2
                    rounded-xl border px-3 py-3 text-sm font-bold
                    transition-all
                    disabled:cursor-not-allowed disabled:opacity-60
                    ${
                      !isIncome
                        ? "border-rose-200 bg-rose-50 text-rose-700 ring-2 ring-rose-100"
                        : "border-slate-200 bg-white text-slate-500 hover:border-rose-200 hover:bg-rose-50/50"
                    }
                  `}
                >
                  <ArrowUpRight size={18} />
                  Expense
                </button>

                <button
                  type="button"
                  onClick={() => changeType("income")}
                  disabled={isBusy}
                  aria-pressed={isIncome}
                  className={`
                    flex min-h-12 items-center justify-center gap-2
                    rounded-xl border px-3 py-3 text-sm font-bold
                    transition-all
                    disabled:cursor-not-allowed disabled:opacity-60
                    ${
                      isIncome
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 ring-2 ring-emerald-100"
                        : "border-slate-200 bg-white text-slate-500 hover:border-emerald-200 hover:bg-emerald-50/50"
                    }
                  `}
                >
                  <ArrowDownLeft size={18} />
                  Income
                </button>
              </div>
            </div>

            {/* Transaction title */}
            <div>
              <FormLabel htmlFor="transaction-title" icon={ReceiptText}>
                Transaction name
              </FormLabel>

              <input
                ref={titleInputRef}
                id="transaction-title"
                value={form.title}
                onChange={(event) => updateField("title", event.target.value)}
                placeholder="e.g. Monthly groceries"
                maxLength={100}
                required
                disabled={isBusy}
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? "transaction-title-error" : undefined}
                className={`${inputClass} ${
                  errors.title ? "border-rose-400 focus:ring-rose-100" : ""
                }`}
              />

              {errors.title && (
                <p id="transaction-title-error" className="mt-1.5 text-xs font-medium text-rose-600">
                  {errors.title}
                </p>
              )}
            </div>

            {/* Amount and category */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <FormLabel htmlFor="transaction-amount" icon={IndianRupee}>
                  Amount
                </FormLabel>

                <input
                  id="transaction-amount"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="0.01"
                  value={form.amount}
                  onChange={(event) => updateField("amount", event.target.value)}
                  placeholder="0.00"
                  required
                  disabled={isBusy}
                  aria-invalid={Boolean(errors.amount)}
                  aria-describedby={errors.amount ? "transaction-amount-error" : undefined}
                  className={`${inputClass} ${
                    errors.amount ? "border-rose-400 focus:ring-rose-100" : ""
                  }`}
                />

                {errors.amount && (
                  <p id="transaction-amount-error" className="mt-1.5 text-xs font-medium text-rose-600">
                    {errors.amount}
                  </p>
                )}
              </div>

              <div>
                <FormLabel htmlFor="transaction-category" icon={Tag}>
                  Category
                </FormLabel>

                <select
                  id="transaction-category"
                  value={form.category}
                  onChange={(event) => updateField("category", event.target.value)}
                  required
                  disabled={isBusy}
                  aria-invalid={Boolean(errors.category)}
                  className={`${inputClass} ${
                    errors.category ? "border-rose-400 focus:ring-rose-100" : ""
                  }`}
                >
                  {availableCategories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>

                {errors.category && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600">
                    {errors.category}
                  </p>
                )}
              </div>
            </div>

            {/* Date */}
            <div>
              <FormLabel htmlFor="transaction-date" icon={CalendarDays}>
                Transaction date
              </FormLabel>

              <input
                id="transaction-date"
                type="date"
                value={form.date}
                onChange={(event) => updateField("date", event.target.value)}
                required
                disabled={isBusy}
                aria-invalid={Boolean(errors.date)}
                className={`${inputClass} ${
                  errors.date ? "border-rose-400 focus:ring-rose-100" : ""
                }`}
              />

              {errors.date && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {errors.date}
                </p>
              )}
            </div>

            {/* Account link (optional) */}
            <div>
              <FormLabel htmlFor="transaction-account" icon={Landmark}>
                Account
                <span className="font-normal text-slate-400">(Optional)</span>
              </FormLabel>

              <select
                id="transaction-account"
                value={form.account}
                onChange={(event) => updateField("account", event.target.value)}
                disabled={isBusy}
                className={inputClass}
              >
                <option value="">No account linked</option>
                {accounts.map((account) => {
                  const id = getAccountId(account);
                  if (!id) return null;
                  const label = [account.accountName, account.bankName]
                    .filter(Boolean)
                    .join(" · ");
                  const suffix = account.lastFour ? ` ••${account.lastFour}` : "";
                  return (
                    <option key={id} value={id}>
                      {label || "Account"}
                      {suffix}
                    </option>
                  );
                })}
              </select>

              <p className="mt-1.5 text-xs text-slate-400">
                Link this record to a bank or cash account. Account balances are managed in Banking.
              </p>
            </div>

            {/* Notes */}
            <div>
              <FormLabel htmlFor="transaction-description" icon={FileText}>
                Notes
                <span className="font-normal text-slate-400">
                  (Optional)
                </span>
              </FormLabel>

              <textarea
                id="transaction-description"
                value={form.description}
                onChange={(event) =>
                  updateField("description", event.target.value)
                }
                placeholder="Add any additional details..."
                rows={3}
                maxLength={500}
                disabled={isBusy}
                aria-invalid={Boolean(errors.description)}
                className={`
                  mt-1.5 w-full resize-y rounded-xl border
                  bg-white px-3.5 py-3 text-sm text-slate-800
                  outline-none transition-all
                  placeholder:text-slate-400
                  focus:border-violet-500 focus:ring-4
                  focus:ring-violet-500/10
                  disabled:bg-slate-50 disabled:opacity-60
                  ${
                    errors.description
                      ? "border-rose-400"
                      : "border-slate-200"
                  }
                `}
              />

              <div className="mt-1.5 flex items-center justify-between gap-3">
                {errors.description ? (
                  <p className="text-xs font-medium text-rose-600">
                    {errors.description}
                  </p>
                ) : (
                  <p className="text-xs text-slate-400">
                    Keep a note for future reference.
                  </p>
                )}

                <span className="shrink-0 text-xs tabular-nums text-slate-400">
                  {form.description.length}/500
                </span>
              </div>
            </div>

            {/* Submission error */}
            {submitError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
              >
                {submitError}
              </div>
            )}
          </div>

          {/* Footer actions */}
          <div className="
            sticky bottom-0 flex shrink-0 flex-col-reverse
            gap-3 border-t border-slate-100 bg-white
            px-5 py-4 sm:flex-row sm:justify-end sm:px-6
          ">
            <button
              type="button"
              onClick={handleClose}
              disabled={isBusy}
              className="
                min-h-11 rounded-xl border border-slate-200
                px-5 py-2.5 text-sm font-bold text-slate-600
                transition hover:bg-slate-50
                disabled:cursor-not-allowed disabled:opacity-50
              "
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isBusy}
              className={`
                inline-flex min-h-11 items-center justify-center
                gap-2 rounded-xl px-6 py-2.5 text-sm font-bold
                text-white shadow-md transition
                disabled:cursor-not-allowed disabled:opacity-60
                ${
                  isIncome
                    ? "bg-emerald-600 shadow-emerald-600/15 hover:bg-emerald-700"
                    : "bg-violet-600 shadow-violet-600/15 hover:bg-violet-700"
                }
              `}
            >
              {isBusy ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  {isEditing ? "Save changes" : "Save transaction"}
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
