
import { useMemo } from "react";
import {
  Lightbulb,
  ShieldCheck,
  TrendingDown,
  AlertTriangle,
  Target,
  TrendingUp,
  Wallet,
  Sparkles,
  ArrowUpRight,
} from "lucide-react";

const currency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(Number(amount)) ? Number(amount) : 0);

const getAmount = (value) => {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? amount : 0;
};

const toneStyles = {
  blue: {
    icon: "bg-blue-50 text-blue-600 ring-blue-100",
    border: "border-blue-100 hover:border-blue-200",
    label: "Financial insight",
    dot: "bg-blue-500",
  },
  green: {
    icon: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    border: "border-emerald-100 hover:border-emerald-200",
    label: "Good progress",
    dot: "bg-emerald-500",
  },
  red: {
    icon: "bg-rose-50 text-rose-600 ring-rose-100",
    border: "border-rose-100 hover:border-rose-200",
    label: "Needs attention",
    dot: "bg-rose-500",
  },
  amber: {
    icon: "bg-amber-50 text-amber-600 ring-amber-100",
    border: "border-amber-100 hover:border-amber-200",
    label: "Recommendation",
    dot: "bg-amber-500",
  },
  violet: {
    icon: "bg-violet-50 text-violet-600 ring-violet-100",
    border: "border-violet-100 hover:border-violet-200",
    label: "Spending pattern",
    dot: "bg-violet-500",
  },
};

