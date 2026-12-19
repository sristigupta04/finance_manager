
import { useMemo } from "react";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  ArrowRight,
  ReceiptText,
  PiggyBank,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import BudgetProgress from "../Budget/Budgetprogress";
import formatCurrency from "../../utils/formatCurrency";

const getAmount = (value) => {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? amount : 0;
};

const spendingColors = [
  {
    bar: "bg-violet-500",
    dot: "bg-violet-500",
  },
  {
    bar: "bg-indigo-500",
    dot: "bg-indigo-500",
  },
  {
    bar: "bg-emerald-500",
    dot: "bg-emerald-500",
  },
  {
    bar: "bg-amber-500",
    dot: "bg-amber-500",
  },
];

function PanelSkeleton({ rows = 4 }) {
  return (
    <div className="space-y-5" aria-hidden="true">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="animate-pulse">
          <div className="mb-2.5 flex items-center justify-between gap-4">
            <div className="h-3.5 w-28 rounded bg-slate-100" />
            <div className="h-3.5 w-20 rounded bg-slate-100" />
          </div>
          <div className="h-2.5 rounded-full bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

function PanelHeader({
  icon: Icon,
  title,
  description,
  iconClass,
}) {
  return (
    <div className="mb-6 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-base font-bold tracking-tight text-slate-900">
          {title}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          {description}
        </p>
      </div>

      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${iconClass}`}
      >
        <Icon size={20} strokeWidth={1.9} />
      </div>
    </div>
  );
}

function EmptyPanel({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center px-3 py-6 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-50 text-slate-400 ring-1 ring-slate-100">
        <Icon size={22} />
      </div>

      <p className="mt-3 text-sm font-bold text-slate-800">
        {title}
      </p>

      <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
        {description}
      </p>

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-violet-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2"
        >
          {actionLabel}
          <ArrowRight size={14} />
        </button>
      )}
    </div>
  );
}

export default function SpendingOverview({
  transactions = [],
  budgets = [],
  loading = false,
  onViewBudgets,
}) {
  const navigate = useNavigate();

  const safeTransactions = Array.isArray(transactions)
    ? transactions
    : [];

  const safeBudgets = Array.isArray(budgets)
    ? budgets
    : [];

  const categorySpending = useMemo(() => {
    const totals = new Map();

    safeTransactions.forEach((transaction) => {
      if (
        String(transaction?.type || "").toLowerCase() !== "expense"
      ) {
        return;
      }

      const category =
        String(transaction?.category || "Other").trim() || "Other";

      const amount = getAmount(transaction?.amount);

      if (amount <= 0) return;

      totals.set(
        category,
        (totals.get(category) || 0) + amount
      );
    });

    return [...totals.entries()]
      .map(([category, amount]) => ({
        category,
        amount,
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 4);
  }, [safeTransactions]);

  const totalSpending = useMemo(
    () =>
      categorySpending.reduce(
        (total, item) => total + item.amount,
        0
      ),
    [categorySpending]
  );

  const budgetItems = useMemo(
    () =>
      safeBudgets.map((budget) => {
        const limit = getAmount(
          budget?.limit ?? budget?.amount
        );

        const spent = getAmount(
          budget?.spent ?? budget?.spentAmount
        );

        return {
          ...budget,
          limit,
          spent,
          remaining: Math.max(limit - spent, 0),
          overAmount: Math.max(spent - limit, 0),
          percentage:
            limit > 0 ? (spent / limit) * 100 : 0,
        };
      }),
    [safeBudgets]
  );

  const handleViewBudgets = () => {
    if (onViewBudgets) {
      onViewBudgets();
    } else {
      navigate("/budgets");
    }
  };

  const handleViewTransactions = () => {
    navigate("/transactions");
  };

  return (
    <section className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-2">
      {/* Spending Overview */}
      <article className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-6">
        <PanelHeader
          icon={Wallet}
          title="Spending Overview"
          description="Your top spending categories"
          iconClass="bg-violet-50 text-violet-600 ring-violet-100"
        />

        {/* Total spending */}
        {!loading && categorySpending.length > 0 && (
          <div className="mb-6 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <p className="text-xs font-medium text-slate-500">
              Total across top 4 categories
            </p>

            <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums">
              {formatCurrency(totalSpending)}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Highest spending categories
            </p>
          </div>
        )}

        {loading ? (
          <PanelSkeleton rows={4} />
        ) : categorySpending.length === 0 ? (
          <EmptyPanel
            icon={Wallet}
            title="No spending yet"
            description="Your expense categories will appear here when you start recording expenses."
          />
        ) : (
          <div className="space-y-5">
            {categorySpending.map((item, index) => {
              const percentage =
                totalSpending > 0
                  ? (item.amount / totalSpending) * 100
                  : 0;

              const color =
                spendingColors[index % spendingColors.length];

              return (
                <div key={item.category} className="min-w-0">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${color.dot}`}
                      />

                      <span className="truncate text-sm font-semibold text-slate-700">
                        {item.category}
                      </span>
                    </div>

                    <span className="shrink-0 text-sm font-bold tabular-nums text-slate-900">
                      {formatCurrency(item.amount)}
                    </span>
                  </div>

                  <div
                    className="h-2.5 overflow-hidden rounded-full bg-slate-100"
                    role="progressbar"
                    aria-label={`${item.category} spending share`}
                    aria-valuenow={Number(percentage.toFixed(1))}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${color.bar}`}
                      style={{
                        width: `${Math.min(percentage, 100)}%`,
                      }}
                    />
                  </div>

                  <p className="mt-1.5 text-right text-[11px] font-medium tabular-nums text-slate-400">
                    {percentage.toFixed(1)}% of top categories
                  </p>
                </div>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={handleViewTransactions}
          className="mt-6 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition-all hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2"
        >
          View Transactions
          <ArrowRight size={16} />
        </button>
      </article>

      {/* Budget Progress */}
      <article className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-6">
        <PanelHeader
          icon={TrendingUp}
          title="Budget Progress"
          description="Keep your spending on track"
          iconClass="bg-emerald-50 text-emerald-600 ring-emerald-100"
        />

        {/* Budget summary */}
        {!loading && budgetItems.length > 0 && (
          <div className="mb-6 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
              <p className="text-xs font-medium text-slate-500">
                Total budgets
              </p>
              <p className="mt-1 text-xl font-extrabold tabular-nums text-slate-900">
                {budgetItems.length}
              </p>
            </div>

            <div className="rounded-xl border border-rose-100 bg-rose-50/60 p-3.5">
              <p className="text-xs font-medium text-rose-600">
                Over budget
              </p>
              <p className="mt-1 text-xl font-extrabold tabular-nums text-rose-700">
                {budgetItems.filter(
                  (budget) => budget.overAmount > 0
                ).length}
              </p>
            </div>
          </div>
        )}

        {loading ? (
          <PanelSkeleton rows={4} />
        ) : budgetItems.length === 0 ? (
          <EmptyPanel
            icon={PiggyBank}
            title="No budgets created"
            description="Set category budgets to track your spending and stay within your limits."
            actionLabel="Create a Budget"
            onAction={handleViewBudgets}
          />
        ) : (
          <div className="space-y-6">
            {budgetItems.slice(0, 4).map((budget, index) => {
              const isOverBudget = budget.overAmount > 0;

              return (
                <div
                  key={
                    budget._id ||
                    budget.id ||
                    `${budget.category || "budget"}-${index}`
                  }
                  className="min-w-0"
                >
                  <div className="mb-2.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-800">
                        {budget.category || "Other"}
                      </p>

                      <p className="mt-1 text-xs">
                        {isOverBudget ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
                            <AlertCircle size={13} />
                            Over by{" "}
                            {formatCurrency(budget.overAmount)}
                          </span>
                        ) : budget.limit > 0 ? (
                          <span className="font-medium text-slate-500">
                            {formatCurrency(budget.remaining)} remaining
                          </span>
                        ) : (
                          <span className="font-medium text-slate-500">
                            No spending limit set
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold tabular-nums text-slate-900">
                        {formatCurrency(budget.spent)}
                      </p>

                      <p className="mt-0.5 text-[11px] text-slate-400">
                        of {formatCurrency(budget.limit)}
                      </p>
                    </div>
                  </div>

                  <BudgetProgress
                    limit={budget.limit}
                    spent={budget.spent}
                    category={budget.category}
                    showDetails={false}
                  />
                </div>
              );
            })}

            {budgetItems.length > 4 && (
              <p className="text-center text-xs font-medium text-slate-400">
                +{budgetItems.length - 4} more budgets
              </p>
            )}
          </div>
        )}

        {!loading && budgetItems.length > 0 && (
          <button
            type="button"
            onClick={handleViewBudgets}
            className="mt-6 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition-all hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2"
          >
            Manage Budgets
            <ArrowRight size={16} />
          </button>
        )}

        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-100 bg-emerald-50/60 p-3.5">
          <TrendingDown
            size={16}
            className="mt-0.5 shrink-0 text-emerald-600"
          />
          <p className="text-xs leading-5 text-emerald-800">
            Review your budgets regularly to keep your spending under control.
          </p>
        </div>
      </article>
    </section>
  );
}
