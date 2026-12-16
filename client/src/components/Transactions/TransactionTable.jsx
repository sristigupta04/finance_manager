import { useMemo, useState } from "react";
import {
  Pencil,
  Trash2,
  CalendarDays,
  Tag,
  ArrowDownLeft,
  ArrowUpRight,
  ReceiptText,
  Search,
  ArrowUpDown,
  X,
} from "lucide-react";

import formatDate from "../../utils/formatDate";
import formatCurrency from "../../utils/formatCurrency";

const incomeColor = "var(--color-income)";
const expensesColor = "var(--color-expenses)";
const onCardColor = "var(--color-on-card)";
const onCardSubtleColor = "var(--color-on-card-subtle)";
const borderLightColor = "var(--color-border-light)";
const bgCardColor = "var(--color-card)";
const bgCardSubtleColor = "rgba(255, 255, 255, 0.05)";

// Color mapping for transaction type
const typeColors = {
  income: {
    bg: "rgba(34, 197, 139, 0.15)",
    text: incomeColor,
    arrow: incomeColor,
  },
  expense: {
    bg: "rgba(241, 108, 117, 0.15)",
    text: expensesColor,
    arrow: expensesColor,
  },
};

export default function TransactionTable({
  transactions = [],
  deleteTransaction,
  editTransaction,
  onDelete,
  loading = false,
}) {
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const handleDelete = onDelete || deleteTransaction;

  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLowerCase();

    return [...transactions]
      .filter((item) => {
        if (!query) return true;

        return [
          item.title,
          item.name,
          item.category,
          item.description,
          item.type,
        ].some((value) =>
          String(value || "").toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        const dateA = new Date(a.date || a.createdAt || 0).getTime();
        const dateB = new Date(b.date || b.createdAt || 0).getTime();

        return sortOrder === "newest" ? dateB - dateA : dateA - dateB;
      });
  }, [transactions, search, sortOrder]);

  const isIncome = (item) =>
    String(item.type || "").toLowerCase() === "income";

  const getId = (item) => item._id || item.id;

  const confirmDelete = () => {
    if (!deleteTarget || !handleDelete) return;

    handleDelete(getId(deleteTarget));
    setDeleteTarget(null);
  };

  const renderAmount = (item) => (
    <span
      className="whitespace-nowrap text-sm font-bold tabular-nums"
    >
      {isIncome(item) ? "+" : "−"}
      {formatCurrency(Number(item.amount) || 0)}
    </span>
  );

  const renderType = (item) => {
    const colors = typeColors[String(item.type || "").toLowerCase() || "expense"];
    return (
      <span
        className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold`}
      >
        {isIncome(item) ? "Income" : "Expense"}
      </span>
    );
  };

  const getCategoryBg = (type) =>
    type === "income"
      ? "rgba(34, 197, 139, 0.15)"
      : "rgba(241, 108, 117, 0.15)";

  const getCategoryText = (type) =>
    type === "income" ? incomeColor : expensesColor;

  const getIconColor = (type) =>
    type === "income" ? incomeColor : expensesColor;

  const getIconBg = (type) =>
    type === "income"
      ? "rgba(34, 197, 139, 0.15)"
      : "rgba(241, 108, 117, 0.15)";

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center rounded-2xl border border-[var(--color-border-light)]/10 bg-[var(--color-card)]">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[var(--color-state-info)] border-t-[var(--color-expenses)]" />
          <p className="mt-3 text-[var(--color-on-card-subtle)]">
            Loading transactions...
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <section className="overflow-hidden rounded-2xl border border-[var(--color-border-light)]/10 bg-[var(--color-card)] shadow-sm">
        {/* Header */}
        <div className="flex flex-col gap-4 border-b border-[var(--color-border-light)]/10 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <h2 className="text-base font-bold text-[var(--color-on-card)]">
              Transaction History
            </h2>
            <p className="mt-1 text-xs text-[var(--color-on-card-subtle)]">
              View and manage your income and expenses.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-on-bg-subtle)]"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search transactions..."
                className="h-10 w-full rounded-xl border border-[var(--color-input-border)] bg-[var(--color-input-bg)] pl-9 pr-9 text-sm outline-none transition focus:border-[var(--color-input-focus)] focus:bg-[var(--color-on-card)] focus:ring-2 focus-ring-[var(--color-electric-blue)/100] sm:w-56"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-on-bg-subtle)] hover:text-[var(--color-on-card)]"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                setSortOrder((current) =>
                  current === "newest" ? "oldest" : "newest"
                )
              }
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[var(--color-input-border)] px-3 text-sm font-medium text-[var(--color-on-card-subtle)] transition hover:border-[var(--color-input-focus)] hover:bg-[var(--color-card)] focus:outline-none focus:ring-2 focus-ring-[var(--color-electric-blue)/100]"
            >
              <ArrowUpDown size={16} />
              {sortOrder === "newest" ? "Newest first" : "Oldest first"}
            </button>
          </div>
        </div>

        {!filteredTransactions.length ? (
          <div className="flex min-h-72 flex-col items-center justify-center px-5 py-12 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[rgba(34,197,139,0.15)] text-[var(--color-income)]">
              <ReceiptText size={30} />
            </div>

            <h3 className="mt-4 text-lg font-bold text-[var(--color-on-card)]">
              {search ? "No matching transactions" : "No transactions found"}
            </h3>

            <p className="mt-2 max-w-sm text-[var(--color-on-card-subtle)] leading-6">
              {search
                ? "Try another search term to find your transaction."
                : "Add an income or expense to see your transaction history here."}

            <p className="mt-2 max-w-sm text-[var(--color-on-card-subtle)] leading-6">
              {search
                ? "Try another search term to find your transaction."
                : "Add an income or expense to see your transaction history here."}
            </p>

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="mt-4 rounded-lg bg-[rgba(34,197,139,0.15)] px-4 py-2 text-sm font-semibold text-[var(--color-income)] transition:hover:bg-[rgba(34,197,139,0.08)] hover:text-[var(--color-income)]"
              >
                Clear search
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile layout */}
            <div className="divide-y divide-[var(--color-border-light)]/10 md:hidden">
              {filteredTransactions.map((item, index) => {
                const id = getId(item) || `${item.title}-${index}`;

                return (
                  <article
                    key={id}
                    className="p-4 transition hover:bg-[rgba(255,255,255,0.05)] hover:border-[var(--color-border-light)]/20"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${typeColors[String(item.type || "").toLowerCase() || "expense"].bg}`}
                        >
                          {isIncome(item) ? (
                            <ArrowDownLeft size={21} />
                          ) : (
                            <ArrowUpRight size={21} />
                          )}
                        </div>

                        <div className="min-w-0">
                          <h3 className="break-words text-sm font-semibold text-[var(--color-on-card)]">
                            {item.title || item.name || "Untitled transaction"}
                          </h3>

                          <div className="mt-1.5 flex items-center gap-1.5 text-[var(--color-on-card-subtle)] text-xs">
                            <Tag size={13} />
                            <span className="truncate">
                              {item.category || "Uncategorized"}
                            </span>
                          </div>

                          <div className="mt-1.5 flex items-center gap-1.5 text-[var(--color-on-card-subtle)] text-xs">
                            <CalendarDays size={13} />
                            <span>
                              {formatDate(item.date || item.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        {renderAmount(item)}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3">
                      {renderType(item)}
                      {renderActions(item)}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Desktop layout */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px] text-left">
                <thead>
                  <tr className="border-b border-[var(--color-border-light)]/10 bg-[var(--color-card)]/80">
                    {[
                      "Transaction",
                      "Category",
                      "Type",
                      "Amount",
                      "Date",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className={`whitespace-nowrap px-5 py-4 text-xs font-semibold uppercase tracking-wider text-[var(--color-on-card-subtle)] ${
                          heading === "Amount" ? "text-right" : ""
                        }`}
                      >
                        {heading}
                      </th>
                    }))

                    <th className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wider text-[var(--color-on-card-subtle)]">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[var(--color-border-light)]/10">
                  {filteredTransactions.map((item, index) => {
                    const id = getId(item) || `${item.title}-${index}`;

                    return (
                      <tr
                        key={id}
                        className="transition-colors hover:bg-[rgba(255,255,255,0.05)]"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${typeColors[String(item.type || "").toLowerCase() || "expense"].bg}`}
                            >
                              {isIncome(item) ? (
                                <ArrowDownLeft size={20} />
                              ) : (
                                <ArrowUpRight size={20} />
                              )}
                            </div>

                            <div className="min-w-0">
                              <p className="max-w-56 truncate text-sm font-semibold text-[var(--color-on-card)]">
                                {item.title ||
                                  item.name ||
                                  "Untitled transaction"}
                              </p>

                              {item.description && (
                                <p className="mt-1 max-w-56 truncate text-xs text-[var(--color-on-card-subtle)]">
                                  {item.description}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-2 rounded-full bg-[rgba(255,255,255,0.05)] px-3 py-1.5 text-xs font-medium text-[var(--color-on-card-subtle)]">
                            <Tag size={13} />
                            {item.category || "Uncategorized"}
                          </span>
                        </td>

                        <td className="px-5 py-4">{renderType(item)}</td>

                        <td className="whitespace-nowrap px-5 py-4 text-right">
                          {renderAmount(item)}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-sm text-[var(--color-on-card-subtle)]">
                          <div className="flex items-center gap-2">
                            <CalendarDays size={15} />
                            {formatDate(item.date || item.createdAt)}
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          {renderActions(item)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        <footer className="border-t border-[var(--color-border-light)]/10 bg-[var(--color-card)]/80 px-4 py-3 sm:px-5">
          <p className="text-xs text-[var(--color-on-card-subtle)]">
            Showing{" "}
            <span className="font-semibold text-[var(--color-on-card)]">
              {filteredTransactions.length}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-[var(--color-on-card)]">
              {transactions.length}
            </span>{" "}
            transactions
          </p>
        </footer>
      </section>

      {/* Delete confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(0,0,0,0.5)] p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-transaction-title"
            className="w-full max-w-md rounded-2xl bg-[var(--color-card)] p-6 shadow-xl"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[rgba(241,108,117,0.15)] text-[var(--color-expenses)]">
              <Trash2 size={22} />
            </div>

            <h3
              id="delete-transaction-title"
              className="mt-4 text-lg font-bold text-[var(--color-on-card)]"
            >
              Delete transaction?
            </h3>

            <p className="mt-2 text-sm leading-6 text-[var(--color-on-card-subtle)]">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-[var(--color-on-card)]">
                {deleteTarget.title ||
                  deleteTarget.name ||
                  "this transaction"}
              </span>
              ? This action cannot be undone.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-[var(--color-border-light)]/30 px-4 py-2.5 text-sm font-semibold text-[var(--color-on-card-subtle)] transition:hover:bg-[rgba(255,255,255,0.02)]"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={confirmDelete}
                className="rounded-xl bg-[rgba(241,108,117,0.15)] px-4 py-2.5 text-sm font-semibold text-[var(--color-expenses)] transition:hover:bg-[rgba(241,108,117,0.25)] focus:outline-none focus:ring-2 focus-ring-[var(--color-expenses)]"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}