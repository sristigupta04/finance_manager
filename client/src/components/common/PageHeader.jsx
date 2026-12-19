
import { Plus, ChevronRight } from "lucide-react";

export default function PageHeader({
  title = "Page Title",
  description,
  actionLabel,
  onAction,
  actionIcon: ActionIcon = Plus,
  children,
  className = "",
}) {
  return (
    <header
      className={`mb-6 flex min-w-0 flex-col gap-5 sm:flex-row sm:items-center sm:justify-between ${className}`}
    >
      {/* Page information */}
      <div className="min-w-0 flex-1">
        {/* Eyebrow */}
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-violet-600">
          <span className="h-1.5 w-1.5 rounded-full bg-violet-500" />
          <span>FINORA WORKSPACE</span>
          <ChevronRight size={13} className="text-slate-300" />
          <span className="truncate text-slate-400">
            {title}
          </span>
        </div>

        <h1 className="break-words text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[28px]">
          {title}
        </h1>

        {description && (
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">
            {description}
          </p>
        )}
      </div>

      {/* Page actions */}
      {(children || actionLabel) && (
        <div className="flex w-full shrink-0 flex-wrap items-center gap-2.5 sm:w-auto sm:justify-end">
          {children}

          {actionLabel && (
            <button
              type="button"
              onClick={onAction}
              disabled={!onAction}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-violet-200 transition-all duration-200 hover:-translate-y-0.5 hover:bg-violet-700 hover:shadow-md hover:shadow-violet-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 sm:w-auto"
            >
              <ActionIcon size={18} strokeWidth={2.2} />
              {actionLabel}
            </button>
          )}
        </div>
      )}
    </header>
  );
}
