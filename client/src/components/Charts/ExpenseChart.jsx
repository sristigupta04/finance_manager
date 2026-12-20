
import { useId, useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  TrendingDown,
  Wallet,
  CalendarDays,
  ArrowUpRight,
  Activity,
} from "lucide-react";

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(Number(value) || 0);

const fullCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

function getDateKey(value) {
  if (!value) return null;

  if (typeof value === "string") {
    const dateOnly = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

    if (dateOnly) {
      const [, year, month, day] = dateOnly;

      const parsed = new Date(
        Number(year),
        Number(month) - 1,
        Number(day)
      );

      if (
        parsed.getFullYear() !== Number(year) ||
        parsed.getMonth() !== Number(month) - 1 ||
        parsed.getDate() !== Number(day)
      ) {
        return null;
      }

      return value;
    }
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return null;

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDay(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;

  const item = payload[0]?.payload;

  if (!item) return null;

  return (
    <div className="min-w-[175px] rounded-xl border border-slate-100 bg-white p-3.5 shadow-xl">
      <div className="mb-3 flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-violet-500" />
        <p className="text-xs font-semibold text-slate-600">
          {formatDay(item.date)}
        </p>
      </div>

      <p className="text-[11px] font-medium text-slate-400">
        Total expenses
      </p>

      <p className="mt-1 text-lg font-extrabold text-slate-900">
        {fullCurrency(item.amount)}
      </p>
    </div>
  );
};

function ChartSkeleton() {
  return (
    <div className="mt-5 animate-pulse">
      <div className="grid grid-cols-2 gap-3">
        <div className="h-[76px] rounded-xl bg-slate-100" />
        <div className="h-[76px] rounded-xl bg-slate-100" />
      </div>

      <div className="mt-6 flex h-[280px] items-end gap-2 px-3 pb-8">
        {[35, 55, 42, 75, 48, 90, 60, 80, 52, 68].map(
          (height, index) => (
            <div
              key={index}
              className="flex-1 rounded-t-md bg-violet-100"
              style={{ height: `${height}%` }}
            />
          )
        )}
      </div>
    </div>
  );
}

export default function ExpenseChart({
  transactions = [],
  data,
  loading = false,
}) {
  const gradientId = `expense-gradient-${useId().replace(/:/g, "")}`;

  const chartData = useMemo(() => {
    const grouped = {};

    // Pre-aggregated data: [{ date, amount }] or [{ date, expense }]
    if (Array.isArray(data)) {
      data.forEach((item) => {
        const date = getDateKey(item?.date);
        const amount = Number(item?.amount ?? item?.expense);

        if (!date || !Number.isFinite(amount) || amount <= 0) {
          return;
        }

        grouped[date] = (grouped[date] || 0) + amount;
      });
    } else {
      const source = Array.isArray(transactions) ? transactions : [];

      source.forEach((transaction) => {
        if (
          String(transaction?.type || "").toLowerCase() !== "expense"
        ) {
          return;
        }

        const date = getDateKey(
          transaction?.date ||
            transaction?.createdAt ||
            transaction?.created_at
        );

        const amount = Number(transaction?.amount);

        if (!date || !Number.isFinite(amount) || amount <= 0) {
          return;
        }

        grouped[date] = (grouped[date] || 0) + amount;
      });
    }

    return Object.entries(grouped)
      .map(([date, amount]) => ({
        date,
        amount,
        day: formatDay(date),
      }))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-30);
  }, [transactions, data]);

  const {
    totalExpense,
    averageExpense,
    highestExpense,
    activeDays,
    hasData,
  } = useMemo(() => {
    const total = chartData.reduce(
      (sum, item) => sum + item.amount,
      0
    );

    const highest = chartData.reduce(
      (max, item) => Math.max(max, item.amount),
      0
    );

    return {
      totalExpense: total,
      averageExpense: chartData.length ? total / chartData.length : 0,
      highestExpense: highest,
      activeDays: chartData.length,
      hasData: total > 0,
    };
  }, [chartData]);

  return (
    <section className="h-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-300 hover:shadow-md sm:p-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold tracking-tight text-slate-900">
              Expense Overview
            </h3>

            <TrendingDown size={16} className="text-violet-500" />
          </div>

          <p className="mt-1 text-sm text-slate-500">
            Understand your spending patterns over time
          </p>
        </div>

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 ring-1 ring-violet-100">
          <Activity size={21} />
        </div>
      </div>

      {loading ? (
        <ChartSkeleton />
      ) : (
        <>
          {/* Summary */}
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-violet-100 bg-violet-50/70 p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-violet-700">
                  Total expenses
                </p>

                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/80 text-violet-600">
                  <Wallet size={15} />
                </div>
              </div>

              <p className="mt-2 break-words text-lg font-extrabold tracking-tight text-violet-900 sm:text-xl">
                {currency(totalExpense)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-600">
                  Average per active day
                </p>

                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-slate-500">
                  <CalendarDays size={15} />
                </div>
              </div>

              <p className="mt-2 break-words text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                {currency(averageExpense)}
              </p>
            </div>
          </div>

          {/* Highest expense */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-white px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                <ArrowUpRight size={17} />
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700">
                  Highest spending day
                </p>
                <p className="mt-0.5 text-[10px] text-slate-400">
                  Across displayed dates
                </p>
              </div>
            </div>

            <p className="text-sm font-extrabold text-slate-900">
              {currency(highestExpense)}
            </p>
          </div>

          {!hasData ? (
            /* Empty state */
            <div className="flex min-h-[280px] flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-400">
                <TrendingDown size={26} />
              </div>

              <p className="mt-4 text-sm font-bold text-slate-800">
                No expenses to display
              </p>

              <p className="mt-1.5 max-w-[240px] text-xs leading-5 text-slate-500">
                Your spending trend will appear here once you add expense transactions.
              </p>
            </div>
          ) : (
            <>
              {/* Chart heading */}
              <div className="mt-6 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-slate-800">
                    Spending trend
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Daily expense activity
                  </p>
                </div>

                <span className="rounded-lg bg-violet-50 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-violet-600">
                  {activeDays} active days
                </span>
              </div>

              {/* Area Chart */}
              <div className="mt-4 h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={chartData}
                    margin={{
                      top: 12,
                      right: 8,
                      left: -15,
                      bottom: 4,
                    }}
                  >
                    <defs>
                      <linearGradient
                        id={gradientId}
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor="#7C3AED"
                          stopOpacity={0.24}
                        />
                        <stop
                          offset="95%"
                          stopColor="#7C3AED"
                          stopOpacity={0.01}
                        />
                      </linearGradient>
                    </defs>

                    <CartesianGrid
                      stroke="#EAEAF1"
                      strokeDasharray="4 5"
                      vertical={false}
                    />

                    <XAxis
                      dataKey="day"
                      tick={{
                        fill: "#94A3B8",
                        fontSize: 10,
                      }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={20}
                      dy={10}
                    />

                    <YAxis
                      tickFormatter={currency}
                      tick={{
                        fill: "#94A3B8",
                        fontSize: 10,
                      }}
                      axisLine={false}
                      tickLine={false}
                      width={58}
                      allowDecimals={false}
                    />

                    <Tooltip
                      content={<CustomTooltip />}
                      cursor={{
                        stroke: "#C4B5FD",
                        strokeDasharray: "4 4",
                      }}
                    />

                    <Area
                      type="monotone"
                      dataKey="amount"
                      name="Expenses"
                      stroke="#7C3AED"
                      strokeWidth={2.5}
                      fill={`url(#${gradientId})`}
                      activeDot={{
                        r: 5,
                        fill: "#7C3AED",
                        stroke: "#FFFFFF",
                        strokeWidth: 2,
                      }}
                      dot={false}
                      animationDuration={700}
                      connectNulls
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
