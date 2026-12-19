
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Power,
  AlertTriangle,
  ShieldCheck,
  Clock,
  X,
  CheckCircle2,
  Info,
} from "lucide-react";

const reasons = [
  "I am taking a break",
  "I no longer need this app",
  "I have privacy concerns",
  "I am experiencing technical issues",
  "Other",
];

export default function DeactivateAccount() {
  const navigate = useNavigate();

  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [status, setStatus] = useState(null);

  function requestDeactivation(event) {
    event.preventDefault();
    setStatus(null);

    if (!reason) {
      setStatus({
        type: "error",
        text: "Please select a reason before continuing.",
      });
      return;
    }

    if (!confirmed) {
      setStatus({
        type: "error",
        text: "Please confirm that you understand the consequences.",
      });
      return;
    }

    setShowConfirm(true);
  }

  function confirmDeactivation() {
    setShowConfirm(false);

    setStatus({
      type: "error",
      text: "Account deactivation is currently unavailable because the backend deactivation service has not been connected. Your account remains active and no request has been submitted.",
    });
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-3xl">

        {/* Navigation */}
        <button
          type="button"
          onClick={() => navigate("/settings/account")}
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-violet-700"
        >
          <ArrowLeft size={18} />
          Back to Account Management
        </button>

        {/* Header */}
        <header className="mb-7">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-700">
            <Power size={22} />
          </div>

          <p className="text-sm font-semibold text-violet-700">
            Account Settings
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            Deactivate Account
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-500 sm:text-base">
            Temporarily deactivate your Finora account. Review the
            information carefully before continuing.
          </p>
        </header>

        {/* Status */}
        {status && (
          <div
            role="alert"
            aria-live="assertive"
            className="mb-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-6 text-rose-800"
          >
            <AlertTriangle size={19} className="mt-0.5 shrink-0" />
            <span>{status.text}</span>
          </div>
        )}

        {/* Important Warning */}
        <section className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <AlertTriangle
              size={23}
              className="mt-0.5 shrink-0 text-amber-700"
            />

            <div>
              <h2 className="font-bold text-amber-950">
                Before deactivating your account
              </h2>

              <ul className="mt-3 space-y-2 text-sm leading-6 text-amber-900">
                <li>
                  • You may lose access to your Finora account.
                </li>
                <li>
                  • Your transactions, budgets and financial records may
                  be retained according to the data retention policy.
                </li>
                <li>
                  • Reactivation may require additional verification.
                </li>
                <li>
                  • Deactivation is different from permanent deletion.
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Information */}
        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-lg font-bold text-slate-900">
            Understand the process
          </h2>

          <div className="mt-5 space-y-5">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                <ShieldCheck size={21} />
              </div>

              <div>
                <h3 className="font-semibold text-slate-800">
                  Your financial data
                </h3>

                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Deactivation should not automatically delete your
                  transactions, budgets or reports. Data handling must
                  be enforced by the backend.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <Clock size={21} />
              </div>

              <div>
                <h3 className="font-semibold text-slate-800">
                  Temporary action
                </h3>

                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Account deactivation is intended to be temporary.
                  Permanent deletion requires a separate process.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Form */}
        <form
          onSubmit={requestDeactivation}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
        >
          <h2 className="text-lg font-bold text-slate-900">
            Why are you leaving?
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Select a reason to help us improve Finora.
          </p>

          <fieldset className="mt-5 space-y-3">
            <legend className="mb-3 text-sm font-semibold text-slate-700">
              Select a reason
            </legend>

            {reasons.map((item) => (
              <label
                key={item}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${
                  reason === item
                    ? "border-violet-300 bg-violet-50"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="deactivationReason"
                  value={item}
                  checked={reason === item}
                  onChange={(event) => {
                    setReason(event.target.value);
                    setStatus(null);
                  }}
                  className="h-4 w-4 accent-violet-600"
                />

                <span className="text-sm font-medium text-slate-700">
                  {item}
                </span>
              </label>
            ))}
          </fieldset>

          {/* Feedback */}
          <div className="mt-6">
            <label
              htmlFor="deactivation-details"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Additional feedback
              <span className="ml-1 font-normal text-slate-400">
                (Optional)
              </span>
            </label>

            <textarea
              id="deactivation-details"
              value={details}
              onChange={(event) => setDetails(event.target.value)}
              maxLength={1000}
              rows={4}
              placeholder="Tell us more about your experience..."
              className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-50"
            />

            <p className="mt-1 text-right text-xs text-slate-400">
              {details.length}/1000
            </p>
          </div>

          {/* Confirmation */}
          <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(event) => {
                setConfirmed(event.target.checked);
                setStatus(null);
              }}
              className="mt-1 h-4 w-4 shrink-0 accent-violet-600"
            />

            <span className="text-sm leading-6 text-slate-600">
              I understand that deactivation may restrict access to my
              account and that my financial records may be retained
              according to the application's data policy.
            </span>
          </label>

          {/* Actions */}
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            <button
              type="button"
              onClick={() => navigate("/settings/account")}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-amber-700 focus:outline-none focus:ring-4 focus:ring-amber-100"
            >
              <Power size={17} />
              Continue
            </button>
          </div>
        </form>

        {/* Backend status notice */}
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">
          <Info size={19} className="mt-0.5 shrink-0 text-blue-700" />

          <p className="text-xs leading-5 text-blue-900">
            Account deactivation is not yet connected to the server.
            Submitting this form will not change your account status.
          </p>
        </div>
      </div>

      {/* Confirmation Dialog */}
      {showConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowConfirm(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="deactivate-confirm-title"
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-start justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <Power size={23} />
              </div>

              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                aria-label="Close confirmation"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>

            <h2
              id="deactivate-confirm-title"
              className="text-xl font-bold text-slate-900"
            >
              Review your request
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              You selected: <strong>{reason}</strong>
            </p>

            {details.trim() && (
              <div className="mt-3 rounded-xl bg-slate-50 p-3">
                <p className="text-xs font-semibold text-slate-500">
                  Additional feedback
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
                  {details.trim()}
                </p>
              </div>
            )}

            <p className="mt-4 text-sm leading-6 text-amber-800">
              The server-side deactivation service is not connected yet.
              No account changes will be made.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Go Back
              </button>

              <button
                type="button"
                onClick={confirmDeactivation}
                className="rounded-xl bg-amber-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-amber-700"
              >
                Acknowledge
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
