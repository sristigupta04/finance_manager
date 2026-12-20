import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  ChartNoAxesCombined,
  CircleDollarSign,
  Download,
  Lightbulb,
  Loader2,
  PiggyBank,
  ReceiptText,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";

import {
  downloadReport,
  getCategoryReport,
  getDashboardReport,
  getMonthlyReport,
} from "../services/report";

const PERIODS = [
  { value: "thisMonth", label: "This month" },
  { value: "lastMonth", label: "Last month" },
  { value: "last3Months", label: "3 months" },
  { value: "thisYear", label: "This year" },
  { value: "allTime", label: "All time" },
];

const CHART_COLORS = [
  "#0d7a5f",
  "#2f6fde",
  "#5ed4b0",
  "#d99a2b",
  "#8b6fd6",
  "#e15b64",
  "#7f9aa0",
  "#0ea5a5",
];

const toPaise = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number * 100) : 0;
};

const formatPaise = (paise) => {
  const value = (Number(paise) || 0) / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: Math.abs(value % 1) > 0.0001 ? 2 : 0,
  }).format(value);
};

const compactPaise = (paise) => {
  const value = (Number(paise) || 0) / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
};

const monthLabel = (key, short = false) => {
  const [year, month] = String(key).split("-").map(Number);
  if (!year || !month) return String(key);
  const date = new Date(year, month - 1, 1);
  return short
    ? date.toLocaleDateString("en-IN", { month: "short" })
    : date.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
};

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

function getPercentChange(current, previous) {
  if (previous === 0) return current === 0 ? 0 : null;
  const change = ((current - previous) / Math.abs(previous)) * 100;
  return Number.isFinite(change) ? change : null;
}

function SummaryCard({ label, value, description, icon: Icon, tone = "slate", delta }) {
  const tones = {
    slate: "bg-slate-100 text-slate-600",
    emerald: "bg-emerald-50 text-emerald-700",
    rose: "bg-rose-50 text-rose-600",
    blue: "bg-sky-50 text-sky-700",
    amber: "bg-amber-50 text-amber-700",
  };

  return (
    <article className="finora-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">{label}</p>
          <p className="mt-2 whitespace-nowrap text-[22px] font-extrabold leading-tight tracking-tight tabular-nums text-slate-900 sm:text-2xl">
            {value}
          </p>
          <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
          {delta && (
            <p className={`mt-1.5 text-[11px] font-semibold ${delta.tone}`}>{delta.text}</p>
          )}
        </div>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
          <Icon size={19} strokeWidth={1.9} />
        </span>
      </div>
    </article>
  );
}

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="finora-pop min-w-[200px] rounded-xl border border-slate-200 bg-white p-3.5 shadow-[0_18px_40px_-20px_rgba(8,27,31,0.35)]">
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
        {point.fullLabel}
      </p>
      <div className="mt-2.5 space-y-1.5 text-xs">
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-2 text-slate-500">
            <span className="h-2 w-2 rounded-full bg-emerald-600" />
            Income
          </span>
          <span className="font-bold tabular-nums text-slate-800">{formatPaise(point.incomePaise)}</span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-2 text-slate-500">
            <span className="h-2 w-2 rounded-full bg-rose-400" />
            Expenses
          </span>
          <span className="font-bold tabular-nums text-slate-800">{formatPaise(point.expensePaise)}</span>
        </div>
        <div className="mt-2 flex items-center justify-between gap-6 border-t border-slate-100 pt-2">
          <span className="font-medium text-slate-500">Net savings</span>
          <span
            className={`font-bold tabular-nums ${
              point.netPaise >= 0 ? "text-emerald-700" : "text-rose-600"
            }`}
          >
            {formatPaise(point.netPaise)}
          </span>
        </div>
      </div>
    </div>
  );
}

function CategoryTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;
  return (
    <div className="finora-pop rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-[0_18px_40px_-20px_rgba(8,27,31,0.35)]">
      <p className="text-xs font-semibold text-slate-700">{item.name}</p>
      <p className="mt-1 text-sm font-bold tabular-nums text-slate-900">{formatPaise(item.paise)}</p>
      <p className="mt-0.5 text-[11px] text-slate-500">{item.share.toFixed(1)}% of expenses</p>
    </div>
  );
}

export default function Reports() {
  const [period, setPeriod] = useState("allTime");
  const [summary, setSummary] = useState({ incomePaise: 0, expensePaise: 0, balancePaise: 0, count: 0 });
  const [categories, setCategories] = useState([]);
  const [monthlyRows, setMonthlyRows] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [exportError, setExportError] = useState("");
  const [exporting, setExporting] = useState("");
  const [chartMode, setChartMode] = useState("monthly");

  const requestRef = useRef(0);

  const loadReports = useCallback(
    async (targetPeriod, { silent = false } = {}) => {
      const requestId = ++requestRef.current;

      if (silent) setRefreshing(true);
      else setLoading(true);
      setError("");

      try {
        const params = { period: targetPeriod };
        const [summaryData, categoryData, monthlyData] = await Promise.all([
          getDashboardReport(params),
          getCategoryReport(params),
          getMonthlyReport(params),
        ]);

        if (requestId !== requestRef.current) return;

        const source = summaryData?.report || summaryData || {};
        setSummary({
          incomePaise: toPaise(source.totalIncome ?? source.income),
          expensePaise: toPaise(source.totalExpense ?? source.expense),
          balancePaise: toPaise(source.balance),
          count: Number(source.transactionCount) || 0,
        });

        const categoryList = Array.isArray(categoryData?.categories)
          ? categoryData.categories
              .map((item) => ({
                name: String(item?.category || "Other"),
                paise: toPaise(item?.total),
                count: Number(item?.transactionCount) || 0,
              }))
              .filter((item) => item.paise > 0)
              .sort((a, b) => b.paise - a.paise)
          : [];
        setCategories(categoryList);

        const months = Array.isArray(monthlyData?.monthlyReports)
          ? monthlyData.monthlyReports
              .filter((item) => item?.month)
              .map((item) => {
                const incomePaise = toPaise(item.income);
                const expensePaise = toPaise(item.expense);
                return {
                  key: String(item.month),
                  incomePaise,
                  expensePaise,
                  netPaise: incomePaise - expensePaise,
                  count: Number(item.transactionCount) || 0,
                };
              })
              .sort((a, b) => a.key.localeCompare(b.key))
          : [];
        setMonthlyRows(months);
      } catch (err) {
        if (requestId !== requestRef.current) return;
        setError(getErrorMessage(err, "Unable to load reports. Please try again."));
      } finally {
        if (requestId === requestRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    loadReports(period);
    return () => {
      requestRef.current += 1;
    };
  }, [period, loadReports]);

  const handleExport = async (format) => {
    if (exporting) return;
    setExporting(format);
    setExportError("");
    try {
      await downloadReport(format, { period });
    } catch (err) {
      setExportError(getErrorMessage(err, "Report export failed. Please try again."));
    } finally {
      setExporting("");
    }
  };

  const categoriesWithShare = useMemo(() => {
    const total = categories.reduce((sum, item) => sum + item.paise, 0);
    return categories.map((item, index) => ({
      ...item,
      value: item.paise / 100,
      share: total > 0 ? (item.paise / total) * 100 : 0,
      color: CHART_COLORS[index % CHART_COLORS.length],
    }));
  }, [categories]);

  const totalExpensePaise = useMemo(
    () => categories.reduce((sum, item) => sum + item.paise, 0),
    [categories]
  );

  const monthlySeries = useMemo(() => {
    const spansYears = new Set(monthlyRows.map((row) => row.key.slice(0, 4))).size > 1;
    return monthlyRows.map((row) => ({
      ...row,
      label: spansYears
        ? `${monthLabel(row.key, true)} '${row.key.slice(2, 4)}`
        : monthLabel(row.key, true),
      fullLabel: monthLabel(row.key),
      income: row.incomePaise / 100,
      expense: row.expensePaise / 100,
      net: row.netPaise / 100,
    }));
  }, [monthlyRows]);

  const yearlySeries = useMemo(() => {
    const years = new Map();
    monthlyRows.forEach((row) => {
      const year = row.key.slice(0, 4);
      if (!years.has(year)) {
        years.set(year, { key: year, fullLabel: year, incomePaise: 0, expensePaise: 0, netPaise: 0 });
      }
      const bucket = years.get(year);
      bucket.incomePaise += row.incomePaise;
      bucket.expensePaise += row.expensePaise;
      bucket.netPaise += row.netPaise;
    });
    return [...years.values()]
      .sort((a, b) => a.key.localeCompare(b.key))
      .map((bucket) => ({
        ...bucket,
        label: bucket.key,
        income: bucket.incomePaise / 100,
        expense: bucket.expensePaise / 100,
        net: bucket.netPaise / 100,
      }));
  }, [monthlyRows]);

  // Yearly view is most useful with more than one calendar year of data.
  const hasMultipleYears = useMemo(
    () => new Set(monthlyRows.map((row) => row.key.slice(0, 4))).size > 1,
    [monthlyRows]
  );
  const activeChartMode = hasMultipleYears ? chartMode : "monthly";
  const chartData = activeChartMode === "yearly" ? yearlySeries : monthlySeries;
  const hasChartData = chartData.some((row) => row.incomePaise > 0 || row.expensePaise > 0);

  const insights = useMemo(() => {
    const result = [];

    if (categoriesWithShare.length > 0) {
      const top = categoriesWithShare[0];
      result.push({
        icon: ReceiptText,
        tone: "bg-emerald-50 text-emerald-700",
        title: `${top.name} is your largest expense`,
        text: `${formatPaise(top.paise)} across ${top.count} ${top.count === 1 ? "transaction" : "transactions"} — ${top.share.toFixed(1)}% of spending in this period.`,
      });
    }

    if (monthlyRows.length >= 2) {
      const latest = monthlyRows[monthlyRows.length - 1];
      const previous = monthlyRows[monthlyRows.length - 2];
      const change = getPercentChange(latest.expensePaise, previous.expensePaise);
      if (change !== null) {
        const rose = latest.expensePaise > previous.expensePaise;
        result.push({
          icon: rose ? TrendingUp : TrendingDown,
          tone: rose ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-700",
          title: `Spending ${rose ? "increased" : "decreased"} ${Math.abs(change).toFixed(1)}% in ${monthLabel(latest.key)}`,
          text: `Expenses were ${formatPaise(latest.expensePaise)} compared with ${formatPaise(previous.expensePaise)} in ${monthLabel(previous.key)}.`,
        });
      }

      const best = [...monthlyRows].sort((a, b) => b.netPaise - a.netPaise)[0];
      const worst = [...monthlyRows].sort((a, b) => a.netPaise - b.netPaise)[0];
      if (best && worst && best.key !== worst.key) {
        result.push({
          icon: PiggyBank,
          tone: "bg-sky-50 text-sky-700",
          title: `Best savings month: ${monthLabel(best.key)}`,
          text: `You kept ${formatPaise(best.netPaise)} after expenses. The weakest month was ${monthLabel(worst.key)} at ${formatPaise(worst.netPaise)}.`,
        });
      }
    }

    if (monthlyRows.length > 0) {
      const avgExpense = Math.round(
        monthlyRows.reduce((sum, row) => sum + row.expensePaise, 0) / monthlyRows.length
      );
      const avgIncome = Math.round(
        monthlyRows.reduce((sum, row) => sum + row.incomePaise, 0) / monthlyRows.length
      );
      result.push({
        icon: CalendarDays,
        tone: "bg-slate-100 text-slate-600",
        title: `Average month: ${formatPaise(avgIncome)} in, ${formatPaise(avgExpense)} out`,
        text: `Across ${monthlyRows.length} ${monthlyRows.length === 1 ? "month" : "months"} with activity, the average net saving is ${formatPaise(avgIncome - avgExpense)} per month.`,
      });
    }

    return result;
  }, [categoriesWithShare, monthlyRows]);

  const savingsRate =
    summary.incomePaise > 0 ? (summary.balancePaise / summary.incomePaise) * 100 : null;
  const expenseRatio =
    summary.incomePaise > 0 ? (summary.expensePaise / summary.incomePaise) * 100 : null;
  const isEmpty = !loading && summary.count === 0 && categories.length === 0 && monthlyRows.length === 0;
  const periodLabel = PERIODS.find((item) => item.value === period)?.label || "Selected period";

  // Latest-month and previous-month comparison shown alongside net savings.
  const netDelta = useMemo(() => {
    if (monthlyRows.length < 2) return null;
    const latest = monthlyRows[monthlyRows.length - 1];
    const previous = monthlyRows[monthlyRows.length - 2];
    const change = getPercentChange(latest.netPaise, previous.netPaise);
    if (change === null) return null;
    return {
      text: `${change >= 0 ? "+" : ""}${change.toFixed(1)}% vs ${monthLabel(previous.key)}`,
      tone: change >= 0 ? "text-emerald-600" : "text-rose-600",
    };
  }, [monthlyRows]);

  return (
    <div className="finora-fade-up min-w-0 space-y-5">
      <header className="flex min-w-0 flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <p className="finora-eyebrow">Financial insights</p>
          <h1 className="mt-1.5 text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-slate-900 sm:text-[30px]">
            Reports & Analytics
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">
            Analyse income, expenses, cash flow and savings trends from your recorded transactions.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => loadReports(period, { silent: true })}
            disabled={refreshing || loading}
            className="finora-btn finora-btn-secondary"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => handleExport("csv")}
            disabled={Boolean(exporting) || isEmpty}
            className="finora-btn finora-btn-secondary"
          >
            {exporting === "csv" ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            {exporting === "csv" ? "Exporting..." : "Export CSV"}
          </button>
          <button
            type="button"
            onClick={() => handleExport("pdf")}
            disabled={Boolean(exporting) || isEmpty}
            className="finora-btn finora-btn-primary"
          >
            {exporting === "pdf" ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            {exporting === "pdf" ? "Exporting..." : "Export PDF"}
          </button>
        </div>
      </header>

      {/* Period selector */}
      <section className="finora-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <CalendarDays size={19} />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">
              Report period
            </p>
            <p className="text-sm font-bold text-slate-900">{periodLabel}</p>
          </div>
        </div>

        <div className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1">
          {PERIODS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setPeriod(item.value)}
              aria-pressed={period === item.value}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                period === item.value
                  ? "bg-white text-emerald-800 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Reports could not be loaded</p>
            <p className="mt-0.5 text-xs leading-5 text-rose-700/90">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => loadReports(period)}
            className="shrink-0 text-xs font-bold underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      )}

      {exportError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <p className="flex-1 text-xs leading-5">{exportError}</p>
          <button
            type="button"
            onClick={() => setExportError("")}
            className="shrink-0 text-xs font-bold underline underline-offset-2"
          >
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-5" aria-busy="true" aria-label="Loading reports">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="finora-card space-y-3 p-5">
                <div className="finora-skeleton h-3 w-24" />
                <div className="finora-skeleton h-7 w-32" />
                <div className="finora-skeleton h-3 w-40" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
            <div className="finora-card h-[360px] p-5">
              <div className="finora-skeleton h-4 w-36" />
              <div className="finora-skeleton mt-6 h-[260px] w-full rounded-xl" />
            </div>
            <div className="finora-card h-[360px] p-5">
              <div className="finora-skeleton h-4 w-36" />
              <div className="finora-skeleton mt-6 h-[260px] w-full rounded-xl" />
            </div>
          </div>
        </div>
      ) : isEmpty ? (
        <section className="finora-card flex flex-col items-center justify-center px-5 py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-emerald-700">
            <ChartNoAxesCombined size={22} />
          </span>
          <h2 className="mt-3 text-base font-bold text-slate-900">No activity in this period</h2>
          <p className="mt-1 max-w-md text-sm leading-6 text-slate-500">
            There are no transactions recorded for {periodLabel.toLowerCase()}. Add a transaction or
            choose a wider period to see your reports.
          </p>
        </section>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              label="Total income"
              value={formatPaise(summary.incomePaise)}
              description="Money received in this period"
              icon={TrendingUp}
              tone="emerald"
            />
            <SummaryCard
              label="Total expenses"
              value={formatPaise(summary.expensePaise)}
              description={
                expenseRatio !== null
                  ? `${expenseRatio.toFixed(1)}% of income spent`
                  : "Money spent in this period"
              }
              icon={TrendingDown}
              tone="rose"
            />
            <SummaryCard
              label="Net savings"
              value={formatPaise(summary.balancePaise)}
              description="Income minus expenses"
              icon={Wallet}
              tone={summary.balancePaise >= 0 ? "blue" : "rose"}
              delta={netDelta}
            />
            <SummaryCard
              label="Savings rate"
              value={savingsRate === null ? "—" : `${savingsRate.toFixed(1)}%`}
              description={
                savingsRate === null
                  ? "No income recorded in this period"
                  : savingsRate >= 20
                    ? "At or above the 20% guideline"
                    : "Below the 20% guideline"
              }
              icon={CircleDollarSign}
              tone={savingsRate === null ? "slate" : savingsRate >= 20 ? "emerald" : savingsRate >= 0 ? "amber" : "rose"}
            />
          </div>

          {/* Cash flow + category breakdown */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
            <section className="finora-card flex min-w-0 flex-col p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <BarChart3 size={18} strokeWidth={1.9} />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-[15px] font-bold tracking-tight text-slate-900">
                      Cash flow & savings trend
                    </h2>
                    <p className="mt-0.5 text-xs leading-5 text-slate-500">
                      Income, expenses and net savings for {periodLabel.toLowerCase()}.
                    </p>
                  </div>
                </div>

                {hasMultipleYears && (
                  <div className="inline-flex w-fit shrink-0 rounded-lg bg-slate-100 p-1">
                    {[
                      { value: "monthly", label: "Monthly" },
                      { value: "yearly", label: "Yearly" },
                    ].map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => setChartMode(item.value)}
                        aria-pressed={activeChartMode === item.value}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                          activeChartMode === item.value
                            ? "bg-white text-emerald-800 shadow-sm"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-medium text-slate-500">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" />
                  Income
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-rose-400" />
                  Expenses
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-0.5 w-4 rounded-full bg-sky-700" />
                  Net savings
                </span>
              </div>

              {hasChartData ? (
                <div className="mt-2 min-w-0 flex-1 overflow-hidden" style={{ minHeight: 310 }}>
                  <ResponsiveContainer width="100%" height={310}>
                    <ComposedChart data={chartData} margin={{ top: 12, right: 6, left: -10, bottom: 0 }}>
                      <CartesianGrid stroke="#eef2f0" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: "#687c78" }}
                        tickLine={false}
                        axisLine={false}
                        interval="preserveStartEnd"
                        minTickGap={8}
                      />
                      <YAxis
                        tick={{ fontSize: 10, fill: "#94a7a2" }}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(value) => compactPaise(toPaise(value))}
                        width={56}
                      />
                      <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(13,122,95,0.05)" }} />
                      <Bar dataKey="income" fill="#0d7a5f" radius={[6, 6, 0, 0]} maxBarSize={26} />
                      <Bar dataKey="expense" fill="#f3979c" radius={[6, 6, 0, 0]} maxBarSize={26} />
                      <Line
                        type="monotone"
                        dataKey="net"
                        stroke="#1d5fa8"
                        strokeWidth={2.4}
                        dot={{ r: 3.2, fill: "#ffffff", stroke: "#1d5fa8", strokeWidth: 2 }}
                        activeDot={{ r: 4.5, fill: "#1d5fa8", stroke: "#ffffff", strokeWidth: 2 }}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="mt-4 flex min-h-[260px] flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 text-center">
                  <BarChart3 size={22} className="text-slate-400" />
                  <p className="mt-2 text-sm font-semibold text-slate-700">No cash flow data yet</p>
                  <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
                    Recorded income and expenses for this period will appear here.
                  </p>
                </div>
              )}
            </section>

            <section className="finora-card flex min-w-0 flex-col p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                  <ReceiptText size={18} strokeWidth={1.9} />
                </span>
                <div className="min-w-0">
                  <h2 className="text-[15px] font-bold tracking-tight text-slate-900">
                    Category breakdown
                  </h2>
                  <p className="mt-0.5 text-xs leading-5 text-slate-500">
                    Where your money went in {periodLabel.toLowerCase()}.
                  </p>
                </div>
              </div>

              {categoriesWithShare.length === 0 ? (
                <div className="mt-4 flex min-h-[260px] flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 text-center">
                  <ReceiptText size={22} className="text-slate-400" />
                  <p className="mt-2 text-sm font-semibold text-slate-700">No expenses recorded</p>
                  <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
                    Category spending for this period will appear here.
                  </p>
                </div>
              ) : (
                <>
                  <div className="mt-2 grid grid-cols-1 items-center gap-2 sm:grid-cols-[190px_minmax(0,1fr)]">
                    <div className="relative mx-auto h-[190px] w-full max-w-[200px]">
                      <ResponsiveContainer width="100%" height={190}>
                        <PieChart>
                          <Pie
                            data={categoriesWithShare}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={58}
                            outerRadius={86}
                            paddingAngle={2}
                            stroke="#ffffff"
                            strokeWidth={2}
                          >
                            {categoriesWithShare.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip content={<CategoryTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                          Spent
                        </span>
                        <span className="mt-0.5 text-base font-extrabold tabular-nums text-slate-900">
                          {compactPaise(totalExpensePaise)}
                        </span>
                      </div>
                    </div>

                    <ul className="min-w-0 space-y-2.5">
                      {categoriesWithShare.slice(0, 6).map((item) => (
                        <li key={item.name} className="flex items-center justify-between gap-3 text-xs">
                          <span className="flex min-w-0 items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: item.color }}
                            />
                            <span className="truncate font-medium text-slate-600">{item.name}</span>
                          </span>
                          <span className="flex shrink-0 items-center gap-2">
                            <span className="font-bold tabular-nums text-slate-800">
                              {formatPaise(item.paise)}
                            </span>
                            <span className="w-9 text-right tabular-nums text-[11px] text-slate-400">
                              {item.share.toFixed(0)}%
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {categoriesWithShare.length > 6 && (
                    <p className="mt-3 text-center text-[11px] text-slate-400">
                      +{categoriesWithShare.length - 6} more categories included in the total
                    </p>
                  )}
                </>
              )}
            </section>
          </div>

          {/* Insights & monthly performance */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
            <section className="finora-card p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <Lightbulb size={18} strokeWidth={1.9} />
                </span>
                <div className="min-w-0">
                  <h2 className="text-[15px] font-bold tracking-tight text-slate-900">
                    Financial insights
                  </h2>
                  <p className="mt-0.5 text-xs leading-5 text-slate-500">
                    Patterns calculated from your recorded reports.
                  </p>
                </div>
              </div>

              {insights.length === 0 ? (
                <p className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center text-xs leading-5 text-slate-500">
                  Insights will appear when there is enough recorded activity to compare.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {insights.map((insight) => {
                    const Icon = insight.icon;
                    return (
                      <li key={insight.title} className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/50 p-3.5">
                        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${insight.tone}`}>
                          <Icon size={15} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-bold leading-5 text-slate-800">{insight.title}</p>
                          <p className="mt-0.5 text-xs leading-5 text-slate-500">{insight.text}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
              <p className="mt-4 flex items-start gap-2 text-[11px] leading-4 text-slate-400">
                <ArrowUpRight size={12} className="mt-0.5 shrink-0" />
                Insights use your recorded data and are not financial advice.
              </p>
            </section>

            <section className="finora-card overflow-hidden">
              <div className="flex items-start gap-3 border-b border-slate-100 p-4 sm:p-5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                  <CalendarDays size={18} strokeWidth={1.9} />
                </span>
                <div className="min-w-0">
                  <h2 className="text-[15px] font-bold tracking-tight text-slate-900">
                    Monthly performance
                  </h2>
                  <p className="mt-0.5 text-xs leading-5 text-slate-500">
                    Month-by-month income, expenses and savings for the selected period.
                  </p>
                </div>
              </div>

              {monthlyRows.length === 0 ? (
                <div className="flex min-h-[180px] flex-col items-center justify-center px-4 py-8 text-center">
                  <CalendarDays size={22} className="text-slate-400" />
                  <p className="mt-2 text-sm font-semibold text-slate-700">No monthly activity</p>
                  <p className="mt-1 text-xs text-slate-500">Monthly figures will appear here.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-[0.06em] text-slate-400">
                        <th className="px-4 py-3 sm:px-5">Month</th>
                        <th className="px-4 py-3 text-right">Income</th>
                        <th className="px-4 py-3 text-right">Expenses</th>
                        <th className="px-4 py-3 text-right">Net savings</th>
                        <th className="px-4 py-3 text-right sm:px-5">Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {[...monthlyRows].reverse().map((row) => {
                        const rate = row.incomePaise > 0 ? (row.netPaise / row.incomePaise) * 100 : null;
                        return (
                          <tr key={row.key} className="transition hover:bg-slate-50/60">
                            <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-slate-800 sm:px-5">
                              {monthLabel(row.key)}
                            </td>
                            <td className="px-4 py-3.5 text-right tabular-nums text-slate-700">
                              {formatPaise(row.incomePaise)}
                            </td>
                            <td className="px-4 py-3.5 text-right tabular-nums text-slate-700">
                              {formatPaise(row.expensePaise)}
                            </td>
                            <td
                              className={`px-4 py-3.5 text-right font-bold tabular-nums ${
                                row.netPaise >= 0 ? "text-emerald-700" : "text-rose-600"
                              }`}
                            >
                              {formatPaise(row.netPaise)}
                            </td>
                            <td className="px-4 py-3.5 text-right tabular-nums text-slate-600 sm:px-5">
                              {rate === null ? "—" : `${rate.toFixed(1)}%`}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          <section
            className={`flex items-start gap-3 rounded-2xl border p-4 sm:p-5 ${
              summary.balancePaise >= 0
                ? "border-emerald-100 bg-emerald-50/70"
                : "border-amber-200 bg-amber-50/70"
            }`}
          >
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm ${
                summary.balancePaise >= 0 ? "text-emerald-700" : "text-amber-700"
              }`}
            >
              {summary.balancePaise >= 0 ? <ArrowUpRight size={20} /> : <ArrowDownRight size={20} />}
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900">Your financial snapshot</h3>
              <p className="mt-1 text-xs leading-5 text-slate-600 sm:text-sm">
                {summary.balancePaise >= 0
                  ? `You kept ${formatPaise(summary.balancePaise)} of ${formatPaise(summary.incomePaise)} earned in ${periodLabel.toLowerCase()}. Review the category and monthly breakdowns to see where you can save more.`
                  : `Expenses exceeded income by ${formatPaise(Math.abs(summary.balancePaise))} in ${periodLabel.toLowerCase()}. Review the largest categories and monthly trend to find room to adjust.`}
              </p>
            </div>
          </section>
        </>
      )}

      <p className="flex items-center justify-center gap-1.5 pb-1 text-center text-[11px] text-slate-400">
        <BarChart3 size={12} />
        Reports use your recorded transactions. Account transfers are excluded from income and expenses.
      </p>
    </div>
  );
}
