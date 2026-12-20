
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Trash2,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  X,
  LockKeyhole,
  FileText,
  Info,
} from "lucide-react";

const reasons = [
  "I no longer need this app",
  "I am switching to another service",
  "I have privacy concerns",
  "I am experiencing technical issues",
  "Other",
];

export default function DeleteAccount() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null);

  function handleContinue(event) {
    event.preventDefault();
    setStatus(null);

    const cleanEmail = email.trim();

    if (!cleanEmail) {
      setStatus({
        type: "error",
        text: "Please enter your account email address.",
      });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setStatus({
        type: "error",
        text: "Please enter a valid email address.",
      });
      return;
    }

    if (!reason) {
      setStatus({
        type: "error",
        text: "Please select a reason for deleting your account.",
      });
      return;
    }

    if (!acknowledged) {
      setStatus({
        type: "error",
        text: "Please acknowledge the consequences before continuing.",
      });
      return;
    }

    setEmail(cleanEmail);
    setShowConfirm(true);
  }

  function handleDeleteRequest() {
    if (busy) return;

    setBusy(true);
    setShowConfirm(false);

    setStatus({
      type: "error",
      text: "Permanent account deletion is not connected to the backend yet. Your account has NOT been deleted. No deletion request was submitted.",
    });

    setBusy(false);
  }

  function closeDialog() {
    if (!busy) setShowConfirm(false);
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-3xl">

        {/* Back Navigation */}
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
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700">
            <Trash2 size={22} />
          </div>

          <p className="text-sm font-semibold text-violet-700">
            Account Settings
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Delete Account
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-500 sm:text-base">
            Permanently deleting an account is a serious action.
            Review the information below before continuing.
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

        {/* Permanent Deletion Warning */}
        <section className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <ShieldAlert
              size={24}
              className="mt-0.5 shrink-0 text-rose-700"
            />

            <div>
              <h2 className="font-bold text-rose-950">
                Permanent account deletion
              </h2>

              <p className="mt-2 text-sm leading-6 text-rose-900">
                A fully implemented deletion process may permanently
                remove your profile and associated financial information.
                Some records may need to be retained under applicable
                legal or data-retention requirements.
              </p>
            </div>
          </div>
        </section>

        {/* Before Deletion */}
        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-bold text-slate-900">
            Before deleting your account
          </h2>

          <div className="mt-5 space-y-5">
            <InfoRow
              icon={<FileText size={20} />}
              title="Export your financial records"
              description="Download any transaction history, budgets or reports you want to keep."
            />

            <InfoRow
              icon={<CheckCircle2 size={20} />}
              title="Review shared expenses"
              description="Check whether other users or shared financial records depend on your account."
            />

            <InfoRow
              icon={<LockKeyhole size={20} />}
              title="Verify your identity"
              description="A real deletion request must be authenticated and verified by the server."
            />
          </div>

          <button
            type="button"
            onClick={() => navigate("/reports")}
            className="mt-6 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
          >
            View Reports
          </button>
        </section>

        {/* Deletion Form */}
        <form
          onSubmit={handleContinue}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
        >
          <h2 className="text-lg font-bold text-slate-900">
            Deletion Request
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Confirm your details before reviewing the final warning.
          </p>

          {/* Email */}
          <div className="mt-6">
            <label
              htmlFor="delete-email"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Account email address
            </label>

            <input
              id="delete-email"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setStatus(null);
              }}
              placeholder="Enter your account email"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-50"
            />

            <p className="mt-2 text-xs leading-5 text-slate-400">
              Entering an email address does not independently verify
              your identity.
            </p>
          </div>

          {/* Reason */}
          <div className="mt-5">
            <label
              htmlFor="delete-reason"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Why are you leaving?
            </label>

            <select
              id="delete-reason"
              required
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setStatus(null);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-50"
            >
              <option value="">Select a reason</option>

              {reasons.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          {/* Acknowledgement */}
          <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-xl border border-rose-100 bg-rose-50/50 p-4">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(event) => {
                setAcknowledged(event.target.checked);
                setStatus(null);
              }}
              className="mt-1 h-4 w-4 shrink-0 accent-rose-600"
            />

            <span className="text-sm leading-6 text-slate-700">
              I understand that permanent deletion may remove my account
              and associated information, subject to the application's
              data-retention policy.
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
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-700 focus:outline-none focus:ring-4 focus:ring-rose-100"
            >
              <Trash2 size={17} />
              Continue to Confirmation
            </button>
          </div>
        </form>

        {/* Backend Notice */}
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">
          <Info size={19} className="mt-0.5 shrink-0 text-blue-700" />

          <p className="text-xs leading-5 text-blue-900">
            Permanent account deletion is not yet connected to the
            backend. Your account remains active until a verified
            server-side deletion process is implemented.
          </p>
        </div>
      </div>

      {/* Final Confirmation Dialog */}
      {showConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeDialog();
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-confirm-title"
            aria-describedby="delete-confirm-description"
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-start justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
                <Trash2 size={23} />
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={closeDialog}
                aria-label="Close confirmation"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            <h2
              id="delete-confirm-title"
              className="text-xl font-bold text-slate-900"
            >
              Are you absolutely sure?
            </h2>

            <p
              id="delete-confirm-description"
              className="mt-3 break-words text-sm leading-6 text-slate-500"
            >
              Account email: <strong>{email}</strong>
            </p>

            <div className="mt-4 rounded-xl border border-rose-100 bg-rose-50 p-4">
              <p className="text-sm leading-6 text-rose-800">
                Permanent deletion is not connected yet. Confirming
                this step will not delete your account or submit a
                deletion request.
              </p>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={busy}
                onClick={closeDialog}
                className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Go Back
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={handleDeleteRequest}
                className="rounded-xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? "Processing..." : "Acknowledge"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

function InfoRow({ icon, title, description }) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
        {icon}
      </div>

      <div>
        <h3 className="font-semibold text-slate-800">{title}</h3>
        <p className="mt-1 text-sm leading-6 text-slate-500">
          {description}
        </p>
      </div>
    </div>
  );
}
