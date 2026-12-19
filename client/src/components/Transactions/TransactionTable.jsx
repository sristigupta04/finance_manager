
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
  AlertTriangle,
  Loader2,
  TrendingUp,
} from "lucide-react";

import formatDate from "../../utils/formatDate";
import formatCurrency from "../../utils/formatCurrency";

const getId = (item) => item?._id || item?.id;

const isIncome = (item) =>
  String(item?.type || "").toLowerCase() === "income";

const getCategory = (category) => {
  if (typeof category === "string") return category;
  if (category && typeof category === "object") {
    return category.name || "Uncategorized";
  }
  return "Uncategorized";
};

const getDateValue = (item) => {
  const value = item?.date || item?.createdAt || item?.created_at;

  if (!value) return 0;

  // Date-only strings are interpreted in local time.
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
    const [year, month, day] = String(value).split("-").map(Number);
    const date = new Date(year, month - 1, day);

    return Number.isNaN(date.getTime()) ? 0 : date.getTime();
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 0 : date.getTime();
};

const formatAmount = (amount) => {
  const value = Number(amount);
  return formatCurrency(Number.isFinite(value) ? Math.abs(value) : 0);
};

const typeStyles = {
  income: {
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    icon: "bg-emerald-50 text-emerald-600",
    amount: "text-emerald-600",
  },
  expense: {
    badge: "bg-rose-50 text-rose-700 ring-rose-100",
    icon: "bg-rose-50 text-rose-600",
    amount: "text-rose-600",
  },
};

function TransactionTypeBadge({ income }) {
  return (
    <span
      className={`
        inline-flex items-center gap-1.5 rounded-full
        px-3 py-1.5 text-xs font-bold ring-1 ring-inset
        ${
          income
            ? typeStyles.income.badge
            : typeStyles.expense.badge
        }
      `}
    >
      {income ? (
        <ArrowDownLeft size={13} />
      ) : (
        <ArrowUpRight size={13} />
      )}
      {income ? "Income" : "Expense"}
    </span>
  );
}

function TransactionIcon({ income, size = 20 }) {
  return (
    <div
      className={`
        flex h-10 w-10 shrink-0 items-center justify-center
        rounded-xl
        ${
          income
            ? typeStyles.income.icon
            : typeStyles.expense.icon
        }
      `}
    >
      {income ? (
        <ArrowDownLeft size={size} />
      ) : (
        <ArrowUpRight size={size} />
      )}
    </div>
  );
}

function ActionButtons({ onEdit, onDelete, disabled = false }) {
  return (
    <div className="flex items-center justify-end gap-1.5">
      <button
        type="button"
        onClick={onEdit}
        disabled={disabled}
        aria-label="Edit transaction"
        title="Edit transaction"
        className="
          flex h-9 w-9 items-center justify-center rounded-xl
          text-slate-400 transition
          hover:bg-violet-50 hover:text-violet-700
          focus-visible:outline-none focus-visible:ring-2
          focus-visible:ring-violet-400
          disabled:cursor-not-allowed disabled:opacity-40
        "
      >
        <Pencil size={16} />
      </button>

      <button
        type="button"
        onClick={onDelete}
        disabled={disabled}
        aria-label="Delete transaction"
        title="Delete transaction"
        className="
          flex h-9 w-9 items-center justify-center rounded-xl
          text-slate-400 transition
          hover:bg-rose-50 hover:text-rose-600
          focus-visible:outline-none focus-visible:ring-2
          focus-visible:ring-rose-400
          disabled:cursor-not-allowed disabled:opacity-40
        "
      >
        <Trash2 size={16} />
      </button>
    </div>
  );
}

