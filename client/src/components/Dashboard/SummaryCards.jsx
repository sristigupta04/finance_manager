
import { useMemo } from "react";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
} from "lucide-react";

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(Number(value)) ? Number(value) : 0);

const getValidNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const cards = [
  {
    key: "balance",
    title: "Total Balance",
    icon: Wallet,
    iconStyle: "bg-violet-50 text-violet-600",
    accent: "bg-violet-500",
    description: "Income minus expenses",
  },
  {
    key: "income",
    title: "Total Income",
    icon: TrendingUp,
    iconStyle: "bg-emerald-50 text-emerald-600",
    accent: "bg-emerald-500",
    description: "Money received",
  },
  {
    key: "expense",
    title: "Total Expenses",
    icon: TrendingDown,
    iconStyle: "bg-rose-50 text-rose-600",
    accent: "bg-rose-500",
    description: "Money spent",
  },
  {
    key: "savings",
    title: "Savings Rate",
    icon: PiggyBank,
    iconStyle: "bg-amber-50 text-amber-600",
    accent: "bg-amber-500",
    description: "Income retained",
  },
];

function SummarySkeleton() {
  return (
    <div className="animate-pulse" aria-hidden="true">
      <div className="h-3.5 w-24 rounded bg-slate-100" />
      <div className="mt-4 h-8 w-36 max-w-full rounded-lg bg-slate-100" />
      <div className="mt-5 border-t border-slate-100 pt-3">
        <div className="h-3 w-32 rounded bg-slate-100" />
      </div>
    </div>
  );
}

export default function SummaryCards({
  transactions = [],
  balance,
  income,
  expense,
  loading = false,
}) {
  const totals = useMemo(() => {
    const safeTransactions = Array.isArray(transactions)
      ? transactions
      : [];

    return safeTransactions.reduce(
      (result, transaction) => {
        const amount = Number(transaction?.amount);
        const type = String(transaction?.type || "").toLowerCase();

        if (!Number.isFinite(amount) || amount < 0) {
          return result;
        }

        if (type === "income") {
          result.income += amount;
        } else if (type === "expense") {
          result.expense += amount;
        }

        return result;
      },
      { income: 0, expense: 0 }
    );
  }, [transactions]);

  const totalIncome = getValidNumber(income) ?? totals.income;

  const totalExpense = getValidNumber(expense) ?? totals.expense;

  const totalBalance =
    getValidNumber(balance) ?? totalIncome - totalExpense;

  const savingsRate =
    totalIncome > 0
      ? ((totalIncome - totalExpense) / totalIncome) * 100
      : 0;

  const values = {
    balance: totalBalance,
    income: totalIncome,
    expense: totalExpense,
    savings: savingsRate,
  };

  const descriptions = {
    balance:
      totalBalance < 0
        ? "Expenses exceed income"
        : "Income minus expenses",
    income: "Money received",
    expense: "Money spent",
    savings:
      totalIncome > 0
        ? `${savingsRate.toFixed(1)}% of income retained`
        : "Add income to calculate",
  };

  return (
    <section
      aria-label="Financial summary"
      aria-busy={loading}
      className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        const value = values[card.key];

        const isNegative = value < 0;

        const displayValue =
          card.key === "savings"
            ? `${value.toFixed(1)}%`
            : formatCurrency(value);

        const valueColor =
          card.key === "income"
            ? "text-emerald-700"
            : card.key === "expense"
              ? "text-slate-900"
              : isNegative
                ? "text-rose-600"
                : "text-slate-900";

        const TrendIcon =
          card.key === "income"
            ? ArrowUpRight
            : card.key === "expense"
              ? ArrowDownRight
              : isNegative
                ? ArrowDownRight
                : Minus;

        const trendColor =
          card.key === "income"
            ? "text-emerald-600"
            : card.key === "expense"
              ? "text-rose-500"
              : isNegative
                ? "text-rose-600"
                : "text-slate-400";

        return (
          <article
            key={card.key}
            className="group relative min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-md sm:p-5"
          >
            {/* Top accent */}
            <div
              className={`absolute left-0 right-0 top-0 h-[3px] ${card.accent}`}
            />

            {/* Card header */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-500">
                  {card.title}
                </p>

                {loading ? (
                  <div className="mt-3">
                    <SummarySkeleton />
                  </div>
                ) : (
                  <p
                    className={`mt-3 break-words text-2xl font-extrabold tracking-tight tabular-nums sm:text-[26px] ${valueColor}`}
                  >
                    {displayValue}
                  </p>
                )}
              </div>

              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ring-black/[0.02] transition-transform duration-200 group-hover:scale-105 ${card.iconStyle}`}
              >
                <Icon size={21} strokeWidth={1.9} />
              </div>
            </div>

            {/* Footer */}
            {!loading && (
              <div className="mt-5 flex min-w-0 items-center gap-2 border-t border-slate-100 pt-3.5">
                <TrendIcon
                  size={15}
                  className={`shrink-0 ${trendColor}`}
                />

                <p className="min-w-0 truncate text-xs font-medium text-slate-500">
                  {descriptions[card.key]}
                </p>
              </div>
            )}

            {loading && (
              <div className="mt-5 border-t border-slate-100 pt-3.5">
                <div className="h-3 w-32 animate-pulse rounded bg-slate-100" />
              </div>
            )}
          </article>
        );
      })}
    </section>
  );
}
