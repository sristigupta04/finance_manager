
import { useEffect, useRef } from "react";
import {
  AlertTriangle,
  X,
  LoaderCircle,
  ShieldAlert,
  Info,
} from "lucide-react";

export default function ConfirmDialog({
  open,
  title = "Are you sure?",
  description = "This action cannot be undone.",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
  loading = false,
  variant = "danger",
}) {
  const dialogRef = useRef(null);
  const cancelButtonRef = useRef(null);
  const previousActiveElementRef = useRef(null);

  const isDanger = variant === "danger";

  useEffect(() => {
    if (!open) return;

    previousActiveElementRef.current = document.activeElement;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = requestAnimationFrame(() => {
      cancelButtonRef.current?.focus();
    });

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();

        if (!loading) {
          onCancel?.();
        }

        return;
      }

      if (event.key !== "Tab") return;

      const dialog = dialogRef.current;

      if (!dialog) return;

      const focusableElements = dialog.querySelectorAll(
        'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
      );

      const elements = Array.from(focusableElements).filter(
        (element) => !element.hasAttribute("hidden")
      );

      if (!elements.length) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const firstElement = elements[0];
      const lastElement = elements[elements.length - 1];

      if (event.shiftKey) {
        if (
          document.activeElement === firstElement ||
          !dialog.contains(document.activeElement)
        ) {
          event.preventDefault();
          lastElement.focus();
        }
      } else if (
        document.activeElement === lastElement ||
        !dialog.contains(document.activeElement)
      ) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      cancelAnimationFrame(focusTimer);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;

      const previousElement = previousActiveElementRef.current;

      if (previousElement?.isConnected) {
        previousElement.focus();
      }
    };
  }, [open, loading, onCancel]);

  if (!open) return null;

  const isDangerVariant = isDanger;

  const styles = isDangerVariant
    ? {
        icon: "bg-rose-50 text-rose-600 ring-rose-100",
        button:
          "bg-rose-600 hover:bg-rose-700 focus-visible:ring-rose-500",
        accent: "bg-rose-500",
        heading: "text-rose-700",
        iconComponent: ShieldAlert,
      }
    : {
        icon: "bg-violet-50 text-violet-600 ring-violet-100",
        button:
          "bg-violet-600 hover:bg-violet-700 focus-visible:ring-violet-500",
        accent: "bg-violet-500",
        heading: "text-violet-700",
        iconComponent: Info,
      };

  const StatusIcon = styles.iconComponent;

  const handleBackdropClick = (event) => {
    if (
      event.target === event.currentTarget &&
      !loading
    ) {
      onCancel?.();
    }
  };

  const handleConfirm = () => {
    if (loading) return;
    onConfirm?.();
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm animate-in fade-in duration-200"
      onMouseDown={handleBackdropClick}
    >
      <section
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-description"
        aria-busy={loading}
        tabIndex={-1}
        className="relative my-auto w-full max-w-[420px] overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl outline-none animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Top accent */}
        <div className={`h-1 w-full ${styles.accent}`} />

        <div className="p-5 sm:p-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ring-1 ${styles.icon}`}
            >
              <StatusIcon size={23} />
            </div>

            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              aria-label="Close confirmation dialog"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <X size={19} />
            </button>
          </div>

          {/* Content */}
          <div className="mt-5">
            <p
              className={`text-[10px] font-bold uppercase tracking-[0.16em] ${styles.heading}`}
            >
              Confirmation required
            </p>

            <h2
              id="confirm-dialog-title"
              className="mt-2 text-xl font-extrabold tracking-tight text-slate-900"
            >
              {title}
            </h2>

            <p
              id="confirm-dialog-description"
              className="mt-2 text-sm leading-6 text-slate-500"
            >
              {description}
            </p>
          </div>

          {/* Actions */}
          <div className="mt-7 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <button
              ref={cancelButtonRef}
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {cancelLabel}
            </button>

            <button
              type="button"
              onClick={handleConfirm}
              disabled={loading}
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${styles.button}`}
            >
              {loading ? (
                <>
                  <LoaderCircle size={16} className="animate-spin" />
                  Please wait...
                </>
              ) : (
                <>
                  {isDangerVariant && (
                    <AlertTriangle size={16} />
                  )}
                  {confirmLabel}
                </>
              )}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
