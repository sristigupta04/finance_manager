
import { useState } from "react";
import {
  CalendarDays,
  Plus,
  Download,
  LoaderCircle,
  Sparkles,
  ChevronDown,
} from "lucide-react";

export default function WelcomeHeader({
  userName = "there",
  onAddTransaction,
  onExport,
  exporting = false,
}) {
  const [showDate, setShowDate] = useState(false);

  const today = new Date();

  const formattedDate = today.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const displayName =
    typeof userName === "string" && userName.trim()
      ? userName.trim().split(/\s+/)[0]
      : "there";

  const handleExport = async () => {
    if (!onExport || exporting) return;

    try {
      await onExport();
    } catch (error) {
      console.error("Export failed:", error);
    }
  };

  return (
    <section
      aria-label="Dashboard welcome"
      className="mb-7 min-w-0"
    >
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        {/* Welcome content */}
        <div className="min-w-0">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-3 py-1.5 text-xs font-bold tracking-wide text-violet-700">
            <Sparkles size={13} />
            FINORA PERSONAL FINANCE
          </div>

          <h1 className="break-words text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl lg:text-[34px]">
            Welcome back,{" "}
            <span className="text-violet-700">{displayName}</span>
            !
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500 sm:text-base">
            Here's what's happening with your money today.
          </p>

          {/* Date toggle */}
          <div className="mt-4">
            <button
              type="button"
              onClick={() => setShowDate((current) => !current)}
              aria-expanded={showDate}
              className="inline-flex items-center gap-2 rounded-lg text-xs font-semibold text-slate-500 transition hover:text-violet-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2"
            >
              <CalendarDays size={15} className="text-violet-500" />

              {showDate ? "Hide date" : "View today's date"}

              <ChevronDown
                size={14}
                className={`transition-transform duration-200 ${
                  showDate ? "rotate-180" : ""
                }`}
              />
            </button>

            {showDate && (
              <div className="mt-3 inline-flex items-center gap-2 rounded-xl border border-violet-100 bg-white px-3.5 py-2.5 shadow-sm">
                <CalendarDays
                  size={16}
                  className="shrink-0 text-violet-600"
                />

                <span className="text-sm font-semibold text-slate-700">
                  {formattedDate}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Dashboard actions */}
        <div className="flex w-full flex-wrap items-center gap-3 lg:w-auto lg:justify-end">
          {onExport && (
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting}
              aria-label={exporting ? "Exporting transactions" : "Export transactions"}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition-all duration-200 hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
            >
              {exporting ? (
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Download size={17} aria-hidden="true" />
              )}

              {exporting ? "Exporting..." : "Export"}
            </button>
          )}

          <button
            type="button"
            onClick={onAddTransaction}
            disabled={!onAddTransaction}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-violet-200 transition-all duration-200 hover:-translate-y-0.5 hover:bg-violet-700 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 sm:flex-none"
          >
            <Plus size={18} strokeWidth={2.5} />
            Add transaction
          </button>
        </div>
      </div>
    </section>
  );
}
