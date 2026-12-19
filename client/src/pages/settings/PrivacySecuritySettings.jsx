
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ShieldCheck,
  LockKeyhole,
  Eye,
  EyeOff,
  KeyRound,
  Monitor,
  Fingerprint,
  Download,
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
  ChevronRight,
  ShieldAlert,
  Info,
} from "lucide-react";
import api from "../../services/api";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pr-12 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-50 disabled:cursor-not-allowed disabled:bg-slate-50";

const initialForm = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

function PasswordField({
  id,
  label,
  value,
  onChange,
  visible,
  onToggle,
  autoComplete,
  disabled,
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-semibold text-slate-700"
      >
        {label}
      </label>

      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          className={inputClass}
          placeholder={`Enter ${label.toLowerCase()}`}
          required
          disabled={disabled}
        />

        <button
          type="button"
          onClick={onToggle}
          disabled={disabled}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}

function SecurityRow({ icon: Icon, title, description, children }) {
  return (
    <div className="flex flex-col gap-4 border-b border-slate-100 py-5 last:border-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
          <Icon size={20} />
        </div>

        <div>
          <h3 className="font-semibold text-slate-800">{title}</h3>
          <p className="mt-1 max-w-lg text-sm leading-5 text-slate-500">
            {description}
          </p>
        </div>
      </div>

      <div className="sm:shrink-0">{children}</div>
    </div>
  );
}

function sanitizeExportData(value) {
  const sensitiveKeys =
    /password|token|secret|authorization|cookie|credential|otp|api.?key/i;

  if (Array.isArray(value)) {
    return value.map(sanitizeExportData);
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => !sensitiveKeys.test(key))
        .map(([key, item]) => [key, sanitizeExportData(item)])
    );
  }

  return value;
}

