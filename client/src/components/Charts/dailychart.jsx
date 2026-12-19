
import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CalendarDays,
  TrendingUp,
  TrendingDown,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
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

// Date-only strings ko local timezone shift se bachata hai.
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

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) return null;

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDay(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;

  const income = Number(payload[0]?.payload?.income) || 0;
  const expense = Number(payload[0]?.payload?.expense) || 0;
  const net = income - expense;

  return (
    <div className="min-w-[180px] rounded-xl border border-slate-100 bg-white p-3.5 shadow-xl">
      <p className="mb-3 text-xs font-bold text-slate-700">
        {label}
      </p>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-xs text-slate-500">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Income
          </span>
          <span className="text-xs font-bold text-emerald-700">
            {fullCurrency(income)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-xs text-slate-500">
            <span className="h-2 w-2 rounded-full bg-violet-500" />
            Expense
          </span>
          <span className="text-xs font-bold text-violet-700">
            {fullCurrency(expense)}
          </span>
        </div>
      </div>

      <div className="mt-3 border-t border-slate-100 pt-2.5">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-slate-500">
            Net cash flow
          </span>
          <span
            className={`text-xs font-bold ${
              net >= 0 ? "text-emerald-700" : "text-red-600"
            }`}
          >
            {net >= 0 ? "+" : "-"}
            {fullCurrency(Math.abs(net))}
          </span>
        </div>
      </div>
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

      <div className="mt-6 flex h-[260px] items-end justify-around gap-3 px-5 pb-8">
        {[45, 70, 35, 85, 55, 95, 65].map((height, index) => (
          <div
            key={index}
            className="flex flex-1 items-end justify-center gap-1"
          >
            <div
              className="w-3 rounded-t-md bg-emerald-100"
              style={{ height: `${height}%` }}
            />
            <div
              className="w-3 rounded-t-md bg-violet-100"
              style={{ height: `${height * 0.7}%` }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DailyChart({
  transactions = [],
  data,
  loading = false,
}) {
  const chartData = useMemo(() => {
    const source = Array.isArray(data)
      ? data
      : Array.isArray(transactions)
        ? transactions
        : [];

    const grouped = source.reduce((result, item) => {
      const dateKey = getDateKey(
        item?.date || item?.createdAt || item?.created_at
      );

      if (!dateKey) return result;

      const amount = Number(item?.amount);
      const type = String(item?.type || "").toLowerCase();

      if (!Number.isFinite(amount) || amount <= 0) {
        return result;
      }

      if (type !== "income" && type !== "expense") {
        return result;
      }

      if (!result[dateKey]) {
        result[dateKey] = {
          date: dateKey,
          income: 0,
          expense: 0,
        };
      }

      if (type === "income") {
        result[dateKey].income += amount;
      } else {
        result[dateKey].expense += amount;
      }

      return result;
    }, {});

    return Object.values(grouped)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-7)
      .map((item) => ({
        ...item,
        day: formatDay(item.date),
      }));
  }, [transactions, data]);

  const {
    totalIncome,
    totalExpense,
    netCashFlow,
    hasData,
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
      netCashFlow: income - expense,
      hasData: income > 0 || expense > 0,
    };
  }, [chartData]);

  return (
    <section className="h-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-300 hover:shadow-md sm:p-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold tracking-tight text-slate-900">
              Daily Cash Flow
            </h3>

            <TrendingUp size={15} className="text-violet-500" />
          </div>

          <p className="mt-1 text-sm text-slate-500">
            Income versus expenses across your latest active days
          </p>
        </div>

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 ring-1 ring-violet-100">
          <CalendarDays size={21} />
        </div>
      </div>

      {loading ? (
        <ChartSkeleton />
      ) : (
        <>
          {/* Summary cards */}
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-emerald-700">
                  Total income
                </p>

                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/80 text-emerald-600">
                  <ArrowDownRight size={16} />
                </div>
              </div>

              <p className="mt-2 break-words text-lg font-extrabold tracking-tight text-emerald-800 sm:text-xl">
                {currency(totalIncome)}
              </p>
            </div>

            <div className="rounded-xl border border-violet-100 bg-violet-50/70 p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-violet-700">
                  Total expenses
                </p>

                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/80 text-violet-600">
                  <ArrowUpRight size={16} />
                </div>
              </div>

              <p className="mt-2 break-words text-lg font-extrabold tracking-tight text-violet-800 sm:text-xl">
                {currency(totalExpense)}
              </p>
            </div>
          </div>

          {/* Net cash flow */}
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-3">
            <div className="flex items-center gap-2">
              <Wallet size={16} className="text-slate-500" />
              <span className="text-xs font-semibold text-slate-600">
                Net cash flow
              </span>
            </div>

            <span
              className={`text-sm font-extrabold ${
                netCashFlow >= 0
                  ? "text-emerald-700"
                  : "text-red-600"
              }`}
            >
              {netCashFlow >= 0 ? "+" : "-"}
              {currency(Math.abs(netCashFlow))}
            </span>
          </div>

          {!hasData ? (
            /* Empty state */
            <div className="flex min-h-[260px] flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-400">
                <CalendarDays size={25} />
              </div>

              <p className="mt-4 text-sm font-bold text-slate-800">
                No daily activity yet
              </p>

              <p className="mt-1.5 max-w-[230px] text-xs leading-5 text-slate-500">
                Add income or expenses to see your daily cash flow.
              </p>
            </div>
          ) : (
            <>
              {/* Chart heading */}
              <div className="mt-6 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-slate-800">
                    Transaction overview
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Last 7 active transaction days
                  </p>
                </div>

                <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Daily
                </span>
              </div>

              {/* Chart */}
              <div className="mt-4 h-[270px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    margin={{
                      top: 12,
                      right: 4,
                      left: -15,
                      bottom: 4,
                    }}
                    barGap={5}
                    barCategoryGap="25%"
                  >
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
                        fontWeight: 500,
                      }}
                      axisLine={false}
                      tickLine={false}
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
                      maxBarSize={24}
                      animationDuration={700}
                    />

                    <Bar
                      dataKey="expense"
                      name="Expense"
                      fill="#7C3AED"
                      radius={[5, 5, 0, 0]}
                      maxBarSize={24}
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
