
import { AlertCircle, X } from "lucide-react";

export default function ErrorMessage({
  title = "Something went wrong",
  message = "Please try again.",
  onDismiss,
  className = "",
}) {
  if (!message) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`relative flex min-w-0 items-start gap-3 overflow-hidden rounded-xl border border-rose-200/80 bg-rose-50/80 p-4 shadow-sm shadow-rose-100/40 ${className}`}
    >
      {/* Left accent */}
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-0 top-0 w-1 rounded-l-xl bg-rose-500"
      />

      {/* Error icon */}
      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-rose-600 ring-1 ring-rose-100">
        <AlertCircle size={19} strokeWidth={2} />
      </div>

      {/* Error content */}
      <div className="min-w-0 flex-1 py-0.5">
        {title && (
          <p className="text-sm font-bold leading-5 text-rose-800">
            {title}
          </p>
        )}

        <p
          className={`break-words text-sm leading-6 text-rose-700 ${
            title ? "mt-1" : ""
          }`}
        >
          {message}
        </p>
      </div>

      {/* Dismiss button */}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss error message"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-rose-500 transition-colors hover:bg-rose-100 hover:text-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-1"
        >
          <X size={17} />
        </button>
      )}
    </div>
  );
}
