
import { useMemo, useState } from "react";
import {
  BarChart3,
  ChartPie,
  TrendingUp,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";

const currency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(Number(amount)) ? Number(amount) : 0);

const getAmount = (transaction) => {
  const amount = Number(transaction?.amount);

  return Number.isFinite(amount) && amount > 0 ? amount : 0;
};

const getTransactionDate = (transaction) => {
  const value =
    transaction?.date ||
    transaction?.createdAt ||
    transaction?.created_at;

  if (!value) return null;

  if (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(year, month - 1, day);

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

const getCategoryName = (transaction) => {
  const category = transaction?.category;

  const name =
    typeof category === "object"
      ? category?.name
      : category;

  return typeof name === "string" && name.trim()
    ? name.trim()
    : "Uncategorized";
};

const categoryColors = [
  "bg-violet-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-blue-500",
  "bg-cyan-500",
];

function EmptyChart({
  icon: Icon,
  title,
  description,
}) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-8 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-violet-500 shadow-sm ring-1 ring-slate-100">
        <Icon size={23} />
      </div>

      <p className="mt-3 text-sm font-bold text-slate-800">
        {title}
      </p>

      <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
        {description}
      </p>
    </div>
  );
}

export default function SnapshotCharts({
  transactions = [],
}) {
  const [view, setView] = useState("monthly");

  const safeTransactions = Array.isArray(transactions)
    ? transactions
    : [];

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const validTransactions = useMemo(
    () =>
      safeTransactions.filter((transaction) => {
        const amount = Number(transaction?.amount);
        const type = String(transaction?.type || "").toLowerCase();

        return (
          Number.isFinite(amount) &&
          amount >= 0 &&
          (type === "income" || type === "expense")
        );
      }),
    [safeTransactions]
  );

  const monthlyData = useMemo(() => {
    const months = [];

    for (let offset = 5; offset >= 0; offset -= 1) {
      const date = new Date(currentYear, currentMonth - offset, 1);

      months.push({
        key: `${date.getFullYear()}-${date.getMonth()}`,
        label: date.toLocaleDateString("en-IN", {
          month: "short",
        }),
        fullLabel: date.toLocaleDateString("en-IN", {
          month: "long",
          year: "numeric",
        }),
        income: 0,
        expense: 0,
      });
    }

    const monthMap = new Map(
      months.map((month) => [month.key, month])
    );

    validTransactions.forEach((transaction) => {
      const date = getTransactionDate(transaction);

      if (!date) return;

      const key = `${date.getFullYear()}-${date.getMonth()}`;
      const month = monthMap.get(key);

      if (!month) return;

      const amount = getAmount(transaction);
      const type = String(transaction?.type || "").toLowerCase();

      if (type === "income") {
        month.income += amount;
      } else if (type === "expense") {
        month.expense += amount;
      }
    });

    return months;
  }, [validTransactions, currentMonth, currentYear]);

  const categories = useMemo(() => {
    const totals = new Map();

    validTransactions.forEach((transaction) => {
      if (
        String(transaction?.type || "").toLowerCase() !== "expense"
      ) {
        return;
      }

      const category = getCategoryName(transaction);
      const amount = getAmount(transaction);

      if (amount <= 0) return;

      totals.set(
        category,
        (totals.get(category) || 0) + amount
      );
    });

    return [...totals.entries()]
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 6);
  }, [validTransactions]);

  const hasMonthlyData = monthlyData.some(
    (month) => month.income > 0 || month.expense > 0
  );

  const maxMonthlyValue = Math.max(
    1,
    ...monthlyData.flatMap((month) => [
      month.income,
      month.expense,
    ])
  );

  const maxNetValue = Math.max(
    1,
    ...monthlyData.map((month) =>
      Math.abs(month.income - month.expense)
    )
  );

  const totalCategorySpend = categories.reduce(
    (sum, category) => sum + category.amount,
    0
  );

  const totalIncome = monthlyData.reduce(
    (sum, month) => sum + month.income,
    0
  );

  const totalExpense = monthlyData.reduce(
    (sum, month) => sum + month.expense,
    0
  );

  const netFlow = totalIncome - totalExpense;

  return (
    <section
      aria-label="Financial charts"
      className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-5"
    >
      {/* Money flow chart */}
      <article className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 xl:col-span-3">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <BarChart3 size={20} />
            </div>

            <div className="min-w-0">
              <h3 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                Money Flow
              </h3>

              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Income versus expenses over six months
              </p>
            </div>
          </div>

          <div
            className="flex w-fit rounded-xl bg-slate-100 p-1"
            role="group"
            aria-label="Chart view"
          >
            <button
              type="button"
              onClick={() => setView("monthly")}
              aria-pressed={view === "monthly"}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-all ${
                view === "monthly"
                  ? "bg-white text-violet-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Monthly
            </button>

            <button
              type="button"
              onClick={() => setView("net")}
              aria-pressed={view === "net"}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-all ${
                view === "net"
                  ? "bg-white text-violet-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Net Flow
            </button>
          </div>
        </div>

        {/* Summary */}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-emerald-50/70 p-3">
            <p className="text-xs font-medium text-emerald-700">
              Six-month income
            </p>

            <p className="mt-1 break-words text-base font-bold text-emerald-800">
              {currency(totalIncome)}
            </p>
          </div>

          <div className="rounded-xl bg-rose-50/70 p-3">
            <p className="text-xs font-medium text-rose-700">
              Six-month expenses
            </p>

            <p className="mt-1 break-words text-base font-bold text-rose-800">
              {currency(totalExpense)}
            </p>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
          {view === "monthly" ? (
            <>
              <span className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Income
              </span>

              <span className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                Expenses
              </span>
            </>
          ) : (
            <>
              <span className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Positive net flow
              </span>

              <span className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                Negative net flow
              </span>
            </>
          )}
        </div>

        {/* Chart */}
        {!hasMonthlyData ? (
          <div className="mt-5">
            <EmptyChart
              icon={BarChart3}
              title="No monthly data available"
              description="Add income or expense transactions to see your money flow."
            />
          </div>
        ) : (
          <div className="mt-6">
            <div className="grid min-w-0 grid-cols-6 gap-2 sm:gap-4">
              {monthlyData.map((month) => {
                const net = month.income - month.expense;

                const incomeHeight =
                  month.income > 0
                    ? Math.max(
                        3,
                        (month.income / maxMonthlyValue) * 100
                      )
                    : 2;

                const expenseHeight =
                  month.expense > 0
                    ? Math.max(
                        3,
                        (month.expense / maxMonthlyValue) * 100
                      )
                    : 2;

                const netHeight =
                  net !== 0
                    ? Math.max(
                        3,
                        (Math.abs(net) / maxNetValue) * 46
                      )
                    : 0;

                return (
                  <div key={month.key} className="min-w-0">
                    <div
                      className="relative flex h-40 items-end justify-center gap-1 overflow-hidden border-b border-slate-200 pb-0 sm:gap-2"
                      aria-label={`${month.fullLabel}: income ${currency(
                        month.income
                      )}, expenses ${currency(month.expense)}`}
                    >
                      {view === "monthly" ? (
                        <>
                          <div className="flex h-full w-3 max-w-[40%] items-end sm:w-5">
                            <div
                              title={`Income: ${currency(month.income)}`}
                              className="w-full rounded-t-md bg-emerald-500 transition-all duration-500"
                              style={{
                                height: `${incomeHeight}%`,
                                opacity: month.income > 0 ? 1 : 0.2,
                              }}
                            />
                          </div>

                          <div className="flex h-full w-3 max-w-[40%] items-end sm:w-5">
                            <div
                              title={`Expenses: ${currency(month.expense)}`}
                              className="w-full rounded-t-md bg-rose-500 transition-all duration-500"
                              style={{
                                height: `${expenseHeight}%`,
                                opacity: month.expense > 0 ? 1 : 0.2,
                              }}
                            />
                          </div>
                        </>
                      ) : (
                        <>
                          {/* Zero baseline */}
                          <div className="absolute left-0 right-0 top-1/2 border-t border-dashed border-slate-300" />

                          {/* Positive and negative bars */}
                          {net !== 0 && (
                            <div
                              title={`Net flow: ${currency(net)}`}
                              className={`absolute left-1/2 w-6 -translate-x-1/2 rounded-sm transition-all duration-500 sm:w-9 ${
                                net > 0
                                  ? "bottom-1/2 rounded-t-md bg-emerald-500"
                                  : "top-1/2 rounded-b-md bg-rose-500"
                              }`}
                              style={{
                                height: `${netHeight}%`,
                              }}
                            />
                          )}

                          {net === 0 && (
                            <div className="absolute left-1/2 top-1/2 h-1 w-5 -translate-x-1/2 rounded-full bg-slate-300" />
                          )}
                        </>
                      )}
                    </div>

                    <p className="mt-3 truncate text-center text-xs font-semibold text-slate-500">
                      {month.label}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Net flow summary */}
        {hasMonthlyData && (
          <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-3">
            <div className="flex min-w-0 items-center gap-2">
              {netFlow >= 0 ? (
                <ArrowUpRight
                  size={17}
                  className="shrink-0 text-emerald-600"
                />
              ) : (
                <ArrowDownRight
                  size={17}
                  className="shrink-0 text-rose-600"
                />
              )}

              <span className="text-xs font-semibold text-slate-500">
                Six-month net flow
              </span>
            </div>

            <span
              className={`shrink-0 text-sm font-extrabold tabular-nums ${
                netFlow >= 0
                  ? "text-emerald-700"
                  : "text-rose-600"
              }`}
            >
              {currency(netFlow)}
            </span>
          </div>
        )}

        <div className="mt-4 flex items-center gap-2 text-xs leading-5 text-slate-400">
          <TrendingUp size={14} className="shrink-0" />
          Based on recorded transactions from the last six months.
        </div>
      </article>

      {/* Spending breakdown */}
      <article className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 xl:col-span-2">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
            <ChartPie size={20} />
          </div>

          <div className="min-w-0">
            <h3 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              Spending Breakdown
            </h3>

            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Expense categories across recorded transactions
            </p>
          </div>
        </div>

        {categories.length === 0 ? (
          <div className="mt-6">
            <EmptyChart
              icon={Wallet}
              title="No expense data yet"
              description="Add categorized expenses to see your spending breakdown."
            />
          </div>
        ) : (
          <>
            <div className="mt-6 rounded-xl bg-violet-50/60 p-4">
              <p className="text-xs font-semibold text-violet-700">
                Top 6 category spending
              </p>

              <p className="mt-1 break-words text-2xl font-extrabold tracking-tight text-slate-900">
                {currency(totalCategorySpend)}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Sum of the six largest categories
              </p>
            </div>

            <div className="mt-6 space-y-5">
              {categories.map((category, index) => {
                const percentage =
                  totalCategorySpend > 0
                    ? (category.amount / totalCategorySpend) * 100
                    : 0;

                return (
                  <div key={category.name} className="min-w-0">
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                            categoryColors[index]
                          }`}
                        />

                        <span className="truncate text-sm font-semibold text-slate-700">
                          {category.name}
                        </span>
                      </div>

                      <span className="shrink-0 text-sm font-bold text-slate-900">
                        {currency(category.amount)}
                      </span>
                    </div>

                    <div
                      className="h-2 overflow-hidden rounded-full bg-slate-100"
                      role="progressbar"
                      aria-label={`${category.name} spending`}
                      aria-valuenow={Number(percentage.toFixed(1))}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          categoryColors[index]
                        }`}
                        style={{
                          width: `${percentage}%`,
                        }}
                      />
                    </div>

                    <p className="mt-1.5 text-right text-[11px] font-medium text-slate-400">
                      {percentage.toFixed(1)}% of top categories
                    </p>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </article>
    </section>
  );
}
