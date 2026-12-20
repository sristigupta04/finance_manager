
import {
  Wallet,
  Pencil,
  Trash2,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  CircleDollarSign,
} from "lucide-react";

import formatCurrency from "../../utils/formatCurrency";

const statusColors = {
  overBudget: {
    bg: "rgba(241, 108, 117, 0.12)",
    text: "var(--color-expenses)",
    border: "rgba(248, 113, 113, 0.28)",
    progress: "var(--color-expenses)",
  },
  nearLimit: {
    bg: "rgba(245, 158, 11, 0.12)",
    text: "var(--color-warning)",
    border: "rgba(245, 158, 11, 0.28)",
    progress: "var(--color-warning)",
  },
  onTrack: {
    bg: "rgba(34, 197, 139, 0.12)",
    text: "var(--color-income)",
    border: "rgba(34, 197, 139, 0.25)",
    progress: "var(--color-income)",
  },
  noLimit: {
    bg: "rgba(100, 116, 139, 0.12)",
    text: "var(--color-on-card-subtle)",
    border: "rgba(100, 116, 139, 0.25)",
    progress: "var(--color-on-card-subtle)",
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

  const StatusIcon = isOverBudget || isNearLimit
    ? AlertTriangle
    : limit === 0
      ? CircleDollarSign
      : CheckCircle2;

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-[var(--color-border-light)] bg-[var(--color-card)] p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg sm:p-6">
      {/* Decorative accent */}
      <div
        className="pointer-events-none absolute right-0 top-0 h-28 w-28 rounded-full opacity-[0.06] blur-2xl"
        style={{ backgroundColor: statusConfig.progress }}
      />

      {/* Header */}
      <div className="relative flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
            style={{
              backgroundColor: statusConfig.bg,
              color: statusConfig.text,
            }}
          >
            <Wallet size={22} strokeWidth={2} />
          </div>

          <div className="min-w-0">
            <h3 className="truncate text-base font-bold text-[var(--color-on-card)]">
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
            disabled={typeof handleEdit !== "function"}
            aria-label={`Edit ${category} budget`}
            title="Edit budget"
            className="rounded-xl p-2.5 text-[var(--color-on-card-subtle)] transition hover:bg-[rgba(124,58,237,0.10)] hover:text-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Pencil size={16} />
          </button>

          <button
            type="button"
            onClick={handleDeleteClick}
            disabled={typeof handleDelete !== "function" || budgetId == null}
            aria-label={`Delete ${category} budget`}
            title="Delete budget"
            className="rounded-xl p-2.5 text-[var(--color-on-card-subtle)] transition hover:bg-[rgba(241,108,117,0.12)] hover:text-[var(--color-expenses)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {/* Spending overview */}
      <div className="relative mt-7 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--color-on-card-subtle)]">
            Amount spent
          </p>

          <p className="mt-1.5 break-words text-2xl font-bold tracking-tight text-[var(--color-on-card)] sm:text-3xl">
            {formatCurrency(spent)}
          </p>
        </div>

        <span
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-semibold"
          style={{
            backgroundColor: statusConfig.bg,
            color: statusConfig.text,
            borderColor: statusConfig.border,
          }}
        >
          <StatusIcon size={13} />
          {status}
        </span>
      </div>

      {/* Progress */}
      <div className="mt-7">
        <div className="mb-2.5 flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-[var(--color-on-card)]">
            Budget utilization
          </span>

          <span
            className="text-sm font-bold tabular-nums"
            style={{ color: statusConfig.text }}
          >
            {limit > 0 ? `${percentage.toFixed(0)}%` : "—"}
          </span>
        </div>

        <div
          className="h-2.5 overflow-hidden rounded-full"
          style={{
            backgroundColor: "var(--color-border-light)",
            opacity: 0.8,
          }}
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
            className="h-full rounded-full transition-all duration-700 ease-out"
            style={{
              width: `${progress}%`,
              backgroundColor: statusConfig.progress,
            }}
          />
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <span className="text-xs text-[var(--color-on-card-subtle)]">
            {formatCurrency(spent)} spent
          </span>

          <span className="text-xs font-medium text-[var(--color-on-card-subtle)]">
            Limit: {formatCurrency(limit)}
          </span>
        </div>
      </div>

      {/* Bottom information */}
      <div className="mt-6 border-t border-[var(--color-border-light)] pt-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[var(--color-on-card-subtle)]">
              {remaining >= 0 ? "Remaining budget" : "Amount over limit"}
            </p>

            <p
              className="mt-1.5 text-lg font-bold"
              style={{
                color: remaining < 0
                  ? "var(--color-expenses)"
                  : "var(--color-on-card)",
              }}
            >
              {formatCurrency(Math.abs(remaining))}
            </p>
          </div>

          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            style={{
              backgroundColor: statusConfig.bg,
              color: statusConfig.text,
            }}
          >
            {isOverBudget ? (
              <AlertTriangle size={19} />
            ) : (
              <TrendingUp size={19} />
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
