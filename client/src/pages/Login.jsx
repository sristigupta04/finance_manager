
import { useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import {
  Wallet,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  AlertCircle,
  ShieldCheck,
  ChartNoAxesCombined,
  CheckCircle2,
} from "lucide-react";

import { useAuth } from "../context/Authcontext";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getLoginError(error) {
  const status = error?.response?.status;

  if (status === 401 || status === 400) {
    return "Incorrect email or password. Please check your credentials.";
  }

  if (status === 403) {
    return (
      error?.response?.data?.message ||
      "Your account cannot sign in right now. Please contact support."
    );
  }

  if (status === 429) {
    return "Too many login attempts. Please wait before trying again.";
  }

  if (!error?.response) {
    return "Unable to connect to the server. Check your internet connection.";
  }

  return "Login failed. Please try again.";
}

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  const { login, loading: authLoading } = useAuth();

  const loading = authLoading || submitting;

  const registeredSuccessfully =
    location.state?.registered === true;

  const registeredEmail =
    typeof location.state?.email === "string"
      ? location.state.email
      : "";

  // Prevent open redirects: only allow internal application paths.
  function getSafeDestination() {
    const requestedPath = location.state?.from;

    const destination =
      typeof requestedPath === "string"
        ? requestedPath
        : requestedPath?.pathname;

    if (
      typeof destination === "string" &&
      destination.startsWith("/") &&
      !destination.startsWith("//") &&
      destination !== "/login" &&
      destination !== "/register"
    ) {
      return destination;
    }

    return "/dashboard";
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) return;

    setError("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setError("Please enter your email and password.");
      return;
    }

    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setSubmitting(true);

    try {
      const result = await login(cleanEmail, password);

      if (!result?.success) {
        setError(
          result?.message ||
            "Login failed. Please check your credentials."
        );
        return;
      }

      navigate(getSafeDestination(), {
        replace: true,
      });
    } catch (err) {
      console.error("Login failed:", err);
      setError(getLoginError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">

      {/* Background Decoration */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-violet-100/70 blur-3xl"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -right-28 h-96 w-96 rounded-full bg-slate-200/70 blur-3xl"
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

          <span className="text-[25px] font-extrabold tracking-tight text-slate-900">
            Finora
            <span className="text-violet-700">.</span>
          </span>
        </Link>

        {/* Login Card */}
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60">

          <div className="p-6 sm:p-9">

            {/* Heading */}
            <div className="mb-8 text-center">
              <div className="relative mx-auto mb-5 flex h-[68px] w-[68px] items-center justify-center rounded-3xl bg-violet-50 text-violet-700">
                <LockKeyhole size={29} strokeWidth={1.8} />

                <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-violet-700 text-white">
                  <ShieldCheck size={12} />
                </span>
              </div>

              <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-violet-700">
                Welcome back
              </p>

              <h1 className="text-[28px] font-extrabold tracking-tight text-slate-900 sm:text-[32px]">
                Sign in to Finora
              </h1>

              <p className="mx-auto mt-3 max-w-[310px] text-sm leading-6 text-slate-500">
                Take control of your money. Your financial overview
                is just a sign-in away.
              </p>
            </div>

            {/* Registration Success */}
            {registeredSuccessfully && (
              <div
                role="status"
                aria-live="polite"
                className="mb-5 flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-3.5 text-sm text-emerald-700"
              >
                <CheckCircle2
                  size={19}
                  className="mt-0.5 shrink-0"
                />

                <div className="min-w-0">
                  <p className="font-semibold">
                    Account created successfully!
                  </p>

                  <p className="mt-1 text-xs leading-5">
                    Please sign in to continue.
                  </p>

                  {registeredEmail && (
                    <p className="mt-1 break-all text-xs">
                      Registered email: {registeredEmail}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Login Form */}
            <form
              onSubmit={handleSubmit}
              className="space-y-5"
              noValidate
            >

              {/* Email */}
              <div>
                <label
                  htmlFor="login-email"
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
                    id="login-email"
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
                    aria-describedby={error ? "login-error" : undefined}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 py-4 pl-12 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-500/10 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label
                    htmlFor="login-password"
                    className="text-sm font-semibold text-slate-700"
                  >
                    Password
                  </label>

                  <Link
                    to="/forgot-password"
                    className="text-xs font-bold text-violet-700 transition hover:text-violet-900 hover:underline sm:text-sm"
                  >
                    Forgot password?
                  </Link>
                </div>

                <div className="group relative">
                  <LockKeyhole
                    size={19}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 transition group-focus-within:text-violet-700"
                  />

                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setError("");
                    }}
                    required
                    disabled={loading}
                    aria-invalid={Boolean(error)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 py-4 pl-12 pr-12 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-500/10 disabled:cursor-not-allowed disabled:opacity-60"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword((previous) => !previous)
                    }
                    disabled={loading}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    aria-pressed={showPassword}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl p-2 text-slate-400 transition hover:bg-violet-50 hover:text-violet-700 focus:outline-none focus:ring-2 focus:ring-violet-500/30 disabled:opacity-50"
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              {/* Error */}
              {error && (
                <div
                  id="login-error"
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

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="group flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-violet-700 px-5 py-4 text-sm font-bold text-white shadow-md shadow-violet-900/15 transition duration-200 hover:bg-violet-800 active:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <LoaderCircle
                      size={19}
                      className="animate-spin"
                    />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in

                    <ArrowRight
                      size={18}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </>
                )}
              </button>
            </form>

            {/* Register Link */}
            <p className="mt-7 text-center text-sm text-slate-600">
              Don't have an account?{" "}
              <Link
                to="/register"
                className="font-bold text-violet-700 transition hover:text-violet-900 hover:underline"
              >
                Create account
              </Link>
            </p>
          </div>

          {/* Security Footer */}
          <div className="flex items-center justify-center gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-4 text-center text-xs font-medium leading-5 text-slate-500 sm:px-6">
            <ShieldCheck
              size={17}
              className="shrink-0 text-emerald-600"
            />

            Your financial information stays protected.
          </div>
        </section>

        {/* Bottom Note */}
        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-400">
          <ChartNoAxesCombined size={15} />
          <span>Finora Personal Finance · Track smarter. Spend better.</span>
        </div>
      </div>
    </main>
  );
}
