
import { useState } from "react";
import {
  Search,
  SlidersHorizontal,
  CalendarDays,
  ArrowDownUp,
  X,
  RotateCcw,
  AlertCircle,
  Wallet,
  Filter,
  ChevronDown,
  CheckCircle2,
} from "lucide-react";

const DEFAULT_FILTERS = {
  search: "",
  type: "all",
  accountId: "all",
  startDate: "",
  endDate: "",
  minAmount: "",
  maxAmount: "",
  sortBy: "newest",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm font-medium text-slate-700 outline-none transition-all duration-200 placeholder:font-normal placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-500/10";

const labelClass =
  "mb-2 block text-[11px] font-bold uppercase tracking-[0.09em] text-slate-500";

export default function BankTransactionFilters({
  accounts = [],
  filters = {},
  onFilterChange,
  onReset,
}) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const currentFilters = {
    ...DEFAULT_FILTERS,
    ...filters,
  };

  const updateFilter = (name, value) => {
    const updatedFilters = {
      ...currentFilters,
      [name]: value,
    };

    onFilterChange?.(updatedFilters);
  };

  const resetFilters = () => {
    onFilterChange?.({ ...DEFAULT_FILTERS });
    onReset?.();
  };

  const activeFilterCount = [
    Boolean(currentFilters.search),
    currentFilters.type !== "all",
    currentFilters.accountId !== "all",
    Boolean(currentFilters.startDate),
    Boolean(currentFilters.endDate),
    currentFilters.minAmount !== "",
    currentFilters.maxAmount !== "",
  ].filter(Boolean).length;

  const hasAmountError =
    currentFilters.minAmount !== "" &&
    currentFilters.maxAmount !== "" &&
    Number(currentFilters.minAmount) > Number(currentFilters.maxAmount);

  const updateAmount = (name, value) => {
    if (value !== "" && (!Number.isFinite(Number(value)) || Number(value) < 0)) {
      return;
    }
    updateFilter(name, value);
  };

  const hasActiveFilters = activeFilterCount > 0;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.04)]">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700 ring-1 ring-violet-100">
            <SlidersHorizontal size={19} />
          </div>

          <div>
            <h3 className="text-base font-bold tracking-tight text-slate-900">
              Transaction Filters
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Search, filter and organize your bank activity
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700">
              <Filter size={12} />
              {activeFilterCount} Active
            </span>
          )}

          <button
            type="button"
            onClick={() => setShowAdvanced((previous) => !previous)}
            aria-expanded={showAdvanced}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
          >
            <SlidersHorizontal size={14} />
            {showAdvanced ? "Less Filters" : "More Filters"}
            <ChevronDown
              size={14}
              className={`transition-transform duration-200 ${
                showAdvanced ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      </div>

      <div className="space-y-5 p-5 sm:p-6">

        {/* Search */}
        <div>
          <label htmlFor="bank-transaction-search" className={labelClass}>
            Search Transactions
          </label>

          <div className="group relative">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 transition group-focus-within:text-violet-600"
            />

            <input
              id="bank-transaction-search"
              type="search"
              value={currentFilters.search}
              onChange={(event) =>
                updateFilter("search", event.target.value)
              }
              placeholder="Search by description, reference or merchant..."
              className={`${inputClass} py-3.5 pl-11 pr-11`}
              aria-label="Search bank transactions"
            />

            {currentFilters.search && (
              <button
                type="button"
                onClick={() => updateFilter("search", "")}
                aria-label="Clear search"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Main Filters */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">

          <div>
            <label htmlFor="bank-transaction-type" className={labelClass}>
              Transaction Type
            </label>

            <select
              id="bank-transaction-type"
              value={currentFilters.type}
              onChange={(event) =>
                updateFilter("type", event.target.value)
              }
              className={inputClass}
            >
              <option value="all">All Transactions</option>
              <option value="income">Income / Credit</option>
              <option value="expense">Expense / Debit</option>
              <option value="transfer">Transfer</option>
            </select>
          </div>

          <div>
            <label htmlFor="bank-transaction-account" className={labelClass}>
              Bank Account
            </label>

            <div className="relative">
              <Wallet
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <select
                id="bank-transaction-account"
                value={currentFilters.accountId}
                onChange={(event) =>
                  updateFilter("accountId", event.target.value)
                }
                className={`${inputClass} pl-10`}
              >
                <option value="all">All Accounts</option>

                {accounts.map((account) => {
                  const accountId = account.id ?? account._id;

                  if (!accountId) return null;

                  return (
                    <option key={accountId} value={String(accountId)}>
                      {account.accountName || account.bankName || "Bank Account"}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="bank-transaction-sort" className={labelClass}>
              Sort Transactions
            </label>

            <div className="relative">
              <ArrowDownUp
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <select
                id="bank-transaction-sort"
                value={currentFilters.sortBy}
                onChange={(event) =>
                  updateFilter("sortBy", event.target.value)
                }
                className={`${inputClass} pl-10`}
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="amountHigh">Amount: High to Low</option>
                <option value="amountLow">Amount: Low to High</option>
              </select>
            </div>
          </div>
        </div>

        {/* Advanced Filters */}
        {showAdvanced && (
          <div className="animate-in fade-in slide-in-from-top-2 duration-200 rounded-2xl border border-slate-100 bg-slate-50/60 p-4 sm:p-5">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                <CalendarDays size={17} />
              </div>

              <div>
                <h4 className="text-sm font-bold text-slate-800">
                  Advanced Filters
                </h4>
                <p className="text-xs text-slate-500">
                  Narrow transactions by date and amount
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="bank-transaction-start" className={labelClass}>
                  From Date
                </label>

                <input
                  id="bank-transaction-start"
                  type="date"
                  value={currentFilters.startDate}
                  max={currentFilters.endDate || undefined}
                  onChange={(event) =>
                    updateFilter("startDate", event.target.value)
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="bank-transaction-end" className={labelClass}>
                  To Date
                </label>

                <input
                  id="bank-transaction-end"
                  type="date"
                  value={currentFilters.endDate}
                  min={currentFilters.startDate || undefined}
                  onChange={(event) =>
                    updateFilter("endDate", event.target.value)
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="bank-transaction-min" className={labelClass}>
                  Minimum Amount
                </label>

                <input
                  id="bank-transaction-min"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="₹ 0.00"
                  value={currentFilters.minAmount}
                  onChange={(event) =>
                    updateAmount("minAmount", event.target.value)
                  }
                  className={`${inputClass} ${
                    hasAmountError ? "border-red-300 focus:border-red-500 focus:ring-red-500/10" : ""
                  }`}
                />
              </div>

              <div>
                <label htmlFor="bank-transaction-max" className={labelClass}>
                  Maximum Amount
                </label>

                <input
                  id="bank-transaction-max"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="₹ 10,000"
                  value={currentFilters.maxAmount}
                  onChange={(event) =>
                    updateAmount("maxAmount", event.target.value)
                  }
                  className={`${inputClass} ${
                    hasAmountError ? "border-red-300 focus:border-red-500 focus:ring-red-500/10" : ""
                  }`}
                />
              </div>
            </div>

            {hasAmountError && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-100 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-700">
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                Minimum amount cannot exceed maximum amount.
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <CheckCircle2 size={15} className="text-emerald-500" />
            Filters update when you change a field.
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
          >
            <RotateCcw size={14} />
            Clear Filters
          </button>
        </div>
      </div>
    </section>
  );
}
