import {
  Wallet,
  Pencil,
  Trash2,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";

import formatCurrency from "../../utils/formatCurrency";

// Design token colors
const bgCardColor = "var(--color-card)";
const onCardColor = "var(--color-on-card)";
const onCardSubtleColor = "var(--color-on-card-subtle)";
const borderLightColor = "var(--color-border-light)";
const incomeColor = "var(--color-income)";
const expensesColor = "var(--color-expenses)";
const deepNavyColor = "var(--color-deep-navy)";

// Color mapping for budget status
const statusColors = {
  overBudget: {
    bg: "rgba(241, 108, 117, 0.15)",
    text: expensesColor,
    border: "rgba(248, 113, 113, 0.3)",
  },
  nearLimit: {
    bg: "rgba(245, 158, 11, 0.15)",
    text: "var(--color-warning)",
    border: "rgba(245, 158, 11, 0.3)",
  },
  onTrack: {
    bg: "rgba(34, 197, 139, 0.15)",
    text: incomeColor,
    border: "rgba(34, 197, 139, 0.3)",
  },
  noLimit: {
    bg: "rgba(100, 116, 139, 0.15)",
    text: onCardSubtleColor,
    border: "rgba(100, 116, 139, 0.3)",
  },
};

export default function BudgetCard({
  budget,
  onEdit,
  onDelete,
  editBudget,
  deleteBudget,
}) {
  const handleEdit = onEdit || editBudget;
  const handleDelete = onDelete || deleteBudget;

  const limit = Math.max(
    0,
    Number(budget?.limit ?? budget?.amount) || 0
  );

  const spent = Math.max(
    0,
    Number(budget?.spent ?? budget?.spentAmount) || 0
  );

  const remaining = limit - spent;
  const percentage = limit > 0 ? (spent / limit) * 100 : 0;
  const progress = Math.min(percentage, 100);

  const isOverBudget = limit > 0 && spent > limit;
  const isNearLimit = percentage >= 80 && !isOverBudget;

  const status = isOverBudget
    ? "Over budget"
    : isNearLimit
      ? "Almost reached"
      : limit === 0
        ? "No limit set"
        : "On track";

  // Determine status category
  let statusCategory = "onTrack";
  if (isOverBudget) statusCategory = "overBudget";
  else if (isNearLimit) statusCategory = "nearLimit";
  else if (limit === 0) statusCategory = "noLimit";

  const statusConfig = statusColors[statusCategory];

  const category = budget?.category || budget?.name || "General";
  const budgetId = budget?.id ?? budget?._id;

  const handleEditClick = () => {
    if (typeof handleEdit === "function") {
      handleEdit(budget);
    }
  };

  const handleDeleteClick = () => {
    if (typeof handleDelete === "function" && budgetId != null) {
      handleDelete(budgetId);
    }
  };

  return (
    <article
      className="rounded-2xl border border-[var(--color-border-light)]/10 p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-sm sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[rgba(34,197,139,0.15)] text-[var(--color-income)]"
          >
            <Wallet size={23} />
          </div>

          <div className="min-w-0">
            <h3 className="truncate font-bold text-[var(--color-on-card)]">
              {category}
            </h3>

            <p className="mt-1 text-xs text-[var(--color-on-card-subtle)]">
              Spending budget
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={handleEditClick}
            disabled={!handleEdit}
            aria-label={`Edit ${category} budget`}
            title="Edit budget"
            className="rounded-lg p-2 text-[var(--color-on-card-subtle)] transition hover:bg-[rgba(255,255,255,0.02)] hover:text-[var(--color-income)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Pencil size={17} />
          </button>

          <button
            type="button"
            onClick={handleDeleteClick}
            disabled={!handleDelete || budgetId == null}
            aria-label={`Delete ${category} budget`}
            title="Delete budget"
            className="rounded-lg p-2 text-[var(--color-on-card-subtle)] transition hover:bg-[rgba(255,255,255,0.02)] hover:text-[var(--color-expenses)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 size={17} />
          </button>
        </div>
      </div>

      <div className="mt-6 flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[var(--color-on-card-subtle)]">
            Amount spent
          </p>

          <p className="mt-1 text-2xl font-bold tracking-tight text-[var(--color-on-card)]">
            {formatCurrency(spent)}
          </p>
        </div>

        <span
          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold"
        >
          {isOverBudget || isNearLimit ? (
            <AlertTriangle size={13} />
          ) : (
            <TrendingUp size={13} />
          )}

          {status}
        </span>
      </div>

      <div className="mt-5">
        <div
          className="h-2.5 overflow-hidden rounded-full bg-[rgba(255,255,255,0.1)]"
          role="progressbar"
          aria-label={`${category} budget usage`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
          aria-valuetext={
            limit > 0
              ? `${percentage.toFixed(0)}% used`
              : "No budget limit set"
          }
        >
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${progress}%`,
              backgroundColor: isOverBudget
                ? "rgba(241, 108, 117, 0.7)"
                : isNearLimit
                  ? "rgba(245, 158, 11, 0.7)"
                  : "rgba(34, 197, 139, 0.7)",
            }}
          />
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[var(--color-on-card-subtle)]">
            {limit > 0 ? `${percentage.toFixed(0)}% used` : "No limit"}
          </span>

          <span className="text-[var(--color-on-card-subtle)]">
            Limit: {formatCurrency(limit)}
          </span>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--color-border-light)]/10 pt-4">
        <span className="text-sm text-[var(--color-on-card-subtle)]">
          {remaining >= 0 ? "Remaining" : "Over limit"}
        </span>

        <span className="text-sm font-bold">
          {formatCurrency(Math.abs(remaining))}
        </span>
      </div>
    </article>
  );
}