export default function PrivacySecuritySettings() {
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);

  const [visible, setVisible] = useState({
    current: false,
    next: false,
    confirm: false,
  });

  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const passwordChecks = [
    {
      label: "At least 8 characters",
      valid: form.newPassword.length >= 8,
    },
    {
      label: "Contains an uppercase letter",
      valid: /[A-Z]/.test(form.newPassword),
    },
    {
      label: "Contains a lowercase letter",
      valid: /[a-z]/.test(form.newPassword),
    },
    {
      label: "Contains a number",
      valid: /\d/.test(form.newPassword),
    },
  ];

  const passwordValid = passwordChecks.every(
    (check) => check.valid
  );

  function updateField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setError("");
    setSuccess("");
  }

  function toggleVisibility(field) {
    setVisible((current) => ({
      ...current,
      [field]: !current[field],
    }));
  }

  function getErrorMessage(err, fallback) {
    const status = err?.response?.status;

    if (err?.response?.data?.message) {
      return err.response.data.message;
    }

    if (status === 400) {
      return "Please verify the information you entered.";
    }

    if (status === 401) {
      return "Your session may have expired or your current password is incorrect.";
    }

    if (status === 403) {
      return "You are not authorized to perform this action.";
    }

    if (status === 404) {
      return "This API endpoint is not implemented in your backend yet.";
    }

    if (status === 429) {
      return "Too many attempts. Please wait before trying again.";
    }

    return fallback;
  }

  async function handlePasswordChange(event) {
    event.preventDefault();

    if (saving) return;

    setError("");
    setSuccess("");

    if (!form.currentPassword.trim()) {
      setError("Please enter your current password.");
      return;
    }

    if (!passwordValid) {
      setError("Your new password does not meet all the requirements.");
      return;
    }

    if (form.newPassword !== form.confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    if (form.currentPassword === form.newPassword) {
      setError(
        "Choose a new password different from your current password."
      );
      return;
    }

    setSaving(true);

    try {
      await api.patch("/auth/change-password", {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });

      setForm({ ...initialForm });

      setVisible({
        current: false,
        next: false,
        confirm: false,
      });

      setSuccess("Your password has been changed successfully.");
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Could not change your password. Please try again."
        )
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleExportPrivacyData() {
    if (exporting) return;

    setError("");
    setSuccess("");
    setExporting(true);

    let objectUrl;

    try {
      const response = await api.get("/auth/me");

      const accountData = sanitizeExportData(
        response?.data ?? {}
      );

      const exportContent = {
        application: "Finora Personal Finance",
        exportType: "Account profile response",
        exportedAt: new Date().toISOString(),
        data: accountData,
      };

      const blob = new Blob(
        [JSON.stringify(exportContent, null, 2)],
        { type: "application/json" }
      );

      objectUrl = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = "finora-account-profile.json";

      document.body.appendChild(link);
      link.click();
      link.remove();

      setSuccess(
        "Account profile data downloaded successfully."
      );
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Account data could not be exported. Please verify your authenticated account endpoint."
        )
      );
    } finally {
      if (objectUrl) {
        window.setTimeout(() => {
          URL.revokeObjectURL(objectUrl);
        }, 1000);
      }

      setExporting(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-4xl">

        <button
          type="button"
          onClick={() => navigate("/settings")}
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-violet-700"
        >
          <ArrowLeft size={18} />
          Back to Settings
        </button>

        <header className="mb-8">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-violet-700">
            <ShieldCheck size={15} />
            Privacy & Security
          </div>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Protect your account
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
            Manage your password, account information and security
            preferences from one place.
          </p>
        </header>

        {(error || success) && (
          <div
            role="status"
            aria-live="polite"
            className={`mb-5 flex items-start gap-3 rounded-xl border p-4 text-sm ${
              error
                ? "border-rose-200 bg-rose-50 text-rose-800"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            {error ? (
              <AlertCircle size={19} className="mt-0.5 shrink-0" />
            ) : (
              <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
            )}

            <span>{error || success}</span>
          </div>
        )}

        {/* Security overview */}
        <section className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-violet-50 p-3 text-violet-700">
                <ShieldCheck size={25} />
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Account security
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Review the security controls available for your account.
                </p>
              </div>
            </div>
          </div>

          <div className="px-5 sm:px-7">
            <SecurityRow
              icon={LockKeyhole}
              title="Password"
              description="Update your password regularly and avoid reusing passwords."
            >
              <span className="inline-flex rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                Password protected
              </span>
            </SecurityRow>

            <SecurityRow
              icon={Fingerprint}
              title="Two-step verification"
              description="Additional sign-in verification is not connected yet."
            >
              <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
                Not configured
              </span>
            </SecurityRow>

            <SecurityRow
              icon={Download}
              title="Download account profile"
              description="Download the account information returned by your authenticated profile endpoint."
            >
              <button
                type="button"
                onClick={handleExportPrivacyData}
                disabled={exporting}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {exporting ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <Download size={16} />
                )}

                {exporting ? "Exporting..." : "Export profile"}
              </button>
            </SecurityRow>
          </div>

          <div className="border-t border-slate-100 bg-slate-50 px-5 py-4 sm:px-7">
            <div className="flex items-start gap-2.5">
              <Info
                size={17}
                className="mt-0.5 shrink-0 text-violet-600"
              />
              <p className="text-xs leading-5 text-slate-500">
                The current export uses the profile endpoint. It is not a
                complete export of transactions, budgets, banking records
                or other financial data.
              </p>
            </div>
          </div>
        </section>

        {/* Change password */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
                <KeyRound size={21} />
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Change password
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Verify your current password before choosing a new one.
                </p>
              </div>
            </div>
          </div>

          <form
            onSubmit={handlePasswordChange}
            className="space-y-5 p-5 sm:p-7"
          >
            <PasswordField
              id="current-password"
              label="Current password"
              value={form.currentPassword}
              onChange={(e) =>
                updateField("currentPassword", e.target.value)
              }
              visible={visible.current}
              onToggle={() => toggleVisibility("current")}
              autoComplete="current-password"
              disabled={saving}
            />

            <PasswordField
              id="new-password"
              label="New password"
              value={form.newPassword}
              onChange={(e) =>
                updateField("newPassword", e.target.value)
              }
              visible={visible.next}
              onToggle={() => toggleVisibility("next")}
              autoComplete="new-password"
              disabled={saving}
            />

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="mb-3 text-sm font-semibold text-slate-700">
                Password requirements
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {passwordChecks.map((check) => (
                  <div
                    key={check.label}
                    className={`flex items-center gap-2 text-xs ${
                      check.valid
                        ? "text-emerald-700"
                        : "text-slate-500"
                    }`}
                  >
                    <CheckCircle2
                      size={15}
                      className={
                        check.valid
                          ? "text-emerald-600"
                          : "text-slate-300"
                      }
                    />
                    {check.label}
                  </div>
                ))}
              </div>
            </div>

            <PasswordField
              id="confirm-password"
              label="Confirm new password"
              value={form.confirmPassword}
              onChange={(e) =>
                updateField("confirmPassword", e.target.value)
              }
              visible={visible.confirm}
              onToggle={() => toggleVisibility("confirm")}
              autoComplete="new-password"
              disabled={saving}
            />

            {form.confirmPassword && (
              <p
                className={`text-xs font-medium ${
                  form.newPassword === form.confirmPassword
                    ? "text-emerald-700"
                    : "text-rose-600"
                }`}
              >
                {form.newPassword === form.confirmPassword
                  ? "Passwords match."
                  : "Passwords do not match."}
              </p>
            )}

            <div className="flex justify-end border-t border-slate-100 pt-5">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 focus:outline-none focus:ring-4 focus:ring-violet-100 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {saving ? (
                  <LoaderCircle size={17} className="animate-spin" />
                ) : (
                  <LockKeyhole size={17} />
                )}

                {saving ? "Updating..." : "Update password"}
              </button>
            </div>
          </form>
        </section>

        {/* Security reminder */}
        <section className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <div className="flex items-start gap-3">
            <ShieldAlert
              size={21}
              className="mt-0.5 shrink-0 text-amber-700"
            />

            <div>
              <h2 className="font-semibold text-amber-900">
                Security reminder
              </h2>

              <p className="mt-1 text-sm leading-6 text-amber-800">
                Never share your password, OTP or authentication token.
                Finora support will never need your password to help you
                with your account.
              </p>
            </div>
          </div>
        </section>

        {/* Account recovery */}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-slate-100 p-2.5 text-slate-700">
              <Monitor size={20} />
            </div>

            <div className="flex-1">
              <h2 className="font-semibold text-slate-900">
                Sign-in assistance
              </h2>

              <p className="mt-1 text-sm leading-5 text-slate-500">
                Having trouble accessing your account? Use the password
                recovery page.
              </p>

              <button
                type="button"
                onClick={() => navigate("/forgot-password")}
                className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-violet-700 hover:underline"
              >
                Recover account
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
