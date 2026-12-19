
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Wallet,
  Mail,
  ArrowLeft,
  ArrowRight,
  LoaderCircle,
  ShieldCheck,
  CircleCheck,
  AlertCircle,
  KeyRound,
  RefreshCw,
} from "lucide-react";

import api from "../services/api";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getErrorMessage(error) {
  const status = error?.response?.status;

  if (status === 429) {
    return "Too many requests. Please wait a while before trying again.";
  }

  if (status === 400) {
    return (
      error?.response?.data?.message ||
      "Please check the email address and try again."
    );
  }

  if (!error?.response) {
    return "Unable to connect to the server. Check your internet connection.";
  }

  return "Unable to process your request. Please try again later.";
}

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) return;

    setError("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setError("Please enter your email address.");
      return;
    }

    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);

    try {
      await api.post("/auth/forgot-password", {
        email: cleanEmail,
      });

      setEmail(cleanEmail);
      setSuccess(true);
    } catch (err) {
      console.error("Forgot password request failed:", err);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  function handleTryAnotherEmail() {
    if (loading) return;

    setSuccess(false);
    setError("");
    setEmail("");
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-4 py-10 sm:px-6">

      {/* Subtle background decoration */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-violet-100/70 blur-3xl"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-slate-200/70 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-[440px]">

        {/* Brand */}
        <Link
          to="/"
          aria-label="Finora home"
          className="mb-8 flex items-center justify-center gap-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-4"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-700 text-white shadow-md shadow-violet-900/15">
            <Wallet size={25} strokeWidth={2.2} />
          </div>

          <span className="text-2xl font-extrabold tracking-tight text-slate-900">
            Finora
            <span className="text-violet-700">.</span>
          </span>
        </Link>

        {/* Main Card */}
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60">

          <div className="p-6 sm:p-9">

            {/* Icon */}
            <div className="mb-6 flex justify-center">
              <div
                className={`relative flex h-[72px] w-[72px] items-center justify-center rounded-3xl ${
                  success
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-violet-50 text-violet-700"
                }`}
              >
                {success ? (
                  <CircleCheck size={34} strokeWidth={1.8} />
                ) : (
                  <KeyRound size={32} strokeWidth={1.8} />
                )}

                {!success && (
                  <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-violet-700 text-white">
                    <Mail size={12} />
                  </span>
                )}
              </div>
            </div>

            {/* Heading */}
            <div className="mb-8 text-center">
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-violet-700">
                Account Recovery
              </p>

              <h1 className="text-[28px] font-extrabold tracking-tight text-slate-900 sm:text-[32px]">
                {success ? "Check your email" : "Forgot password?"}
              </h1>

              <p className="mx-auto mt-3 max-w-[320px] text-sm leading-6 text-slate-500">
                {success
                  ? "If an account matches that email, password reset instructions will be sent to your inbox."
                  : "Enter the email address associated with your Finora account to receive password reset instructions."}
              </p>
            </div>

            {/* Success State */}
            {success ? (
              <div className="space-y-5">

                <div
                  role="status"
                  aria-live="polite"
                  className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4"
                >
                  <div className="flex items-start gap-3">
                    <CircleCheck
                      size={20}
                      className="mt-0.5 shrink-0 text-emerald-600"
                    />

                    <div className="min-w-0">
                      <p className="text-sm font-bold text-emerald-800">
                        Reset request submitted
                      </p>

                      <p className="mt-1 break-all text-sm leading-5 text-emerald-700">
                        Email entered: {email}
                      </p>

                      <p className="mt-2 text-xs leading-5 text-emerald-700">
                        Check your inbox and spam folder for the reset
                        instructions. If you do not receive an email,
                        you can try again later.
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleTryAnotherEmail}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-bold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-800 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2"
                >
                  <RefreshCw size={17} />
                  Try another email
                </button>

                <Link
                  to="/login"
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-700 px-4 py-4 text-sm font-bold text-white shadow-md shadow-violet-900/15 transition hover:bg-violet-800 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2"
                >
                  Back to sign in
                  <ArrowRight size={18} />
                </Link>
              </div>
            ) : (

              /* Reset Request Form */
              <form
                onSubmit={handleSubmit}
                className="space-y-5"
                noValidate
              >
                <div>
                  <label
                    htmlFor="forgot-email"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Email address
                  </label>

                  <div className="group relative">
                    <Mail
                      size={19}
                      className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 transition group-focus-within:text-violet-700"
                    />

                    <input
                      id="forgot-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        setError("");
                      }}
                      required
                      disabled={loading}
                      aria-invalid={Boolean(error)}
                      aria-describedby={error ? "forgot-error" : undefined}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 py-4 pl-12 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-500/10 disabled:cursor-not-allowed disabled:opacity-60"
                    />
                  </div>
                </div>

                {error && (
                  <div
                    id="forgot-error"
                    role="alert"
                    className="flex items-start gap-3 rounded-2xl border border-rose-100 bg-rose-50 p-3.5 text-sm text-rose-700"
                  >
                    <AlertCircle
                      size={19}
                      className="mt-0.5 shrink-0"
                    />

                    <p className="leading-5">{error}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="group flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-violet-700 px-5 py-4 text-sm font-bold text-white shadow-md shadow-violet-900/15 transition hover:bg-violet-800 active:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <LoaderCircle
                        size={19}
                        className="animate-spin"
                      />
                      Sending request...
                    </>
                  ) : (
                    <>
                      Send reset link

                      <ArrowRight
                        size={18}
                        className="transition-transform group-hover:translate-x-1"
                      />
                    </>
                  )}
                </button>
              </form>
            )}

            {!success && (
              <div className="mt-7 text-center">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-violet-700 focus:outline-none focus:underline"
                >
                  <ArrowLeft size={17} />
                  Back to sign in
                </Link>
              </div>
            )}
          </div>

          {/* Security Footer */}
          <div className="flex items-center justify-center gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-4 text-center text-xs font-medium leading-5 text-slate-500 sm:px-6">
            <ShieldCheck
              size={17}
              className="shrink-0 text-emerald-600"
            />

            Your account security matters to us.
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-slate-400">
          Finora Personal Finance · Track smarter. Spend better.
        </p>
      </div>
    </main>
  );
}
