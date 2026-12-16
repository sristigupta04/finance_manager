import {
  ArrowDownRight,
  ArrowUpRight,
  Wallet,
  PiggyBank,
  TrendingUp,
} from "lucide-react";

const currency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

function SummaryCard({
  title,
  value,
  description,
  icon: Icon,
  tone,
}) {
  // Design token colors based on tone
  const toneColors = {
    income: {
      bg: "rgba(34, 197, 139, 0.15)",
      text: "var(--color-income)",
      ring: "rgba(34, 197, 139, 0.3)",
    },
    expense: {
      bg: "rgba(241, 108, 117, 0.15)",
      text: "var(--color-expenses)",
      ring: "rgba(248, 113, 113, 0.3)",
    },
    balance: {
      bg: "var(--color-card)",
      text: "var(--color-on-card)",
      ring: "rgba(255, 255, 255, 0.2)",
    },
    savings: {
      bg: "rgba(34, 197, 139, 0.15)",
      text: "var(--color-income)",
      ring: "rgba(34, 197, 139, 0.3)",
    },
  };

  const colors = toneColors[tone] || toneColors.balance;

  return (
    <article
      className={`group min-w-0 rounded-2xl border border-[var(--color-border-light)]/10 bg-[var(--color-card)] p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-[var(--color-border-light)]/20 hover:shadow-sm sm:p-6`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-[var(--color-on-card-subtle)]">
            {title}
          </p>

          <p className="mt-3 break-words text-2xl font-bold tracking-tight text-[var(--color-on-card)] sm:text-3xl">
            {value}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 transition-transform duration-200 group-hover:scale-105 ${
            colors.ring
          }`}
        >
          <Icon size={21} />
        </div>
      </div>

      <p className="mt-4 text-xs leading-5 text-[var(--color-on-card-subtle)]">
        {description}
      </p>
    </article>
  );
}

export default function SnapshotCards({
  income = 0,
  expense = 0,
  balance = 0,
  savingsRate = 0,
}) {
  const safeIncome = Number(income) || 0;
  const safeExpense = Number(expense) || 0;
  const safeBalance = Number(balance) || 0;
  const safeSavingsRate = Number(savingsRate) || 0;

  const positiveBalance = safeBalance >= 0;

  const savingsDescription =
    safeIncome > 0
      ? safeBalance >= 0
        ? `${safeSavingsRate.toFixed(1)}% of this month's income remains after expenses.`
        : "Your expenses exceed your recorded income this month."
      : "Add income transactions to calculate your savings rate.";

  // Determine savings tone based on savings rate
  let savingsTone = "balance";
  if (safeIncome <= 0) savingsTone = "savings";
  else if (safeSavingsRate >= 20) savingsTone = "income";
  else if (safeSavingsRate >= 0) savingsTone = "savings";
  else savingsTone = "expense";

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <SummaryCard
        title="Total Income"
        value={currency(safeIncome)}
        description="Income recorded this month"
        icon={ArrowDownRight}
        tone="income"
      />

      <SummaryCard
        title="Total Expenses"
        value={currency(safeExpense)}
        description="Spending recorded this month"
        icon={ArrowUpRight}
        tone="expense"
      />

      <SummaryCard
        title="Net Balance"
        value={currency(safeBalance)}
        description={
          positiveBalance
            ? "Income minus expenses this month"
            : "Expenses are higher than income this month"
        }
        icon={Wallet}
        tone={positiveBalance ? "balance" : "expense"}
      />

      <SummaryCard
        title="Savings Rate"
        value={`${safeSavingsRate.toFixed(1)}%`}
        description={savingsDescription}
        icon={safeSavingsRate >= 20 ? TrendingUp : PiggyBank}
        tone={savingsTone}
      />
    </div>
  );
}