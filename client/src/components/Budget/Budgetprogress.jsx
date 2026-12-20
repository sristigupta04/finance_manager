
import {
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  Wallet,
} from "lucide-react";

import formatCurrency from "../../utils/formatCurrency";

const STATUS_CONFIG = {
  noLimit: {
    barBg: "rgba(100, 116, 139, 0.12)",
    barColor: "var(--color-on-card-subtle)",
    textBg: "rgba(100, 116, 139, 0.12)",
    textColor: "var(--color-on-card-subtle)",
    icon: Wallet,
    status: "No budget limit",
  },
  overBudget: {
    barBg: "rgba(241, 108, 117, 0.12)",
    barColor: "var(--color-expenses)",
    textBg: "rgba(241, 108, 117, 0.12)",
    textColor: "var(--color-expenses)",
    icon: AlertTriangle,
    status: "Budget exceeded",
  },
  nearLimit: {
    barBg: "rgba(245, 158, 11, 0.12)",
    barColor: "var(--color-warning)",
    textBg: "rgba(245, 158, 11, 0.12)",
    textColor: "var(--color-warning)",
    icon: TrendingUp,
    status: "Approaching limit",
  },
  onTrack: {
    barBg: "rgba(34, 197, 139, 0.12)",
    barColor: "var(--color-income)",
    textBg: "rgba(34, 197, 139, 0.12)",
    textColor: "var(--color-income)",
    icon: CheckCircle2,
    status: "Within budget",
  },
};

const getValidAmount = (value) => {
  const parsed = Number(value);

  return Number.isFinite(parsed) && parsed > 0
    ? parsed
    : 0;
};

export default function BudgetProgress({
  limit = 0,
  spent = 0,
  category = "Budget",
  showDetails = true,
  size = "default",
}) {
  const budgetLimit = getValidAmount(limit);
  const amountSpent = getValidAmount(spent);

  const hasNoLimit = budgetLimit === 0;

  const percentage = hasNoLimit
    ? 0
    : (amountSpent / budgetLimit) * 100;

  const progress = Math.min(percentage, 100);
  const remaining = budgetLimit - amountSpent;

  const isOverBudget = !hasNoLimit && amountSpent > budgetLimit;
  const isNearLimit =
    !hasNoLimit && percentage >= 80 && !isOverBudget;

  let statusCategory = "onTrack";

  if (hasNoLimit) {
    statusCategory = "noLimit";
  } else if (isOverBudget) {
    statusCategory = "overBudget";
  } else if (isNearLimit) {
    statusCategory = "nearLimit";
  }

  const config = STATUS_CONFIG[statusCategory];
  const StatusIcon = config.icon;

  const isCompact = size === "compact";
  const progressHeight = isCompact ? "h-1.5" : "h-2.5";

  const percentageLabel = hasNoLimit
    ? "—"
    : `${Math.round(percentage)}%`;

  const remainingLabel = hasNoLimit
    ? `${formatCurrency(amountSpent)} spent · No limit`
    : isOverBudget
      ? `${formatCurrency(Math.abs(remaining))} over limit`
      : `${formatCurrency(remaining)} remaining`;

  return (
    <section className="w-full min-w-0">
      {/* Header */}
      {showDetails && (
        <div className={`flex items-start justify-between gap-3 ${isCompact ? "mb-2" : "mb-3"}`}>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[var(--color-on-card)]">
              {category}
            </p>

            <p className="mt-1 text-xs text-[var(--color-on-card-subtle)]">
              {formatCurrency(amountSpent)}
              {" "}
              <span className="opacity-70">
                {hasNoLimit
                  ? "spent"
                  : `of ${formatCurrency(budgetLimit)} used`}
              </span>
            </p>
          </div>

          <span
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold tabular-nums"
            style={{
              color: config.textColor,
              backgroundColor: config.textBg,
              borderColor: config.textBg,
            }}
          >
            <StatusIcon size={13} strokeWidth={2.5} />
            {percentageLabel}
          </span>
        </div>
      )}

      {/* Progress bar */}
      <div
        className={`w-full overflow-hidden rounded-full ${progressHeight}`}
        style={{ backgroundColor: config.barBg }}
        role="progressbar"
        aria-label={`${category} budget usage`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress)}
        aria-valuetext={
          hasNoLimit
            ? "No budget limit set"
            : `${Math.round(percentage)} percent used`
        }
      >
        <div
          className="h-full rounded-full transition-[width] duration-700 ease-out"
          style={{
            width: `${progress}%`,
            backgroundColor: config.barColor,
          }}
        />
      </div>

      {/* Footer */}
      {showDetails && (
        <div className={`flex flex-wrap items-center justify-between gap-2 ${isCompact ? "mt-2" : "mt-3"}`}>
          <span
            className="text-xs font-medium"
            style={{ color: "var(--color-on-card-subtle)" }}
          >
            {remainingLabel}
          </span>

          <span
            className="inline-flex items-center gap-1.5 text-xs font-semibold"
            style={{ color: config.textColor }}
          >
            <StatusIcon size={13} />
            {config.status}
          </span>
        </div>
      )}
    </section>
  );
}
