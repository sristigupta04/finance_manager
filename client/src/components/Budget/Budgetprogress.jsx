import {
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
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
const warningColor = "var(--color-warning)";
const successColor = "var(--color-success)";

// Status color configuration
const statusConfig = {
  noLimit: {
    barBg: "rgba(255,255,255,0.1)",
    barColor: "var(--color-muted-soft)",
    textBg: "rgba(100,116,139,0.15)",
    textColor: onCardSubtleColor,
    icon: AlertTriangle,
    percentColor: onCardSubtleColor,
    status: "No budget limit",
    statusDetail: "—",
  },
  overBudget: {
    barBg: "rgba(241, 108, 117, 0.1)",
    barColor: expensesColor,
    textBg: "rgba(248, 113, 113, 0.15)",
    textColor: expensesColor,
    icon: AlertTriangle,
    percentColor: expensesColor,
    status: "Budget exceeded",
    statusDetail: "${formatCurrency(Math.abs(remaining))} over limit",
  },
  nearLimit: {
    barBg: "rgba(245, 158, 11, 0.1)",
    barColor: "var(--color-warning)",
    textBg: "rgba(245, 158, 11, 0.15)",
    textColor: "var(--color-warning)",
    icon: TrendingUp,
    percentColor: "var(--color-warning)",
    status: "Approaching limit",
    statusDetail: "${formatCurrency(remaining)} remaining",
  },
  onTrack: {
    barBg: "rgba(34, 197, 139, 0.1)",
    barColor: incomeColor,
    textBg: "rgba(34, 197, 139, 0.15)",
    textColor: incomeColor,
    icon: CheckCircle2,
    percentColor: incomeColor,
    status: "Within budget",
    statusDetail: "${formatCurrency(remaining)} remaining",
  },
};

export default function Budgetprogress({
  limit = 0,
  spent = 0,
  category = "Budget",
  showDetails = true,
  size = "default",
}) {
  const parsedLimit = Number(limit);
  const parsedSpent = Number(spent);

  const budgetLimit =
    Number.isFinite(parsedLimit) && parsedLimit > 0
      ? parsedLimit
      : 0;

  const amountSpent =
    Number.isFinite(parsedSpent) && parsedSpent > 0
      ? parsedSpent
      : 0;

  const percentage =
    budgetLimit > 0
      ? (amountSpent / budgetLimit) * 100
      : amountSpent > 0
        ? 100
        : 0;

  const progress = Math.min(percentage, 100);
  const remaining = budgetLimit - amountSpent;

  const hasNoLimit = budgetLimit === 0;
  const isOverBudget = !hasNoLimit && amountSpent > budgetLimit;
  const isNearLimit = !hasNoLimit && percentage >= 80 && !isOverBudget;

  // Determine status category
  let statusCategory = "onTrack";
  if (isOverBudget) statusCategory = "overBudget";
  else if (isNearLimit) statusCategory = "nearLimit";
  else if (hasNoLimit) statusCategory = "noLimit";

  const cfg = statusConfig[statusCategory] || statusConfig.onTrack;

  const barHeight = size === "compact" ? "h-2" : "h-2.5";

  const formatRemain = hasNoLimit
    ? `${formatCurrency(amountSpent)} spent · No limit`
    : isOverBudget
      ? `${formatCurrency(Math.abs(remaining))} over limit`
      : `${formatCurrency(remaining)} remaining`;

  return (
    <section className="w-full">
      {showDetails && (
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[var(--color-on-card)]">
              {category}
            </p>

            <p className="mt-1 text-xs text-[var(--color-on-card-subtle)]">
              {formatCurrency(amountSpent)} of{" "}{formatCurrency(budgetLimit)} used
            </p>
          </div>

          <span
            className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold"
            style={{ color: cfg.textColor, backgroundColor: cfg.textBg }}
          >
            <cfg.icon size={13} />
            {hasNoLimit ? "—" : `${Math.round(percentage)}%`}
          </span>
        </div>
      )}

      <div
        className={`w-full overflow-hidden rounded-full ${barHeight}`}
        style={{ backgroundColor: cfg.barBg }}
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
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{ width: `${progress}%`, backgroundColor: cfg.barColor }}
        />
      </div>

      {showDetails && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs" style={{ color: "var(--color-on-card-subtle)" }}>
            {formatRemain}
          </span>

          <span
            className="inline-flex items-center gap-1 text-xs font-medium" style={{ color: cfg.textColor }}
          >
            <cfg.icon size={14} />
            {cfg.status}
          </span>
        </div>
      )}
    </section>
  );
}