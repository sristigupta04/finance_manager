
import { useMemo } from "react";
import {
  RotateCcw,
  SlidersHorizontal,
  CalendarDays,
  Filter,
  ArrowDownLeft,
  ArrowUpRight,
  X,
} from "lucide-react";

const selectClass = `
  h-11 w-full rounded-xl border border-slate-200
  bg-white px-3 text-sm font-medium text-slate-700
  outline-none transition-all
  hover:border-violet-200
  focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10
  disabled:cursor-not-allowed disabled:bg-slate-50
  disabled:opacity-60
`;

const normalizeCategory = (item) => {
  if (typeof item === "string") return item.trim();

  if (item && typeof item === "object") {
    return String(item.name || "").trim();
  }

  return "";
};

const formatDate = (value) => {
  if (!value) return "";

  const [year, month, day] = value.split("-");

  if (!year || !month || !day) return value;

  return `${day}/${month}/${year}`;
};

export default function TransactionFilter({
  type = "all",
  category = "all",
  startDate = "",
  endDate = "",
  categories = [],
  onTypeChange,
  onCategoryChange,
  onStartDateChange,
  onEndDateChange,
  onReset,
  disabled = false,
}) {
  const categoryOptions = useMemo(
    () =>
      [
        ...new Set(
          (Array.isArray(categories) ? categories : [])
            .map(normalizeCategory)
            .filter(Boolean)
        ),
      ].sort((a, b) => a.localeCompare(b)),
    [categories]
  );

  const activeFilterCount = [
    type !== "all",
    category !== "all",
    Boolean(startDate),
    Boolean(endDate),
  ].filter(Boolean).length;

  const hasFilters = activeFilterCount > 0;

  const handleStartDateChange = (value) => {
    onStartDateChange?.(value);

    if (endDate && value && value > endDate) {
      onEndDateChange?.("");
    }
  };

  const handleEndDateChange = (value) => {
    onEndDateChange?.(value);

    if (startDate && value && value < startDate) {
      onStartDateChange?.("");
    }
  };

  const handleReset = () => {
    if (disabled) return;
    onReset?.();
  };

  return (
    <section className="
      min-w-0 overflow-hidden rounded-2xl
      border border-slate-200/80 bg-white
      shadow-sm shadow-slate-200/40
    ">
      {/* Header */}
      <div className="
        flex flex-wrap items-center justify-between gap-4
        border-b border-slate-100 px-5 py-4 sm:px-6
      ">
        <div className="flex min-w-0 items-center gap-3">
          <div className="
            flex h-10 w-10 shrink-0 items-center justify-center
            rounded-xl bg-violet-50 text-violet-600
          ">
            <SlidersHorizontal size={19} />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Transaction Filters
              </h3>

              {hasFilters && (
                <span className="
                  rounded-full bg-violet-100 px-2.5 py-1
                  text-[10px] font-bold text-violet-700
                ">
                  {activeFilterCount} active
                </span>
              )}
            </div>

            <p className="mt-0.5 text-xs text-slate-500">
              Find exactly the transactions you need.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReset}
          disabled={!hasFilters || disabled}
          className="
            inline-flex h-9 items-center gap-2 rounded-xl
            px-3 text-xs font-semibold text-violet-700
            transition hover:bg-violet-50
            disabled:cursor-not-allowed disabled:text-slate-400
            disabled:hover:bg-transparent
            focus-visible:outline-none focus-visible:ring-2
            focus-visible:ring-violet-400
          "
        >
          <RotateCcw size={14} />
          Reset filters
        </button>
      </div>

      {/* Filter controls */}
      <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 sm:p-6 xl:grid-cols-4">
        {/* Transaction type */}
        <div className="min-w-0">
          <label
            htmlFor="transaction-type-filter"
            className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-600"
          >
            <Filter size={14} className="text-violet-500" />
            Transaction type
          </label>

          <select
            id="transaction-type-filter"
            value={type}
            disabled={disabled}
            onChange={(event) => onTypeChange?.(event.target.value)}
            className={selectClass}
          >
            <option value="all">All transactions</option>
            <option value="income">Income</option>
            <option value="expense">Expenses</option>
          </select>
        </div>

        {/* Category */}
        <div className="min-w-0">
          <label
            htmlFor="transaction-category-filter"
            className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-600"
          >
            <SlidersHorizontal size={14} className="text-violet-500" />
            Category
          </label>

          <select
            id="transaction-category-filter"
            value={category}
            disabled={disabled}
            onChange={(event) => onCategoryChange?.(event.target.value)}
            className={selectClass}
          >
            <option value="all">All categories</option>

            {categoryOptions.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        {/* Start date */}
        <div className="min-w-0">
          <label
            htmlFor="transaction-start-date"
            className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-600"
          >
            <CalendarDays size={14} className="text-violet-500" />
            From date
          </label>

          <input
            id="transaction-start-date"
            type="date"
            value={startDate}
            max={endDate || undefined}
            disabled={disabled}
            onChange={(event) => handleStartDateChange(event.target.value)}
            className={selectClass}
          />
        </div>

        {/* End date */}
        <div className="min-w-0">
          <label
            htmlFor="transaction-end-date"
            className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-600"
          >
            <CalendarDays size={14} className="text-violet-500" />
            To date
          </label>

          <input
            id="transaction-end-date"
            type="date"
            value={endDate}
            min={startDate || undefined}
            disabled={disabled}
            onChange={(event) => handleEndDateChange(event.target.value)}
            className={selectClass}
          />
        </div>
      </div>

      {/* Active filters */}
      {hasFilters && (
        <div className="
          flex flex-wrap items-center gap-2
          border-t border-slate-100 bg-slate-50/60
          px-5 py-3.5 sm:px-6
        ">
          <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Applied
          </span>

          {type !== "all" && (
            <span className="
              inline-flex items-center gap-1.5 rounded-lg
              border border-violet-100 bg-violet-50
              px-2.5 py-1.5 text-xs font-semibold text-violet-700
            ">
              {type === "income" ? (
                <ArrowDownLeft size={13} />
              ) : (
                <ArrowUpRight size={13} />
              )}
              {type === "income" ? "Income" : "Expense"}
            </span>
          )}

          {category !== "all" && (
            <span className="
              inline-flex max-w-full items-center gap-1.5
              rounded-lg border border-indigo-100 bg-indigo-50
              px-2.5 py-1.5 text-xs font-semibold text-indigo-700
            ">
              <span className="truncate">{category}</span>
            </span>
          )}

          {startDate && (
            <span className="
              inline-flex items-center gap-1.5 rounded-lg
              border border-slate-200 bg-white
              px-2.5 py-1.5 text-xs font-medium text-slate-600
            ">
              <CalendarDays size={12} />
              From {formatDate(startDate)}
            </span>
          )}

          {endDate && (
            <span className="
              inline-flex items-center gap-1.5 rounded-lg
              border border-slate-200 bg-white
              px-2.5 py-1.5 text-xs font-medium text-slate-600
            ">
              <CalendarDays size={12} />
              To {formatDate(endDate)}
            </span>
          )}
        </div>
      )}
    </section>
  );
}
