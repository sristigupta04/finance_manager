
import { useMemo } from "react";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import {
  PieChart as PieChartIcon,
  TrendingUp,
  Wallet,
  ArrowUpRight,
} from "lucide-react";

const COLORS = [
  "#7C3AED",
  "#4F46E5",
  "#0D9488",
  "#F59E0B",
  "#EC4899",
  "#0891B2",
  "#F97316",
  "#64748B",
  "#A855F7",
  "#14B8A6",
];

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const CustomTooltip = ({ active, payload, total }) => {
  if (!active || !payload?.length) return null;

  const item = payload[0];
  const value = Number(item.value) || 0;
  const percentage = total > 0 ? (value / total) * 100 : 0;

  return (
    <div className="min-w-[160px] rounded-xl border border-slate-100 bg-white p-3 shadow-xl">
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: item.payload.fill }}
        />
        <p className="text-xs font-semibold text-slate-600">
          {item.name}
        </p>
      </div>

      <p className="mt-2 text-base font-bold text-slate-900">
        {currency(value)}
      </p>

      <p className="mt-1 text-xs text-slate-400">
        {percentage.toFixed(1)}% of total spending
      </p>
    </div>
  );
};

function ChartSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="flex h-[260px] items-center justify-center">
        <div className="relative flex h-48 w-48 items-center justify-center rounded-full border-[28px] border-slate-100">
          <div className="h-20 w-20 rounded-full bg-slate-100" />
        </div>
      </div>

      <div className="mt-3 space-y-4">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="flex items-center justify-between">
            <div className="h-3 w-28 rounded bg-slate-100" />
            <div className="h-3 w-20 rounded bg-slate-100" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CategoryChart({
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

    const categoryMap = source.reduce((result, item) => {
      if (item?.type?.toLowerCase() !== "expense") {
        return result;
      }

      const category =
        typeof item.category === "string" && item.category.trim()
          ? item.category.trim()
          : "Other";

      const amount = Number(item.amount);

      if (!Number.isFinite(amount) || amount <= 0) {
        return result;
      }

      result[category] = (result[category] || 0) + amount;

      return result;
    }, {});

    return Object.entries(categoryMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [transactions, data]);

  const total = useMemo(
    () => chartData.reduce((sum, item) => sum + item.value, 0),
    [chartData]
  );

  const topCategories = chartData.slice(0, 5);
  const remainingCategories = chartData.length - 5;

  return (
    <section className="h-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-300 hover:shadow-md sm:p-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold tracking-tight text-slate-900">
              Spending by Category
            </h3>

            <TrendingUp size={15} className="text-violet-500" />
          </div>

          <p className="mt-1 text-sm text-slate-500">
            Understand where your money goes
          </p>
        </div>

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 ring-1 ring-violet-100">
          <PieChartIcon size={21} />
        </div>
      </div>

      {/* Loading */}
      {loading ? (
        <ChartSkeleton />
      ) : chartData.length === 0 ? (
        /* Empty state */
        <div className="flex min-h-[350px] flex-col items-center justify-center px-4 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-50 text-violet-500">
            <Wallet size={28} />
          </div>

          <p className="mt-4 text-sm font-bold text-slate-800">
            No expense data yet
          </p>

          <p className="mt-1.5 max-w-[230px] text-xs leading-5 text-slate-500">
            Add your expenses to see a detailed breakdown of your spending categories.
          </p>
        </div>
      ) : (
        <>
          {/* Chart */}
          <div className="relative mt-3 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius="62%"
                  outerRadius="88%"
                  paddingAngle={3}
                  cornerRadius={5}
                  stroke="none"
                  isAnimationActive={!loading}
                  animationDuration={700}
                >
                  {chartData.map((item, index) => (
                    <Cell
                      key={item.name}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>

                <Tooltip
                  content={<CustomTooltip total={total} />}
                  cursor={false}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Centre summary */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xs font-medium text-slate-400">
                Total spent
              </span>

              <span className="mt-1 max-w-[145px] truncate text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                {currency(total)}
              </span>

              <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-violet-500">
                {chartData.length} categories
              </span>
            </div>
          </div>

          {/* Category heading */}
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Category breakdown
            </p>

            <p className="text-xs font-medium text-slate-400">
              {chartData.length} total
            </p>
          </div>

          {/* Category list */}
          <div className="space-y-4">
            {topCategories.map((item, index) => {
              const percentage = total > 0
                ? (item.value / total) * 100
                : 0;

              const color = COLORS[index % COLORS.length];

              return (
                <div key={item.name} className="group">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: color }}
                      />

                      <span className="truncate text-sm font-medium text-slate-600 transition group-hover:text-slate-900">
                        {item.name}
                      </span>
                    </div>

                    <div className="shrink-0 text-right">
                      <span className="text-sm font-bold text-slate-900">
                        {currency(item.value)}
                      </span>

                      <span className="ml-2 text-xs font-medium text-slate-400">
                        {percentage.toFixed(1)}%
                      </span>
                    </div>
                  </div>

                  <div className="ml-[22px] mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Remaining categories */}
          {remainingCategories > 0 && (
            <div className="mt-5 flex items-center justify-between rounded-xl border border-violet-100 bg-violet-50/70 px-3.5 py-3">
              <div className="flex items-center gap-2">
                <ArrowUpRight size={16} className="text-violet-600" />

                <span className="text-xs font-semibold text-violet-700">
                  Other categories
                </span>
              </div>

              <span className="text-xs font-bold text-violet-700">
                +{remainingCategories} more
              </span>
            </div>
          )}
        </>
      )}
    </section>
  );
}
