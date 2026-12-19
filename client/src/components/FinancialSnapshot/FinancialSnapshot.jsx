
import { useMemo } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  Sparkles,
} from "lucide-react";

import { useExpense } from "../../context/expenseContext";
import SnapshotCards from "./SnapshotCards";
import SnapshotCharts from "./SnapshotCharts";
import FinancialInsights from "./FinancialInsights";

const getTransactionDate = (transaction) => {
  const value =
    transaction?.date ||
    transaction?.createdAt ||
    transaction?.created_at;

  if (!value) return null;

  // Handle date-only values without timezone shifting.
  if (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    const [year, month, day] = value.split("-").map(Number);

    const date = new Date(year, month - 1, day);

    // Reject invalid calendar dates such as February 31.
    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }

    return date;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
};

const calculateTotals = (items) =>
  items.reduce(
    (totals, transaction) => {
      const amount = Number(transaction?.amount);
      const type = String(transaction?.type || "").toLowerCase();

      if (!Number.isFinite(amount) || amount < 0) {
        return totals;
      }

      if (type === "income") {
        totals.income += amount;
      } else if (type === "expense") {
        totals.expense += amount;
      }

      return totals;
    },
    { income: 0, expense: 0 }
  );

const formatMonth = (date) =>
  new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
  }).format(date);

function SnapshotSkeleton() {
  return (
    <section
      aria-label="Loading financial snapshot"
      aria-busy="true"
      className="min-w-0 space-y-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7"
    >
      <div className="animate-pulse space-y-3">
        <div className="h-3.5 w-36 rounded-lg bg-slate-100" />
        <div className="h-8 w-56 max-w-full rounded-lg bg-slate-100" />
        <div className="h-4 w-64 max-w-full rounded-lg bg-slate-100" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-32 animate-pulse rounded-2xl border border-slate-100 bg-slate-50"
          />
        ))}
      </div>

      <div className="h-64 animate-pulse rounded-2xl border border-slate-100 bg-slate-50" />

      <div className="h-48 animate-pulse rounded-2xl border border-slate-100 bg-slate-50" />
    </section>
  );
}

export default function FinancialSnapshot() {
  const expenseContext = useExpense();

  const transactions = Array.isArray(expenseContext?.transactions)
    ? expenseContext.transactions
    : [];

  const loading = Boolean(expenseContext?.loading);

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const monthLabel = formatMonth(now);

  const snapshot = useMemo(() => {
    const validTransactions = transactions.filter((transaction) => {
      const amount = Number(transaction?.amount);
      const type = String(transaction?.type || "").toLowerCase();

      return (
        Number.isFinite(amount) &&
        amount >= 0 &&
        (type === "income" || type === "expense")
      );
    });

    const monthlyTransactions = validTransactions.filter(
      (transaction) => {
        const date = getTransactionDate(transaction);

        return (
          date !== null &&
          date.getMonth() === currentMonth &&
          date.getFullYear() === currentYear
        );
      }
    );

    const allTotals = calculateTotals(validTransactions);
    const monthTotals = calculateTotals(monthlyTransactions);

    const balance = monthTotals.income - monthTotals.expense;

    const savingsRate =
      monthTotals.income > 0
        ? (balance / monthTotals.income) * 100
        : 0;

    return {
      income: monthTotals.income,
      expense: monthTotals.expense,
      balance,
      savingsRate,
      allIncome: allTotals.income,
      allExpense: allTotals.expense,
      monthlyTransactions,
      transactions: validTransactions,
    };
  }, [transactions, currentMonth, currentYear]);

  if (loading) {
    return <SnapshotSkeleton />;
  }

  return (
    <section
      aria-label="Financial snapshot"
      className="min-w-0 space-y-6 text-slate-900"
    >
      {/* Snapshot heading */}
      <header className="flex min-w-0 flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-[0.12em] text-violet-600 sm:text-sm">
            <Sparkles size={16} />
            YOUR MONEY, AT A GLANCE
          </div>

          <h2 className="break-words text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Financial Snapshot
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Understand your financial health for {monthLabel}.
          </p>
        </div>

        <div className="inline-flex w-fit max-w-full items-center gap-2 rounded-xl border border-violet-100 bg-violet-50 px-3.5 py-2.5 text-sm font-semibold text-violet-700">
          <CalendarDays size={17} className="shrink-0" />
          <span className="truncate">{monthLabel}</span>
        </div>
      </header>

      {/* Monthly summary */}
      <div className="min-w-0">
        <SnapshotCards
          income={snapshot.income}
          expense={snapshot.expense}
          balance={snapshot.balance}
          savingsRate={snapshot.savingsRate}
        />
      </div>

      {/* Financial charts */}
      <div className="min-w-0">
        <SnapshotCharts
          transactions={snapshot.transactions}
        />
      </div>

      {/* Financial insights */}
      <div className="min-w-0">
        <FinancialInsights
          income={snapshot.income}
          expense={snapshot.expense}
          balance={snapshot.balance}
          savingsRate={snapshot.savingsRate}
          transactions={snapshot.monthlyTransactions}
        />
      </div>

      {/* Footer */}
      <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-violet-100 bg-gradient-to-r from-violet-50 to-white p-4 sm:p-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-violet-600 shadow-sm ring-1 ring-violet-100">
          <ArrowUpRight size={19} />
        </div>

        <div className="min-w-0">
          <p className="font-bold text-slate-800">
            Small steps create financial progress
          </p>

          <p className="mt-1 text-sm leading-6 text-slate-500">
            Review your spending regularly and use your transaction
            history to make more informed financial decisions.
          </p>
        </div>
      </div>
    </section>
  );
}
