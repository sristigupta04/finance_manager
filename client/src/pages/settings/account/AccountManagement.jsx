
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/Authcontext";
import {
  ArrowLeft,
  UserRound,
  ShieldCheck,
  Power,
  Trash2,
  LogOut,
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
  X,
  Settings,
  LockKeyhole,
} from "lucide-react";

export default function AccountManagement() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [showLogout, setShowLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  const name = user?.name || user?.username || "Your account";
  const email = user?.email || "Email not available";
  const avatar = user?.avatar;

  const initial = name.trim().charAt(0).toUpperCase() || "U";

  const options = [
    {
      title: "Personal information",
      description: "Update your name, email and profile details.",
      icon: UserRound,
      action: () => navigate("/settings/profile"),
      color: "violet",
    },
    {
      title: "Privacy & security",
      description: "Manage your password and account security.",
      icon: ShieldCheck,
      action: () => navigate("/settings/privacy"),
      color: "blue",
    },
    {
      title: "Deactivate account",
      description: "Temporarily disable access to your account.",
      icon: Power,
      action: () => navigate("/settings/account/deactivate"),
      color: "amber",
    },
    {
      title: "Delete account",
      description: "Permanently delete your account and associated data.",
      icon: Trash2,
      action: () => navigate("/settings/account/delete"),
      color: "red",
    },
  ];

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);
    setError("");

    try {
      if (typeof logout !== "function") {
        throw new Error("Logout function is unavailable.");
      }

      await logout();

      setShowLogout(false);
      navigate("/login", { replace: true });
    } catch (err) {
      setError(
        err?.message || "Unable to sign out. Please try again."
      );
      setLoggingOut(false);
    }
  }

  function closeLogoutDialog() {
    if (loggingOut) return;
    setShowLogout(false);
  }

  const iconStyles = {
    violet: "bg-violet-50 text-violet-700",
    blue: "bg-blue-50 text-blue-700",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-rose-50 text-rose-700",
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-4xl">

        {/* Back Navigation */}
        <button
          type="button"
          onClick={() => navigate("/settings")}
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-violet-700"
        >
          <ArrowLeft size={18} />
          Back to Settings
        </button>

        {/* Header */}
        <header className="mb-8">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-violet-100 bg-violet-50 text-violet-700">
            <Settings size={21} />
          </div>

          <p className="text-sm font-semibold text-violet-700">
            Account Settings
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Account Management
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
            Manage your personal information, security preferences
            and account access from one place.
          </p>
        </header>

        {/* Error */}
        {error && (
          <div
            role="alert"
            aria-live="assertive"
            className="mb-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Profile Overview */}
        <section className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
            <h2 className="font-bold text-slate-900">
              Account Overview
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Your current Finora account information.
            </p>
          </div>

          <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-violet-100 bg-violet-50 text-2xl font-bold text-violet-700">
              {avatar ? (
                <img
                  src={avatar}
                  alt={`${name}'s profile`}
                  className="h-full w-full object-cover"
                />
              ) : (
                initial
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="break-words text-xl font-bold text-slate-900">
                  {name}
                </h2>

                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 size={13} />
                  Signed in
                </span>
              </div>

              <p className="mt-1 break-all text-sm text-slate-500">
                {email}
              </p>

              <p className="mt-2 text-xs text-slate-400">
                Finora Personal Finance
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate("/settings/profile")}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
            >
              <UserRound size={16} />
              Edit Profile
            </button>
          </div>
        </section>

        {/* Account Options */}
        <section className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
            <h2 className="font-bold text-slate-900">
              Manage Your Account
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Manage your profile, security and account preferences.
            </p>
          </div>

          <div>
            {options.map((option, index) => {
              const Icon = option.icon;

              return (
                <button
                  key={option.title}
                  type="button"
                  onClick={option.action}
                  className={`group flex w-full items-center gap-4 px-5 py-5 text-left transition hover:bg-slate-50 sm:px-6 ${
                    index !== options.length - 1
                      ? "border-b border-slate-100"
                      : ""
                  }`}
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconStyles[option.color]}`}
                  >
                    <Icon size={20} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3
                      className={`font-semibold ${
                        option.color === "red"
                          ? "text-rose-700"
                          : "text-slate-800"
                      }`}
                    >
                      {option.title}
                    </h3>

                    <p className="mt-1 text-sm leading-5 text-slate-500">
                      {option.description}
                    </p>
                  </div>

                  <ChevronRight
                    size={19}
                    className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-violet-600"
                  />
                </button>
              );
            })}
          </div>
        </section>

        {/* Sign Out */}
        <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <LogOut size={20} />
            </div>

            <div>
              <h2 className="font-bold text-slate-900">
                Sign out
              </h2>

              <p className="mt-1 text-sm leading-5 text-slate-500">
                End your current Finora session on this device.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setError("");
              setShowLogout(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-50"
          >
            <LogOut size={17} />
            Sign out
          </button>
        </section>

        {/* Security Note */}
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <LockKeyhole size={18} className="mt-0.5 shrink-0 text-slate-500" />
          <p className="text-xs leading-5 text-slate-500">
            Keep your login credentials private. Never share your password
            or verification codes with anyone.
          </p>
        </div>
      </div>

      {/* Logout Confirmation */}
      {showLogout && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeLogoutDialog();
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") closeLogoutDialog();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-heading"
            aria-describedby="logout-description"
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-start justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <LogOut size={22} />
              </div>

              <button
                type="button"
                disabled={loggingOut}
                onClick={closeLogoutDialog}
                aria-label="Close dialog"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            <h2
              id="logout-heading"
              className="text-xl font-bold text-slate-900"
            >
              Sign out of your account?
            </h2>

            <p
              id="logout-description"
              className="mt-2 text-sm leading-6 text-slate-500"
            >
              You will need to sign in again to access your expenses,
              budgets and financial information.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={loggingOut}
                onClick={closeLogoutDialog}
                className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogout}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <LogOut size={16} />
                {loggingOut ? "Signing out..." : "Yes, sign out"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
