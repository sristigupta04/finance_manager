
import { useMemo } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import {
  CalendarRange,
  TrendingUp,
  TrendingDown,
  Wallet,
  PiggyBank,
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

function getMonthKey(value) {
  if (!value) return null;

  if (typeof value === "string") {
    const monthOnly = value.match(/^(\d{4})-(\d{2})$/);

    if (monthOnly) {
      const month = Number(monthOnly[2]);

      return month >= 1 && month <= 12 ? value : null;
    }

    const dateOnly = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

    if (dateOnly) {
      const [, year, month, day] = dateOnly;
      const monthNumber = Number(month);
      const dayNumber = Number(day);

      const parsed = new Date(
        Number(year),
        monthNumber - 1,
        dayNumber
      );

      if (
        monthNumber < 1 ||
        monthNumber > 12 ||
        dayNumber < 1 ||
        parsed.getFullYear() !== Number(year) ||
        parsed.getMonth() !== monthNumber - 1 ||
        parsed.getDate() !== dayNumber
      ) {
        return null;
      }

      return `${year}-${month}`;
    }
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return null;

  return `${date.getFullYear()}-${String(
    date.getMonth() + 1
  ).padStart(2, "0")}`;
}

function formatMonth(monthKey) {
  const [year, month] = monthKey.split("-").map(Number);

  return new Date(year, month - 1, 1).toLocaleDateString("en-IN", {
    month: "short",
    year: "2-digit",
  });
}

function normalizeAmount(value) {
  const amount = Number(value);

  return Number.isFinite(amount) && amount > 0 ? amount : 0;
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;

  const item = payload[0]?.payload;

  if (!item) return null;

  return (
    <div className="min-w-[190px] rounded-xl border border-slate-100 bg-white p-3.5 shadow-xl">
      <p className="mb-3 text-xs font-bold text-slate-700">
        {formatMonth(item.monthKey)}
      </p>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-xs text-slate-500">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Income
          </span>

          <span className="text-xs font-bold text-emerald-700">
            {fullCurrency(item.income)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-xs text-slate-500">
            <span className="h-2 w-2 rounded-full bg-violet-500" />
            Expenses
          </span>

          <span className="text-xs font-bold text-violet-700">
            {fullCurrency(item.expense)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-2">
          <span className="text-xs font-semibold text-slate-600">
            Net savings
          </span>

          <span
            className={`text-xs font-extrabold ${
              item.savings >= 0
                ? "text-emerald-700"
                : "text-red-600"
            }`}
          >
            {item.savings < 0 ? "-" : "+"}
            {fullCurrency(Math.abs(item.savings))}
          </span>
        </div>
      </div>
    </div>
  );
};

function ChartSkeleton() {
  return (
    <div className="mt-5 animate-pulse">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="h-[76px] rounded-xl bg-slate-100" />
        <div className="h-[76px] rounded-xl bg-slate-100" />
        <div className="h-[76px] rounded-xl bg-slate-100" />
      </div>

      <div className="mt-6 flex h-[300px] items-end justify-around gap-3 px-5 pb-8">
        {[55, 80, 45, 90, 65, 75].map((height, index) => (
          <div
            key={index}
            className="flex flex-1 items-end justify-center gap-1"
          >
            <div
              className="w-4 rounded-t-md bg-emerald-100"
              style={{ height: `${height}%` }}
            />
            <div
              className="w-4 rounded-t-md bg-violet-100"
              style={{ height: `${height * 0.7}%` }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function MonthlyChart({
  transactions = [],
  data,
  loading = false,
}) {
  const chartData = useMemo(() => {
    const grouped = {};

    // Pre-aggregated data:
    // [{ month: "2026-01", income: 30000, expense: 12000 }]
    if (Array.isArray(data)) {
      data.forEach((item) => {
        const monthKey = getMonthKey(item?.month || item?.date);

        if (!monthKey) return;

        if (!grouped[monthKey]) {
          grouped[monthKey] = {
            monthKey,
            income: 0,
            expense: 0,
          };
        }

        grouped[monthKey].income += normalizeAmount(item?.income);
        grouped[monthKey].expense += normalizeAmount(item?.expense);
      });
    } else {
      const source = Array.isArray(transactions) ? transactions : [];

      source.forEach((item) => {
        const type = String(item?.type || "").toLowerCase();

        if (type !== "income" && type !== "expense") return;

        const monthKey = getMonthKey(
          item?.date || item?.createdAt || item?.created_at
        );

        if (!monthKey) return;

        if (!grouped[monthKey]) {
          grouped[monthKey] = {
            monthKey,
            income: 0,
            expense: 0,
          };
        }

        const amount = normalizeAmount(item?.amount);

        if (type === "income") {
          grouped[monthKey].income += amount;
        } else {
          grouped[monthKey].expense += amount;
        }
      });
    }

    return Object.values(grouped)
      .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
      .slice(-6)
      .map((item) => ({
        ...item,
        month: formatMonth(item.monthKey),
        savings: item.income - item.expense,
      }));
  }, [transactions, data]);

  const {
    totalIncome,
    totalExpense,
    netSavings,
    hasData,
    activeMonths,
  } = useMemo(() => {
    const income = chartData.reduce(
      (sum, item) => sum + item.income,
      0
    );

    const expense = chartData.reduce(
      (sum, item) => sum + item.expense,
      0
    );

    return {
      totalIncome: income,
      totalExpense: expense,
      netSavings: income - expense,
      hasData: income > 0 || expense > 0,
      activeMonths: chartData.length,
    };
  }, [chartData]);

  return (
    <section className="h-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-300 hover:shadow-md sm:p-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold tracking-tight text-slate-900">
              Monthly Overview
            </h2>

            <Activity size={16} className="text-violet-500" />
          </div>

          <p className="mt-1 text-sm text-slate-500">
            Compare your monthly income and spending
          </p>
        </div>

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 ring-1 ring-violet-100">
          <CalendarRange size={21} />
        </div>
      </div>

      {loading ? (
        <ChartSkeleton />
      ) : (
        <>
          {/* Summary Cards */}
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-emerald-700">
                  Total income
                </p>

                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/80 text-emerald-600">
                  <TrendingUp size={15} />
                </div>
              </div>

              <p className="mt-2 break-words text-lg font-extrabold text-emerald-800">
                {formatCurrency(totalIncome)}
              </p>
            </div>

            <div className="rounded-xl border border-violet-100 bg-violet-50/70 p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-violet-700">
                  Total expenses
                </p>

                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/80 text-violet-600">
                  <TrendingDown size={15} />
                </div>
              </div>

              <p className="mt-2 break-words text-lg font-extrabold text-violet-800">
                {formatCurrency(totalExpense)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-600">
                  Net savings
                </p>

                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-slate-500">
                  <PiggyBank size={15} />
                </div>
              </div>

              <p
                className={`mt-2 break-words text-lg font-extrabold ${
                  netSavings >= 0
                    ? "text-emerald-700"
                    : "text-red-600"
                }`}
              >
                {netSavings < 0 ? "-" : ""}
                {formatCurrency(Math.abs(netSavings))}
              </p>
            </div>
          </div>

          {!hasData ? (
            /* Empty State */
            <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-400">
                <CalendarRange size={26} />
              </div>

              <p className="mt-4 text-sm font-bold text-slate-800">
                No monthly data available
              </p>

              <p className="mt-1.5 max-w-[250px] text-xs leading-5 text-slate-500">
                Add income and expense transactions to compare your monthly finances.
              </p>
            </div>
          ) : (
            <>
              {/* Chart Heading */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-slate-800">
                    Financial performance
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Income versus expenses
                  </p>
                </div>

                <span className="rounded-lg bg-violet-50 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-violet-600">
                  {activeMonths} active months
                </span>
              </div>

              {/* Chart */}
              <div className="mt-4 h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    margin={{
                      top: 12,
                      right: 8,
                      left: -15,
                      bottom: 4,
                    }}
                    barGap={5}
                    barCategoryGap="24%"
                  >
                    <CartesianGrid
                      stroke="#EAEAF1"
                      strokeDasharray="4 5"
                      vertical={false}
                    />

                    <XAxis
                      dataKey="month"
                      tick={{
                        fill: "#94A3B8",
                        fontSize: 10,
                      }}
                      axisLine={false}
                      tickLine={false}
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
                        fill: "#F5F3FF",
                        radius: 6,
                      }}
                    />

                    <Legend
                      verticalAlign="bottom"
                      align="center"
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{
                        fontSize: 11,
                        color: "#64748B",
                        paddingTop: 17,
                      }}
                    />

                    <Bar
                      dataKey="income"
                      name="Income"
                      fill="#10B981"
                      radius={[5, 5, 0, 0]}
                      maxBarSize={30}
                      animationDuration={700}
                    />

                    <Bar
                      dataKey="expense"
                      name="Expenses"
                      fill="#7C3AED"
                      radius={[5, 5, 0, 0]}
                      maxBarSize={30}
                      animationDuration={700}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
