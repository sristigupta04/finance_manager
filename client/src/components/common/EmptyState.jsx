
import { ReceiptText, ArrowRight } from "lucide-react";

export default function EmptyState({
  icon: Icon = ReceiptText,
  title = "Nothing here yet",
  description = "Your data will appear here when you add your first record.",
  actionLabel,
  onAction,
  className = "",
}) {
  const hasAction = Boolean(actionLabel && onAction);

  return (
    <div
      className={`relative flex min-h-64 w-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-10 text-center sm:px-8 ${className}`}
    >
      {/* Subtle background decoration */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-violet-50/70 blur-3xl"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-14 -left-12 h-36 w-36 rounded-full bg-indigo-50/60 blur-3xl"
      />

      {/* Icon */}
      <div className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-indigo-50 text-violet-600 shadow-sm shadow-violet-100/50">
        <Icon
          size={28}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </div>

      {/* Content */}
      <div className="relative max-w-md">
        <h3 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
          {title}
        </h3>

        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
          {description}
        </p>
      </div>

      {/* Optional action */}
      {hasAction && (
        <button
          type="button"
          onClick={onAction}
          className="relative mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-violet-200 transition-all duration-200 hover:-translate-y-0.5 hover:bg-violet-700 hover:shadow-md hover:shadow-violet-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 active:translate-y-0"
        >
          {actionLabel}
          <ArrowRight size={16} />
        </button>
      )}

      {/* Helpful hint when no action exists */}
      {!hasAction && (
        <span className="relative mt-5 text-xs font-medium text-slate-400">
          Your records will show up here.
        </span>
      )}
    </div>
  );
}
