
import { useEffect, useMemo, useState } from "react";
import {
  Wallet,
  X,
  IndianRupee,
  CalendarDays,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from "lucide-react";

const DEFAULT_CATEGORIES = [
  "Food",
  "Groceries",
  "Shopping",
  "Travel",
  "Bills",
  "Health",
  "Education",
  "Entertainment",
  "Housing",
  "Other",
];

const INITIAL_VALUES = {
  category: "Food",
  limit: "",
  period: "monthly",
};

const inputClass =
  "mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-800 outline-none transition placeholder:font-normal placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-70";

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

export default function BudgetForm({
  open = true,
  budget = null,
  categories = DEFAULT_CATEGORIES,
  onSubmit,
  onClose,
  loading = false,
}) {
  const [form, setForm] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");

  const isEditing = Boolean(budget);

  const categoryOptions = useMemo(() => {
    const source = Array.isArray(categories)
      ? categories
      : DEFAULT_CATEGORIES;

    const normalized = source
      .map((item) =>
        typeof item === "string" ? item : item?.name
      )
      .filter(
        (item) => typeof item === "string" && item.trim()
      )
      .map((item) => item.trim());

    return [...new Set(normalized)];
  }, [categories]);

  useEffect(() => {
    if (!open) return;

    if (budget) {
      setForm({
        category: budget.category || budget.name || "Food",
        limit:
          budget.limit != null
            ? String(budget.limit)
            : budget.amount != null
              ? String(budget.amount)
              : "",
        period: budget.period || "monthly",
      });
    } else {
      setForm({
        ...INITIAL_VALUES,
        category: categoryOptions.includes("Food")
          ? "Food"
          : categoryOptions[0] || "Other",
      });
    }

    setErrors({});
    setSubmitError("");
  }, [budget, open, categoryOptions]);

  useEffect(() => {
    if (!open) return;

    const handleEscape = (event) => {
      if (event.key === "Escape" && !loading) {
        onClose?.();
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [open, loading, onClose]);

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

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading) return;

    const nextErrors = {};
    const limit = Number(form.limit);

    if (!form.category) {
      nextErrors.category = "Please select a category.";
    }

    if (form.limit.trim() === "") {
      nextErrors.limit = "Please enter a budget limit.";
    } else if (!Number.isFinite(limit) || limit <= 0) {
      nextErrors.limit = "Budget limit must be greater than zero.";
    } else if (Math.round(limit * 100) / 100 !== limit) {
      nextErrors.limit = "Maximum two decimal places are allowed.";
    }

    if (!["weekly", "monthly", "yearly"].includes(form.period)) {
      nextErrors.period = "Please select a valid budget period.";
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return;

    if (typeof onSubmit !== "function") {
      setSubmitError("Save action is not connected yet.");
      return;
    }

    const payload = {
      ...(budget?.id != null ? { id: budget.id } : {}),
      ...(budget?._id != null ? { _id: budget._id } : {}),
      category: form.category,
      limit,
      period: form.period,
    };

    try {
      setSubmitError("");
      await onSubmit(payload);
    } catch (error) {
      setSubmitError(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to save this budget. Please try again."
      );
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !loading
        ) {
          onClose?.();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="budget-form-title"
        className="max-h-[94dvh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border border-white/60 bg-white shadow-2xl sm:rounded-[28px]"
      >
        {/* Header */}
        <div className="relative overflow-hidden border-b border-slate-100 px-5 py-5 sm:px-7 sm:py-6">
          <div className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-violet-100/80 blur-3xl" />

          <div className="relative flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-violet-600 ring-1 ring-violet-100">
                <Wallet size={23} />
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h2
                    id="budget-form-title"
                    className="text-xl font-bold tracking-tight text-slate-900"
                  >
                    {isEditing ? "Edit budget" : "Create budget"}
                  </h2>
                  <Sparkles size={15} className="text-violet-500" />
                </div>

                <p className="mt-1 text-sm text-slate-500">
                  Manage your spending goals with Finora.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              aria-label="Close budget form"
              className="rounded-xl p-2.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
            >
              <X size={19} />
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-5 p-5 sm:space-y-6 sm:p-7"
        >
          {/* Category */}
          <div>
            <label
              htmlFor="budget-category"
              className="text-sm font-semibold text-slate-800"
            >
              Budget category
            </label>

            <select
              id="budget-category"
              value={form.category}
              onChange={(event) =>
                updateField("category", event.target.value)
              }
              disabled={loading || categoryOptions.length === 0}
              aria-invalid={Boolean(errors.category)}
              className={`${inputClass} ${
                errors.category ? "border-red-400 focus:border-red-500 focus:ring-red-500/10" : ""
              }`}
            >
              {categoryOptions.length === 0 ? (
                <option value="">No categories available</option>
              ) : (
                categoryOptions.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))
              )}
            </select>

            {errors.category && (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle size={13} />
                {errors.category}
              </p>
            )}
          </div>

          {/* Limit */}
          <div>
            <label
              htmlFor="budget-limit"
              className="text-sm font-semibold text-slate-800"
            >
              Spending limit
            </label>

            <div className="relative">
              <IndianRupee
                size={17}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="budget-limit"
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                value={form.limit}
                onChange={(event) =>
                  updateField("limit", event.target.value)
                }
                placeholder="Enter your budget amount"
                disabled={loading}
                aria-invalid={Boolean(errors.limit)}
                className={`${inputClass} pl-11 ${
                  errors.limit ? "border-red-400 focus:border-red-500 focus:ring-red-500/10" : ""
                }`}
              />
            </div>

            {errors.limit ? (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle size={13} />
                {errors.limit}
              </p>
            ) : (
              <p className="mt-2 text-xs text-slate-500">
                Set the maximum amount you plan to spend.
              </p>
            )}
          </div>

          {/* Period */}
          <div>
            <label
              htmlFor="budget-period"
              className="text-sm font-semibold text-slate-800"
            >
              Budget period
            </label>

            <div className="relative">
              <CalendarDays
                size={17}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <select
                id="budget-period"
                value={form.period}
                onChange={(event) =>
                  updateField("period", event.target.value)
                }
                disabled={loading}
                aria-invalid={Boolean(errors.period)}
                className={`${inputClass} appearance-none pl-11 ${
                  errors.period ? "border-red-400 focus:border-red-500 focus:ring-red-500/10" : ""
                }`}
              >
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>

            {errors.period ? (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle size={13} />
                {errors.period}
              </p>
            ) : (
              <p className="mt-2 text-xs text-slate-500">
                Choose how often this budget should apply.
              </p>
            )}
          </div>

          {/* Preview */}
          <div className="relative overflow-hidden rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 via-white to-indigo-50 p-5">
            <div className="pointer-events-none absolute -right-6 -top-8 h-28 w-28 rounded-full bg-violet-200/40 blur-2xl" />

            <div className="relative">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-violet-600 shadow-sm">
                    <Wallet size={16} />
                  </div>

                  <p className="text-sm font-bold text-slate-800">
                    Budget preview
                  </p>
                </div>

                <span className="rounded-full border border-violet-100 bg-white/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-violet-600">
                  {form.period}
                </span>
              </div>

              <p className="mt-4 text-xs font-medium text-slate-500">
                {form.category || "Select category"}
              </p>

              <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
                {formatCurrency(form.limit)}
              </p>

              <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                <CheckCircle2 size={14} className="text-violet-500" />
                Your spending target
              </div>
            </div>
          </div>

          {/* Error */}
          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="min-h-12 rounded-xl border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading || categoryOptions.length === 0}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-700 hover:shadow-violet-600/30 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Saving...
                </>
              ) : (
                <>
                  <CheckCircle2 size={17} />
                  {isEditing ? "Save changes" : "Create budget"}
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
