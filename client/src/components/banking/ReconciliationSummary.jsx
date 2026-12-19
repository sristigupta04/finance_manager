
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ArrowLeftRight,
  Wallet,
  TrendingUp,
  TrendingDown,
  ShieldCheck,
  Clock,
  CircleDollarSign,
  Activity,
  Landmark,
  ReceiptText,
} from "lucide-react";

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const formatCurrency = (amount, currency = "INR") => {
  const value = toNumber(amount);

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `₹${value.toLocaleString("en-IN")}`;
  }
};

const getStatusConfig = (status) => {
  const normalized = String(status || "")
    .trim()
    .toLowerCase()
    .replace(/[-\s]+/g, "_");

  if (
    ["completed", "reconciled", "matched", "success"].includes(normalized)
  ) {
    return {
      label: "Reconciled",
      icon: CheckCircle2,
      styles: "bg-emerald-50 text-emerald-700 border-emerald-200",
      description: "Reconciliation completed successfully.",
      dot: "bg-emerald-500",
    };
  }

  if (["in_progress", "pending", "processing"].includes(normalized)) {
    return {
      label: "In Progress",
      icon: Clock,
      styles: "bg-amber-50 text-amber-700 border-amber-200",
      description: "Some transactions still need review.",
      dot: "bg-amber-500",
    };
  }

  if (["failed", "error", "discrepancy"].includes(normalized)) {
    return {
      label: "Needs Attention",
      icon: XCircle,
      styles: "bg-rose-50 text-rose-700 border-rose-200",
      description: "Review discrepancies before completing.",
      dot: "bg-rose-500",
    };
  }

  return {
    label: status || "Not Reconciled",
    icon: AlertTriangle,
    styles: "bg-slate-100 text-slate-700 border-slate-200",
    description: "Check the reconciliation results.",
    dot: "bg-slate-400",
  };
};

