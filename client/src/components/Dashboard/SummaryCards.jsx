import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const cards = [
  {
    key: "balance",
    title: "Total Balance",
    icon: Wallet,
    color: "var(--color-deep-navy)",
    iconBg: "var(--color-card)",
    iconColor: "var(--color-on-card)",
    textColor: "var(--color-on-card)",
  },
  {
    key: "income",
    title: "Total Income",
    icon: TrendingUp,
    color: "var(--color-income)",
    iconBg: "rgba(34, 197, 139, 0.15)",
    iconColor: "var(--color-income)",
    textColor: "var(--color-on-card)",
  },
  {
    key: "expense",
    title: "Total Expenses",
    icon: TrendingDown,
    color: "var(--color-expenses)",
    iconBg: "rgba(241, 108, 117, 0.15)",
    iconColor: "var(--color-expenses)",
    textColor: "var(--color-on-card)",
  },
  {
    key: "savings",
    title: "Savings Rate",
    icon: PiggyBank,
    color: "var(--color-deep-navy)",
    iconBg: "var(--color-card)",
    iconColor: "var(--color-on-card)",
    textColor: "var(--color-on-card)",
  },
];

const getIconClass = (iconBg, iconColor) =>
  `flex h-11 w-11 items-center justify-center rounded-xl ${iconBg === "var(--color-card)"
    ? `bg-[var(--color-card)]`
    : `bg-[${iconBg}]`}
  ${iconColor !== undefined ? `text-[${iconColor}]` : ""}`;

const formatNumber = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

export default function SummaryCards({
  transactions = [],
  balance,
  income,
  expense,
  loading = false,
}) {
  const totals = transactions.reduce(
    (result, transaction) => {
      const amount = Number(transaction.amount);
      const type = String(transaction.type || "").toLowerCase();

      if (!Number.isFinite(amount) || amount < 0) return result;

      if (type === "income") result.income += amount;
      if (type === "expense") result.expense += amount;

      return result;
    },
    { income: 0, expense: 0 }
  );

  const totalIncome =
    income !== undefined && income !== null && Number.isFinite(Number(income))
      ? Number(income)
      : totals.income;

  const totalExpense =
    expense !== undefined && expense !== null && Number.isFinite(Number(expense))
      ? Number(expense)
      : totals.expense;

  const totalBalance =
    balance !== undefined && balance !== null && Number.isFinite(Number(balance))
      ? Number(balance)
      : totalIncome - totalExpense;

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
    balance: "Income minus expenses",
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
      className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        const value = values[card.key];

        const displayValue =
          card.key === "savings"
            ? `${value.toFixed(1)}%`
            : formatCurrency(value);

        const isNegative =
          (card.key === "savings" || card.key === "balance") && value < 0;

        const IconClass = getIconClass(card.iconBg, card.iconColor);

        return (
          <article
            key={card.key}
            className="group min-w-0 rounded-2xl border border-[var(--color-border-light)]/10 bg-[var(--color-card)] p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[var(--color-border-light)]/20 hover:shadow-sm sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[var(--color-on-card-subtle)]">
                  {card.title}
                </p>

                {loading ? (
                  <div className="mt-3 h-8 w-36 max-w-full animate-pulse rounded-lg bg-[var(--color-state-info)]" />
                ) : (
                  <p
                    className={`mt-3 break-words text-2xl font-bold tracking-tight sm:text-[27px] ${
                      isNegative ? "text-[var(--color-error)]" : `${card.textColor}`
                    }`}
                  >
                    {displayValue}
                  </p>
                )}
              </div>

              <div className={IconClass}>
                <Icon size={22} strokeWidth={1.9} />
              </div>
            </div>

            <div className="mt-4 flex items-center gap-1.5 border-t border-[var(--color-border-light)]/10 pt-3">
              {card.key === "income" && (
                <ArrowUpRight size={15} className="shrink-0 text-[var(--color-income)]" />
              )}

              {card.key === "expense" && (
                <ArrowDownRight size={15} className="shrink-0 text-[var(--color-expenses)]" />
              )}

              <p className="text-xs leading-5 text-[var(--color-on-card-subtle)]">
                {descriptions[card.key]}
              </p>
            </div>
          </article>
        );
      })}
    </section>
  );
}