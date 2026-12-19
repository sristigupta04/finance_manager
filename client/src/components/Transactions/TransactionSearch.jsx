
import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";

export default function TransactionSearch({
  value = "",
  onChange,
  placeholder = "Search transactions...",
  resultCount,
  showResultCount = false,
  debounceDelay = 250,
  disabled = false,
}) {
  const [query, setQuery] = useState(value ?? "");

  // Sync local search value with parent.
  useEffect(() => {
    setQuery(value ?? "");
  }, [value]);

  // Debounced search callback.
  useEffect(() => {
    const normalizedValue = value ?? "";

    if (query === normalizedValue || disabled) return;

    const delay = Math.max(0, Number(debounceDelay) || 0);

    const timer = setTimeout(() => {
      onChange?.(query);
    }, delay);

    return () => clearTimeout(timer);
  }, [query, value, onChange, debounceDelay, disabled]);

  const handleClear = () => {
    setQuery("");
    onChange?.("");
  };

  const hasQuery = query.length > 0;

  const validResultCount =
    typeof resultCount === "number" &&
    Number.isFinite(resultCount) &&
    resultCount >= 0;

  return (
    <div className="w-full min-w-0">
      <div
        className={`
          group flex h-12 w-full items-center gap-3
          rounded-xl border px-4 transition-all duration-200
          ${
            disabled
              ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-60"
              : "border-slate-200 bg-white shadow-sm shadow-slate-200/30 hover:border-violet-200 focus-within:border-violet-500 focus-within:ring-4 focus-within:ring-violet-500/10"
          }
        `}
      >
        <Search
          size={18}
          className={`
            shrink-0 transition-colors
            ${
              hasQuery
                ? "text-violet-600"
                : "text-slate-400 group-focus-within:text-violet-600"
            }
          `}
          aria-hidden="true"
        />

        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={placeholder}
          aria-label="Search transactions"
          aria-describedby={
            showResultCount && validResultCount
              ? "transaction-search-count"
              : undefined
          }
          disabled={disabled}
          autoComplete="off"
          className="
            h-full min-w-0 flex-1 bg-transparent
            text-sm font-medium text-slate-800 outline-none
            placeholder:font-normal placeholder:text-slate-400
            disabled:cursor-not-allowed
          "
        />

        {hasQuery && !disabled && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
            title="Clear search"
            className="
              flex h-7 w-7 shrink-0 items-center justify-center
              rounded-lg text-slate-400 transition
              hover:bg-violet-50 hover:text-violet-700
              focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-violet-400
            "
          >
            <X size={16} />
          </button>
        )}
      </div>

      {showResultCount && validResultCount && (
        <div
          id="transaction-search-count"
          className="mt-2 flex items-center justify-between gap-2 px-1"
          aria-live="polite"
          aria-atomic="true"
        >
          <p className="text-xs text-slate-500">
            <span className="font-semibold tabular-nums text-slate-700">
              {resultCount}
            </span>{" "}
            {resultCount === 1 ? "result" : "results"} found
          </p>

          {hasQuery && (
            <span className="max-w-[60%] truncate text-xs text-violet-600">
              Searching: {query}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
