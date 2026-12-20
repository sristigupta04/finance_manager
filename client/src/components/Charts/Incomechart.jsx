
import { useId, useMemo } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  TrendingUp,
  Wallet,
  CalendarDays,
  ArrowUpRight,
  Activity,
} from "lucide-react";

const formatCurrency = (value) =>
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

function normalizeDate(value) {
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
        <span className="h-2 w-2 rounded-full bg-emerald-500" />
        <p className="text-xs font-semibold text-slate-600">
          {formatDay(item.date)}
        </p>
      </div>

      <p className="text-[11px] font-medium text-slate-400">
        Total income
      </p>

      <p className="mt-1 text-lg font-extrabold text-emerald-700">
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

      <div className="mt-6 flex h-[280px] items-center gap-2 px-3">
        <div className="h-2/3 w-full rounded-xl bg-emerald-50" />
      </div>
    </div>
  );
}

export default function IncomeChart({
  transactions = [],
  loading = false,
}) {
  const chartId = `income-gradient-${useId().replace(/:/g, "")}`;

  const chartData = useMemo(() => {
    const grouped = {};
    const source = Array.isArray(transactions) ? transactions : [];

    source.forEach((item) => {
      if (
        String(item?.type || "").toLowerCase() !== "income"
      ) {
        return;
      }

      const date = normalizeDate(
        item?.date || item?.createdAt || item?.created_at
      );

      const amount = Number(item?.amount);

      if (!date || !Number.isFinite(amount) || amount <= 0) {
        return;
      }

      grouped[date] = (grouped[date] || 0) + amount;
    });

    return Object.entries(grouped)
      .map(([date, amount]) => ({
        date,
        amount,
        day: formatDay(date),
      }))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-30);
  }, [transactions]);

  const {
    totalIncome,
    averageIncome,
    highestIncome,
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
      totalIncome: total,
      averageIncome: chartData.length ? total / chartData.length : 0,
      highestIncome: highest,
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
            <h2 className="text-base font-bold tracking-tight text-slate-900">
              Income Trend
            </h2>

            <TrendingUp size={16} className="text-emerald-500" />
          </div>

          <p className="mt-1 text-sm text-slate-500">
            Track your earnings and income patterns
          </p>
        </div>

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
          <Activity size={21} />
        </div>
      </div>

      {loading ? (
        <ChartSkeleton />
      ) : (
        <>
          {/* Summary Cards */}
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-emerald-700">
                  Total income
                </p>

                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/80 text-emerald-600">
                  <Wallet size={15} />
                </div>
              </div>

              <p className="mt-2 break-words text-lg font-extrabold tracking-tight text-emerald-800 sm:text-xl">
                {formatCurrency(totalIncome)}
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
                {formatCurrency(averageIncome)}
              </p>
            </div>
          </div>

          {/* Highest Income */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-white px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <ArrowUpRight size={17} />
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700">
                  Highest earning day
                </p>

                <p className="mt-0.5 text-[10px] text-slate-400">
                  Across displayed dates
                </p>
              </div>
            </div>

            <p className="text-sm font-extrabold text-emerald-700">
              {formatCurrency(highestIncome)}
            </p>
          </div>

          {!hasData ? (
            /* Empty State */
            <div className="flex min-h-[280px] flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-400">
                <TrendingUp size={26} />
              </div>

              <p className="mt-4 text-sm font-bold text-slate-800">
                No income transactions found
              </p>

              <p className="mt-1.5 max-w-[240px] text-xs leading-5 text-slate-500">
                Add an income transaction to see your earnings trend.
              </p>
            </div>
          ) : (
            <>
              {/* Chart Heading */}
              <div className="mt-6 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-slate-800">
                    Earnings overview
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Daily income activity
                  </p>
                </div>

                <span className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  {activeDays} active days
                </span>
              </div>

              {/* Chart */}
              <div className="mt-4 h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={chartData}
                    margin={{
                      top: 12,
                      right: 10,
                      left: -15,
                      bottom: 4,
                    }}
                  >
                    <defs>
                      <linearGradient
                        id={chartId}
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor="#10B981"
                          stopOpacity={0.2}
                        />
                        <stop
                          offset="100%"
                          stopColor="#10B981"
                          stopOpacity={0}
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
                      tickFormatter={formatCurrency}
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
                        stroke: "#A7F3D0",
                        strokeDasharray: "4 4",
                      }}
                    />

                    <Line
                      type="monotone"
                      dataKey="amount"
                      name="Income"
                      stroke="#059669"
                      strokeWidth={2.8}
                      dot={{
                        r: 3,
                        fill: "#059669",
                        stroke: "#FFFFFF",
                        strokeWidth: 2,
                      }}
                      activeDot={{
                        r: 6,
                        fill: "#059669",
                        stroke: "#FFFFFF",
                        strokeWidth: 2,
                      }}
                      animationDuration={700}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
