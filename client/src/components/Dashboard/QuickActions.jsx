
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  ReceiptText,
  ArrowRight,
  LoaderCircle,
  Wallet,
} from "lucide-react";

const actions = [
  {
    id: "income",
    title: "Add Income",
    description: "Record money received",
    icon: ArrowDownLeft,
    iconClass: "bg-emerald-50 text-emerald-600",
    hoverClass: "hover:border-emerald-200 hover:bg-emerald-50/40",
    accentClass: "group-hover:bg-emerald-500",
    arrowClass: "group-hover:text-emerald-600",
  },
  {
    id: "expense",
    title: "Add Expense",
    description: "Track your spending",
    icon: ArrowUpRight,
    iconClass: "bg-rose-50 text-rose-600",
    hoverClass: "hover:border-rose-200 hover:bg-rose-50/40",
    accentClass: "group-hover:bg-rose-500",
    arrowClass: "group-hover:text-rose-600",
  },
  {
    id: "transactions",
    title: "All Transactions",
    description: "View your complete activity",
    icon: ReceiptText,
    iconClass: "bg-violet-50 text-violet-600",
    hoverClass: "hover:border-violet-200 hover:bg-violet-50/40",
    accentClass: "group-hover:bg-violet-500",
    arrowClass: "group-hover:text-violet-600",
  },
];

export default function QuickActions({
  onAddTransaction,
  onAddIncome,
  onAddExpense,
  disabled = false,
}) {
  const navigate = useNavigate();
  const [activeAction, setActiveAction] = useState(null);

  const handleAction = async (action) => {
    if (disabled || activeAction) return;

    if (action === "transactions") {
      navigate("/transactions");
      return;
    }

    const callback =
      action === "income" ? onAddIncome : onAddExpense;

    try {
      setActiveAction(action);

      if (callback) {
        await callback();
      } else if (onAddTransaction) {
        await onAddTransaction({ type: action });
      } else {
        console.warn(
          `QuickActions: No callback provided for ${action}.`
        );
      }
    } catch (error) {
      console.error(
        `Unable to open ${action} action:`,
        error
      );
    } finally {
      setActiveAction(null);
    }
  };

  const isBusy = Boolean(activeAction);

  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-6">
      {/* Header */}
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 ring-1 ring-violet-100">
              <Wallet size={19} strokeWidth={2} />
            </div>

            <div>
              <h2 className="text-base font-bold tracking-tight text-slate-900">
                Quick Actions
              </h2>
              <p className="mt-0.5 text-xs font-medium text-slate-400">
                Manage your finances
              </p>
            </div>
          </div>

          <p className="mt-3 text-sm leading-5 text-slate-500">
            Manage your money in just a few clicks.
          </p>
        </div>

        <span className="hidden rounded-full bg-slate-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 sm:inline-flex">
          Shortcuts
        </span>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1">
        {actions.map((action) => {
          const Icon = action.icon;
          const isActive = activeAction === action.id;
          const isDisabled = disabled || isBusy;

          return (
            <button
              key={action.id}
              type="button"
              onClick={() => handleAction(action.id)}
              disabled={isDisabled}
              aria-label={action.title}
              aria-busy={isActive}
              className={`group relative flex min-h-[76px] min-w-0 items-center gap-3 overflow-hidden rounded-xl border border-slate-200 bg-white p-3.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 ${action.hoverClass}`}
            >
              {/* Left accent */}
              <span
                aria-hidden="true"
                className={`absolute bottom-3 left-0 top-3 w-0.5 rounded-r-full bg-transparent transition-colors ${action.accentClass}`}
              />

              {/* Icon */}
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${action.iconClass}`}
              >
                {isActive ? (
                  <LoaderCircle
                    size={21}
                    className="animate-spin"
                  />
                ) : (
                  <Icon size={21} strokeWidth={2} />
                )}
              </div>

              {/* Text */}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-800">
                  {action.title}
                </p>

                <p className="mt-1 truncate text-xs leading-5 text-slate-500">
                  {isActive
                    ? "Please wait..."
                    : action.description}
                </p>
              </div>

              {/* Action indicator */}
              {action.id === "transactions" ? (
                <ArrowRight
                  size={17}
                  aria-hidden="true"
                  className={`shrink-0 text-slate-400 transition-all duration-200 group-hover:translate-x-1 ${action.arrowClass}`}
                />
              ) : isActive ? (
                <LoaderCircle
                  size={17}
                  aria-hidden="true"
                  className="shrink-0 animate-spin text-violet-600"
                />
              ) : (
                <Plus
                  size={17}
                  aria-hidden="true"
                  className={`shrink-0 text-slate-400 transition-colors ${action.arrowClass}`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Loading announcement */}
      <span className="sr-only" role="status" aria-live="polite">
        {activeAction
          ? `Opening ${activeAction} form`
          : ""}
      </span>
    </section>
  );
}