function SummaryCard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconStyles,
  valueStyles = "text-slate-900",
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_18px_rgba(15,23,42,0.035)] transition-all duration-200 hover:-translate-y-1 hover:border-violet-200 hover:shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold tracking-wide text-slate-500">
            {title}
          </p>

          <p
            className={`mt-3 break-words text-2xl font-bold tracking-tight ${valueStyles}`}
          >
            {value}
          </p>

          {subtitle && (
            <p className="mt-2 text-xs leading-5 text-slate-500">
              {subtitle}
            </p>
          )}
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${iconStyles}`}
        >
          <Icon size={21} aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

export default function ReconciliationSummary({
  reconciliation = {},
  currency = "INR",
}) {
  const {
    status = "Not Reconciled",
    matchedCount = 0,
    unmatchedCount = 0,
    bankOnlyCount = 0,
    appOnlyCount = 0,
    totalBankTransactions = 0,
    totalAppTransactions = 0,
    bankTotal = 0,
    appTotal = 0,
    difference,
  } = reconciliation || {};

  const totalMatched = Math.max(0, toNumber(matchedCount));
  const totalUnmatched = Math.max(0, toNumber(unmatchedCount));
  const totalBankOnly = Math.max(0, toNumber(bankOnlyCount));
  const totalAppOnly = Math.max(0, toNumber(appOnlyCount));

  const bankTransactionCount = Math.max(
    0,
    toNumber(totalBankTransactions)
  );

  const appTransactionCount = Math.max(
    0,
    toNumber(totalAppTransactions)
  );

  const bankAmount = toNumber(bankTotal);
  const appAmount = toNumber(appTotal);

  const differenceValue =
    difference !== undefined && difference !== null
      ? toNumber(difference)
      : bankAmount - appAmount;

  const totalReviewed =
    totalMatched +
    totalUnmatched +
    totalBankOnly +
    totalAppOnly;

  const matchPercentage =
    totalReviewed > 0
      ? Math.min(100, Math.round((totalMatched / totalReviewed) * 100))
      : 0;

  const hasDifference = Math.abs(differenceValue) > 0.009;

  const statusConfig = getStatusConfig(status);
  const StatusIcon = statusConfig.icon;

  const totalUnmatchedItems =
    totalUnmatched + totalBankOnly + totalAppOnly;

  return (
    <section className="space-y-6">

      {/* Reconciliation Overview */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_3px_18px_rgba(15,23,42,0.035)]">

        <div className="p-5 sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">

            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                <ShieldCheck size={24} />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold tracking-tight text-slate-900">
                    Reconciliation Overview
                  </h2>

                  <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Finance Control
                  </span>
                </div>

                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Compare imported bank transactions with your app records.
                </p>
              </div>
            </div>

            <div
              className={`inline-flex w-fit shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-bold ${statusConfig.styles}`}
            >
              <span className={`h-2 w-2 rounded-full ${statusConfig.dot}`} />
              <StatusIcon size={17} />
              {statusConfig.label}
            </div>
          </div>

          {/* Progress */}
          <div className="mt-7 rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-bold text-slate-800">
                  Transaction Matching Progress
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {statusConfig.description}
                </p>
              </div>

              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold text-emerald-700">
                  {matchPercentage}%
                </span>
                <span className="text-xs font-medium text-slate-400">
                  matched
                </span>
              </div>
            </div>

            <div
              className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-200"
              role="progressbar"
              aria-label="Transaction match percentage"
              aria-valuenow={matchPercentage}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                style={{ width: `${matchPercentage}%` }}
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-slate-500">
                {totalMatched} of {totalReviewed} reviewed transactions matched
              </span>

              <span className="font-semibold text-slate-700">
                {totalUnmatchedItems} require attention
              </span>
            </div>
          </div>
        </div>

        {/* Quick status strip */}
        <div className="grid grid-cols-2 border-t border-slate-100 sm:grid-cols-4">
          <QuickStat
            label="Matched"
            value={totalMatched}
            color="text-emerald-700"
          />

          <QuickStat
            label="Unmatched"
            value={totalUnmatched}
            color="text-amber-700"
          />

          <QuickStat
            label="Bank Only"
            value={totalBankOnly}
            color="text-rose-700"
          />

          <QuickStat
            label="App Only"
            value={totalAppOnly}
            color="text-blue-700"
          />
        </div>
      </div>

      {/* Transaction Count */}
      <div>
        <div className="mb-4 flex items-center gap-2">
          <Activity size={19} className="text-violet-700" />

          <h3 className="text-sm font-bold text-slate-900">
            Transaction Breakdown
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            title="Matched Transactions"
            value={totalMatched}
            subtitle="Found in both records"
            icon={CheckCircle2}
            iconStyles="bg-emerald-50 text-emerald-700"
            valueStyles="text-emerald-700"
          />

          <SummaryCard
            title="Unmatched Transactions"
            value={totalUnmatched}
            subtitle="Transactions requiring review"
            icon={AlertTriangle}
            iconStyles="bg-amber-50 text-amber-700"
            valueStyles="text-amber-700"
          />

          <SummaryCard
            title="Bank Only"
            value={totalBankOnly}
            subtitle="Missing from application records"
            icon={TrendingDown}
            iconStyles="bg-rose-50 text-rose-700"
            valueStyles="text-rose-700"
          />

          <SummaryCard
            title="App Only"
            value={totalAppOnly}
            subtitle="Missing from bank statement"
            icon={TrendingUp}
            iconStyles="bg-blue-50 text-blue-700"
            valueStyles="text-blue-700"
          />
        </div>
      </div>

      {/* Amount Comparison */}
      <div>
        <div className="mb-4 flex items-center gap-2">
          <CircleDollarSign size={20} className="text-violet-700" />

          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Amount Comparison
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Compare the total value of both transaction sources.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <SummaryCard
            title="Bank Statement Total"
            value={formatCurrency(bankAmount, currency)}
            subtitle={`${bankTransactionCount} bank transactions`}
            icon={Landmark}
            iconStyles="bg-indigo-50 text-indigo-700"
          />

          <SummaryCard
            title="App Transactions Total"
            value={formatCurrency(appAmount, currency)}
            subtitle={`${appTransactionCount} app transactions`}
            icon={ReceiptText}
            iconStyles="bg-violet-50 text-violet-700"
          />

          <SummaryCard
            title="Difference"
            value={formatCurrency(Math.abs(differenceValue), currency)}
            subtitle={
              hasDifference
                ? differenceValue > 0
                  ? "Bank total is higher than app total"
                  : "App total is higher than bank total"
                : "No difference in recorded totals"
            }
            icon={hasDifference ? AlertTriangle : CheckCircle2}
            iconStyles={
              hasDifference
                ? "bg-amber-50 text-amber-700"
                : "bg-emerald-50 text-emerald-700"
            }
            valueStyles={
              hasDifference ? "text-amber-700" : "text-emerald-700"
            }
          />
        </div>
      </div>

      {/* Final Result */}
      <div
        className={`flex items-start gap-3 rounded-2xl border p-5 ${
          hasDifference
            ? "border-amber-200 bg-amber-50/70"
            : "border-emerald-200 bg-emerald-50/70"
        }`}
      >
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            hasDifference
              ? "bg-white text-amber-700"
              : "bg-white text-emerald-700"
          }`}
        >
          {hasDifference ? (
            <AlertTriangle size={21} />
          ) : (
            <CheckCircle2 size={21} />
          )}
        </div>

        <div className="min-w-0">
          <p
            className={`text-sm font-bold ${
              hasDifference ? "text-amber-900" : "text-emerald-900"
            }`}
          >
            {hasDifference
              ? "Differences detected"
              : "Totals are balanced"}
          </p>

          <p
            className={`mt-1 text-sm leading-6 ${
              hasDifference ? "text-amber-800" : "text-emerald-800"
            }`}
          >
            {hasDifference
              ? "Review unmatched transactions, bank charges, missing entries and date differences before finalizing."
              : "The bank and app totals match. Verify individual transactions before marking the reconciliation complete."}
          </p>
        </div>
      </div>
    </section>
  );
}

function QuickStat({ label, value, color }) {
  return (
    <div className="border-b border-r border-slate-100 px-4 py-4 last:border-r-0 sm:border-b-0">
      <p className="text-[11px] font-semibold text-slate-500">
        {label}
      </p>

      <p className={`mt-1 text-xl font-bold ${color}`}>
        {value}
      </p>
    </div>
  );
}