export default function FinancialInsights({
  income = 0,
  expense = 0,
  balance = 0,
  savingsRate,
  transactions = [],
}) {
  const safeIncome = getAmount(income);
  const safeExpense = getAmount(expense);

  const calculatedBalance = safeIncome - safeExpense;

  const safeBalance =
    Number.isFinite(Number(balance)) && balance !== null
      ? Number(balance)
      : calculatedBalance;

  const calculatedSavingsRate =
    safeIncome > 0
      ? (calculatedBalance / safeIncome) * 100
      : 0;

  const safeSavingsRate =
    savingsRate !== undefined &&
    savingsRate !== null &&
    Number.isFinite(Number(savingsRate))
      ? Number(savingsRate)
      : calculatedSavingsRate;

  const insights = useMemo(() => {
    const results = [];

    const safeTransactions = Array.isArray(transactions)
      ? transactions
      : [];

    if (safeIncome === 0 && safeExpense === 0) {
      return [
        {
          title: "Start tracking your finances",
          description:
            "Add your first income or expense transaction to unlock useful insights about your financial habits.",
          icon: Lightbulb,
          tone: "blue",
        },
      ];
    }

    // Overall financial health
    if (safeIncome > 0 && safeExpense > safeIncome) {
      results.push({
        title: "Expenses are exceeding income",
        description: `You are spending ${currency(
          safeExpense - safeIncome
        )} more than your recorded income. Review recurring payments and non-essential spending.`,
        icon: AlertTriangle,
        tone: "red",
      });
    } else if (safeIncome > 0 && safeSavingsRate >= 20) {
      results.push({
        title: "Excellent savings progress!",
        description: `You are retaining ${safeSavingsRate.toFixed(
          1
        )}% of your recorded income. Your current surplus is ${currency(
          calculatedBalance
        )}. Keep building this habit.`,
        icon: ShieldCheck,
        tone: "green",
      });
    } else if (safeIncome > 0 && safeBalance > 0) {
      results.push({
        title: "Build your savings habit",
        description:
          "Your recorded income is higher than your expenses. Consider setting aside a fixed amount regularly toward your savings goals.",
        icon: Target,
        tone: "blue",
      });
    } else if (safeIncome > 0 && safeBalance <= 0) {
      results.push({
        title: "Review your spending",
        description:
          "Your expenses are using all or more of your recorded income. Review recurring costs and flexible spending.",
        icon: TrendingDown,
        tone: "amber",
      });
    }

    // Category spending analysis
    const categoryTotals = new Map();

    safeTransactions.forEach((transaction) => {
      if (
        String(transaction?.type || "").toLowerCase() !== "expense"
      ) {
        return;
      }

      const rawCategory =
        typeof transaction?.category === "object"
          ? transaction.category?.name
          : transaction?.category;

      const category =
        typeof rawCategory === "string" && rawCategory.trim()
          ? rawCategory.trim()
          : "Uncategorized";

      const amount = getAmount(transaction?.amount);

      if (amount <= 0) return;

      categoryTotals.set(
        category,
        (categoryTotals.get(category) || 0) + amount
      );
    });

    const categoryEntries = [...categoryTotals.entries()].sort(
      (a, b) => b[1] - a[1]
    );

    const topCategory = categoryEntries[0];

    const totalCategorizedExpense = categoryEntries.reduce(
      (total, [, amount]) => total + amount,
      0
    );

    if (topCategory && totalCategorizedExpense > 0) {
      const share =
        (topCategory[1] / totalCategorizedExpense) * 100;

      results.push({
        title: `${topCategory[0]} is your largest category`,
        description: `${currency(
          topCategory[1]
        )} is recorded under ${topCategory[0]}, accounting for ${share.toFixed(
          1
        )}% of your categorized expenses.`,
        icon: Lightbulb,
        tone: "violet",
      });
    }

    // Missing income
    if (safeIncome === 0 && safeExpense > 0) {
      results.push({
        title: "Income information is missing",
        description:
          "You have recorded expenses but no income. Add your income to calculate a meaningful savings rate and understand your financial position.",
        icon: AlertTriangle,
        tone: "amber",
      });
    }

    // Savings opportunity
    if (
      safeIncome > 0 &&
      safeSavingsRate >= 0 &&
      safeSavingsRate < 10
    ) {
      results.push({
        title: "Improve your savings rate",
        description:
          "Your current savings rate is below 10%. Start with a small, achievable savings target and gradually increase it.",
        icon: TrendingUp,
        tone: "amber",
      });
    }

    if (results.length === 0) {
      results.push({
        title: "Keep tracking your finances",
        description:
          "Your recorded finances are looking balanced. Continue tracking transactions to identify useful spending patterns.",
        icon: Wallet,
        tone: "blue",
      });
    }

    return results;
  }, [
    safeIncome,
    safeExpense,
    safeBalance,
    safeSavingsRate,
    calculatedBalance,
    transactions,
  ]);

  return (
    <section
      aria-label="Financial insights"
      className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 ring-1 ring-violet-100">
            <Lightbulb size={21} strokeWidth={1.9} />
          </div>

          <div className="min-w-0">
            <h3 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              Financial Insights
            </h3>

            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Understand your money and spending habits
            </p>
          </div>
        </div>

        <div className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-violet-100 bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-700">
          <Sparkles size={13} />
          Smart insights
        </div>
      </div>

      {/* Insight cards */}
      <div className="grid min-w-0 grid-cols-1 gap-3 p-5 sm:grid-cols-2 sm:p-6">
        {insights.map((insight, index) => {
          const Icon = insight.icon;
          const style = toneStyles[insight.tone] || toneStyles.blue;

          return (
            <article
              key={`${insight.title}-${index}`}
              className={`group flex min-w-0 items-start gap-3.5 rounded-xl border bg-white p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm ${style.border}`}
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${style.icon}`}
              >
                <Icon size={19} strokeWidth={1.9} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`}
                  />

                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {style.label}
                  </span>
                </div>

                <h4 className="mt-2 break-words text-sm font-bold leading-5 text-slate-800">
                  {insight.title}
                </h4>

                <p className="mt-1.5 break-words text-[13px] leading-6 text-slate-500">
                  {insight.description}
                </p>
              </div>

              <ArrowUpRight
                size={15}
                className="mt-1 shrink-0 text-slate-300 transition-colors group-hover:text-violet-500"
                aria-hidden="true"
              />
            </article>
          );
        })}
      </div>

      {/* Footer */}
      <div className="flex items-start gap-2.5 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5 sm:px-6">
        <ShieldCheck
          size={15}
          className="mt-0.5 shrink-0 text-slate-400"
        />

        <p className="text-xs leading-5 text-slate-500">
          Insights are generated from your recorded financial data.
          They are informational suggestions, not financial advice.
        </p>
      </div>
    </section>
  );
}