function TransactionSkeleton() {
  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-4 w-40 animate-pulse rounded bg-slate-100" />
          <div className="h-3 w-56 animate-pulse rounded bg-slate-100" />
        </div>
        <div className="h-9 w-24 animate-pulse rounded-xl bg-slate-100" />
      </div>

      <div className="space-y-3 pt-3">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="flex items-center gap-3 border-t border-slate-100 py-3"
          >
            <div className="h-10 w-10 animate-pulse rounded-xl bg-slate-100" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-32 animate-pulse rounded bg-slate-100" />
              <div className="h-3 w-20 animate-pulse rounded bg-slate-100" />
            </div>
            <div className="h-4 w-20 animate-pulse rounded bg-slate-100" />
          </div>
        ))}
      </div>
    </div>
  );
}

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
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const handleDelete = onDelete || deleteTransaction;

  const safeTransactions = Array.isArray(transactions)
    ? transactions
    : [];

  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLowerCase();

    return [...safeTransactions]
      .filter((item) => {
        if (!query) return true;

        const category = getCategory(item.category);

        return [
          item.title,
          item.name,
          category,
          item.description,
          item.type,
          item.amount,
        ].some((value) =>
          String(value ?? "").toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        const dateA = getDateValue(a);
        const dateB = getDateValue(b);

        return sortOrder === "newest"
          ? dateB - dateA
          : dateA - dateB;
      });
  }, [safeTransactions, search, sortOrder]);

  const toggleSort = () => {
    setSortOrder((current) =>
      current === "newest" ? "oldest" : "newest"
    );
  };

  const openDeleteDialog = (item) => {
    setDeleteTarget(item);
    setDeleteError("");
  };

  const closeDeleteDialog = () => {
    if (deleting) return;

    setDeleteTarget(null);
    setDeleteError("");
  };

  const confirmDelete = async () => {
    if (!deleteTarget || !handleDelete || deleting) return;

    const transactionId = getId(deleteTarget);

    if (transactionId == null) {
      setDeleteError("Transaction ID is missing. Unable to delete.");
      return;
    }

    try {
      setDeleting(true);
      setDeleteError("");

      await handleDelete(transactionId);

      setDeleteTarget(null);
    } catch (error) {
      setDeleteError(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to delete this transaction. Please try again."
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleEdit = (item) => {
    editTransaction?.(item);
  };

  const renderAmount = (item) => {
    const income = isIncome(item);

    return (
      <span
        className={`
          whitespace-nowrap text-sm font-extrabold
          tabular-nums
          ${income ? "text-emerald-600" : "text-rose-600"}
        `}
      >
        {income ? "+" : "−"}
        {formatAmount(item.amount)}
      </span>
    );
  };

  const renderActions = (item) => (
    <ActionButtons
      onEdit={() => handleEdit(item)}
      onDelete={() => openDeleteDialog(item)}
      disabled={deleting}
    />
  );

  if (loading) {
    return <TransactionSkeleton />;
  }

  return (
    <>
      <section className="
        min-w-0 overflow-hidden rounded-2xl
        border border-slate-200/80 bg-white
        shadow-sm shadow-slate-200/40
      ">
        {/* Header */}
        <div className="
          flex flex-col gap-4 border-b border-slate-100
          p-4 sm:flex-row sm:items-center
          sm:justify-between sm:px-5 sm:py-5
        ">
          <div className="flex items-center gap-3">
            <div className="
              flex h-10 w-10 shrink-0 items-center justify-center
              rounded-xl bg-violet-50 text-violet-600
            ">
              <ReceiptText size={19} />
            </div>

            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Transaction History
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                View and manage your income and expenses.
              </p>
            </div>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            {/* Search */}
            <div className="
              group flex h-10 min-w-0 items-center gap-2
              rounded-xl border border-slate-200 bg-white
              px-3 transition
              focus-within:border-violet-500
              focus-within:ring-4 focus-within:ring-violet-500/10
              sm:w-60
            ">
              <Search
                size={16}
                className="shrink-0 text-slate-400 group-focus-within:text-violet-600"
              />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search transactions..."
                aria-label="Search transactions"
                className="
                  h-full min-w-0 flex-1 bg-transparent
                  text-sm text-slate-700 outline-none
                  placeholder:text-slate-400
                "
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="
                    flex h-6 w-6 shrink-0 items-center
                    justify-center rounded-md text-slate-400
                    hover:bg-slate-100 hover:text-slate-700
                  "
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Sort */}
            <button
              type="button"
              onClick={toggleSort}
              className="
                inline-flex h-10 shrink-0 items-center
                justify-center gap-2 rounded-xl
                border border-slate-200 bg-white px-3
                text-xs font-bold text-slate-600
                transition hover:border-violet-200
                hover:bg-violet-50 hover:text-violet-700
                focus-visible:outline-none focus-visible:ring-2
                focus-visible:ring-violet-400
              "
            >
              <ArrowUpDown size={15} />
              {sortOrder === "newest" ? "Newest first" : "Oldest first"}
            </button>
          </div>
        </div>

        {/* Content */}
        {!filteredTransactions.length ? (
          <div className="
            flex min-h-72 flex-col items-center
            justify-center px-5 py-12 text-center
          ">
            <div className="
              flex h-16 w-16 items-center justify-center
              rounded-2xl bg-violet-50 text-violet-500
            ">
              {search ? (
                <Search size={28} />
              ) : (
                <ReceiptText size={28} />
              )}
            </div>

            <h3 className="mt-4 text-lg font-extrabold text-slate-900">
              {search
                ? "No matching transactions"
                : "No transactions found"}
            </h3>

            <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
              {search
                ? "Try another search term to find your transaction."
                : "Add an income or expense to see your transaction history here."}
            </p>

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="
                  mt-4 rounded-xl bg-violet-50 px-4 py-2.5
                  text-sm font-bold text-violet-700
                  transition hover:bg-violet-100
                "
              >
                Clear search
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile cards */}
            <div className="divide-y divide-slate-100 md:hidden">
              {filteredTransactions.map((item, index) => {
                const id = getId(item) ?? `transaction-${index}`;
                const income = isIncome(item);
                const category = getCategory(item.category);

                return (
                  <article
                    key={id}
                    className="p-4 transition hover:bg-slate-50/70"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <TransactionIcon income={income} size={20} />

                        <div className="min-w-0">
                          <h3 className="break-words text-sm font-bold text-slate-900">
                            {item.title ||
                              item.name ||
                              "Untitled transaction"}
                          </h3>

                          <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
                            <Tag size={13} className="shrink-0" />
                            <span className="truncate">{category}</span>
                          </div>

                          <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-400">
                            <CalendarDays size={13} />
                            <span>
                              {formatDate(
                                item.date ||
                                  item.createdAt ||
                                  item.created_at
                              )}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        {renderAmount(item)}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3">
                      <TransactionTypeBadge income={income} />
                      {renderActions(item)}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[780px] text-left">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70">
                    {[
                      "Transaction",
                      "Category",
                      "Type",
                      "Amount",
                      "Date",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className={`
                          whitespace-nowrap px-5 py-4
                          text-[10px] font-extrabold
                          uppercase tracking-wider text-slate-400
                          ${heading === "Amount" ? "text-right" : ""}
                        `}
                      >
                        {heading}
                      </th>
                    ))}

                    <th className="
                      px-5 py-4 text-right text-[10px]
                      font-extrabold uppercase tracking-wider
                      text-slate-400
                    ">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredTransactions.map((item, index) => {
                    const id = getId(item) ?? `transaction-${index}`;
                    const income = isIncome(item);
                    const category = getCategory(item.category);

                    return (
                      <tr
                        key={id}
                        className="transition-colors hover:bg-violet-50/30"
                      >
                        {/* Transaction */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <TransactionIcon income={income} />

                            <div className="min-w-0">
                              <p className="max-w-56 truncate text-sm font-bold text-slate-800">
                                {item.title ||
                                  item.name ||
                                  "Untitled transaction"}
                              </p>

                              {item.description && (
                                <p className="mt-1 max-w-56 truncate text-xs text-slate-400">
                                  {item.description}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Category */}
                        <td className="px-5 py-4">
                          <span className="
                            inline-flex max-w-40 items-center gap-2
                            truncate rounded-lg bg-slate-50
                            px-3 py-2 text-xs font-semibold
                            text-slate-600
                          ">
                            <Tag size={13} className="shrink-0 text-slate-400" />
                            <span className="truncate">{category}</span>
                          </span>
                        </td>

                        {/* Type */}
                        <td className="px-5 py-4">
                          <TransactionTypeBadge income={income} />
                        </td>

                        {/* Amount */}
                        <td className="whitespace-nowrap px-5 py-4 text-right">
                          {renderAmount(item)}
                        </td>

                        {/* Date */}
                        <td className="whitespace-nowrap px-5 py-4">
                          <div className="flex items-center gap-2 text-sm text-slate-500">
                            <CalendarDays size={15} className="text-slate-400" />
                            {formatDate(
                              item.date ||
                                item.createdAt ||
                                item.created_at
                            )}
                          </div>
                        </td>

                        {/* Actions */}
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

        {/* Footer */}
        <footer className="
          flex flex-wrap items-center justify-between gap-2
          border-t border-slate-100 bg-slate-50/50
          px-4 py-3.5 sm:px-5
        ">
          <p className="text-xs text-slate-500">
            Showing{" "}
            <span className="font-bold text-slate-800">
              {filteredTransactions.length}
            </span>{" "}
            of{" "}
            <span className="font-bold text-slate-800">
              {safeTransactions.length}
            </span>{" "}
            transactions
          </p>

          {search && (
            <span className="text-xs font-medium text-violet-600">
              Filtered by: "{search}"
            </span>
          )}
        </footer>
      </section>

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div
          className="
            fixed inset-0 z-[100] flex items-center
            justify-center bg-slate-950/55 p-4
            backdrop-blur-sm
          "
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeDeleteDialog();
            }
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-transaction-title"
            aria-describedby="delete-transaction-description"
            className="
              w-full max-w-md rounded-2xl border
              border-slate-200 bg-white p-5
              shadow-2xl shadow-slate-950/20 sm:p-6
            "
          >
            <div className="
              flex h-12 w-12 items-center justify-center
              rounded-xl bg-rose-50 text-rose-600
            ">
              <AlertTriangle size={23} />
            </div>

            <h3
              id="delete-transaction-title"
              className="mt-4 text-lg font-extrabold text-slate-900"
            >
              Delete transaction?
            </h3>

            <p
              id="delete-transaction-description"
              className="mt-2 text-sm leading-6 text-slate-500"
            >
              Are you sure you want to delete{" "}
              <span className="font-bold text-slate-800">
                {deleteTarget.title ||
                  deleteTarget.name ||
                  "this transaction"}
              </span>
              ? This action cannot be undone.
            </p>

            {deleteError && (
              <div
                role="alert"
                className="
                  mt-4 rounded-xl border border-rose-200
                  bg-rose-50 px-3 py-2.5 text-sm text-rose-700
                "
              >
                {deleteError}
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeDeleteDialog}
                disabled={deleting}
                className="
                  min-h-10 rounded-xl border border-slate-200
                  px-4 py-2.5 text-sm font-bold text-slate-600
                  transition hover:bg-slate-50
                  disabled:opacity-50
                "
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={confirmDelete}
                disabled={deleting}
                className="
                  inline-flex min-h-10 items-center
                  justify-center gap-2 rounded-xl
                  bg-rose-600 px-5 py-2.5 text-sm
                  font-bold text-white transition
                  hover:bg-rose-700
                  disabled:cursor-not-allowed disabled:opacity-60
                "
              >
                {deleting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={15} />
                    Delete transaction
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
