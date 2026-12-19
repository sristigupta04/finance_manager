
import {
  ArrowDownRight,
  ArrowUpRight,
  Wallet,
  PiggyBank,
  TrendingUp,
  TrendingDown,
} from "lucide-react";

const currency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(Number(amount)) ? Number(amount) : 0);

const getValidNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

function SummaryCard({
  title,
  value,
  description,
  icon: Icon,
  tone = "violet",
}) {
  const toneStyles = {
    income: {
      icon: "bg-emerald-50 text-emerald-600 ring-emerald-100",
      accent: "bg-emerald-500",
      value: "text-emerald-700",
    },
    expense: {
      icon: "bg-rose-50 text-rose-600 ring-rose-100",
      accent: "bg-rose-500",
      value: "text-slate-900",
    },
    balance: {
      icon: "bg-violet-50 text-violet-600 ring-violet-100",
      accent: "bg-violet-500",
      value: "text-slate-900",
    },
    savings: {
      icon: "bg-amber-50 text-amber-600 ring-amber-100",
      accent: "bg-amber-500",
      value: "text-slate-900",
    },
    negative: {
      icon: "bg-rose-50 text-rose-600 ring-rose-100",
      accent: "bg-rose-500",
      value: "text-rose-600",
    },
  };

  const colors = toneStyles[tone] || toneStyles.balance;

  return (
    <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-md sm:p-5">
      {/* Accent */}
      <div
        className={`absolute left-0 right-0 top-0 h-[3px] ${colors.accent}`}
      />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-slate-500">
            {title}
          </p>

          <p
            className={`mt-3 break-words text-2xl font-extrabold tracking-tight tabular-nums sm:text-[26px] ${colors.value}`}
          >
            {value}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 transition-transform duration-200 group-hover:scale-105 ${colors.icon}`}
        >
          <Icon size={21} strokeWidth={1.9} />
        </div>
      </div>

      <div className="mt-5 flex items-start gap-2 border-t border-slate-100 pt-3.5">
        <span
          className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${colors.accent}`}
        />

        <p className="min-w-0 text-xs leading-5 text-slate-500">
          {description}
        </p>
      </div>
    </article>
  );
}

export default function SnapshotCards({
  income = 0,
  expense = 0,
  balance = 0,
  savingsRate = 0,
}) {
  const safeIncome = getValidNumber(income);
  const safeExpense = getValidNumber(expense);
  const safeBalance = getValidNumber(balance);
  const safeSavingsRate = getValidNumber(savingsRate);

  const positiveBalance = safeBalance >= 0;

  const savingsDescription =
    safeIncome > 0
      ? safeBalance >= 0
        ? `${safeSavingsRate.toFixed(1)}% of this month's income remains after expenses.`
        : "Your expenses exceed your recorded income this month."
      : "Add income transactions to calculate your savings rate.";

  let savingsTone = "savings";

  if (safeIncome > 0 && safeSavingsRate >= 20) {
    savingsTone = "income";
  } else if (safeSavingsRate < 0) {
    savingsTone = "negative";
  }

  const SavingsIcon =
    safeSavingsRate >= 20
      ? TrendingUp
      : safeSavingsRate < 0
        ? TrendingDown
        : PiggyBank;

  return (
    <section
      aria-label="Monthly financial summary"
      className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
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
        tone={positiveBalance ? "balance" : "negative"}
      />

      <SummaryCard
        title="Savings Rate"
        value={`${safeSavingsRate.toFixed(1)}%`}
        description={savingsDescription}
        icon={SavingsIcon}
        tone={savingsTone}
      />
    </section>
  );
}
