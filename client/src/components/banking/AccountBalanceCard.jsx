
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";

export default function AccountBalanceCard({
  title = "Account Balance",
  balance = 0,
  currency = "INR",
  description = "Current account balance",
  trend,
  trendValue,
  icon: Icon = Wallet,
}) {
  const numericBalance = Number(balance);

  const safeBalance = Number.isFinite(numericBalance)
    ? numericBalance
    : 0;

  const isNegative = safeBalance < 0;
  const isDown = trend === "down";

  const TrendIcon = isDown ? TrendingDown : TrendingUp;
  const TrendArrow = isDown ? ArrowDownRight : ArrowUpRight;

  let formattedBalance;

  try {
    formattedBalance = new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(safeBalance);
  } catch {
    formattedBalance = new Intl.NumberFormat("en-IN", {
      style: "decimal",
      maximumFractionDigits: 2,
    }).format(safeBalance);
  }

  return (
    <article
      className="
        group relative isolate overflow-hidden
        rounded-2xl border border-slate-200/80
        bg-white p-5
        shadow-[0_4px_20px_rgba(15,23,42,0.04)]
        transition-all duration-300
        hover:-translate-y-1
        hover:border-violet-200
        hover:shadow-[0_12px_30px_rgba(109,40,217,0.10)]
        sm:p-6
      "
    >
      {/* Decorative background */}
      <div
        className="
          pointer-events-none absolute -right-12 -top-12
          h-36 w-36 rounded-full
          bg-violet-100/50 blur-3xl
          transition-all duration-300
          group-hover:bg-violet-200/60
        "
      />

      <div className="relative">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className="
                flex h-9 w-9 shrink-0 items-center justify-center
                rounded-xl bg-violet-50 text-violet-600
              "
            >
              <Icon size={19} strokeWidth={2.1} />
            </div>

            <p className="truncate text-sm font-semibold text-slate-600">
              {title}
            </p>
          </div>

          <span
            className="
              shrink-0 rounded-full border border-slate-100
              bg-slate-50 px-2.5 py-1
              text-[10px] font-bold uppercase tracking-wider
              text-slate-500
            "
          >
            Balance
          </span>
        </div>

        {/* Balance */}
        <div className="mt-6">
          <p className="mb-1 text-xs font-medium text-slate-400">
            Available amount
          </p>

          <h3
            className={`
              break-words text-[clamp(1.5rem,3vw,2rem)]
              font-bold tracking-tight
              ${isNegative ? "text-rose-600" : "text-slate-900"}
            `}
          >
            {formattedBalance}
          </h3>
        </div>

        {/* Footer */}
        <div
          className="
            mt-5 flex min-w-0 items-center justify-between
            gap-3 border-t border-slate-100 pt-4
          "
        >
          <p className="min-w-0 break-words text-xs leading-5 text-slate-500">
            {description}
          </p>

          {trend ? (
            <div
              className={`
                flex shrink-0 items-center gap-1
                rounded-lg px-2 py-1.5
                text-xs font-semibold
                ${
                  isDown
                    ? "bg-rose-50 text-rose-600"
                    : "bg-emerald-50 text-emerald-600"
                }
              `}
            >
              <TrendIcon size={14} />
              {trendValue && <span>{trendValue}</span>}
              <TrendArrow size={13} />
            </div>
          ) : (
            <div className="flex shrink-0 items-center gap-1 text-xs font-medium text-violet-600">
              <Wallet size={14} />
              <span>Active</span>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
