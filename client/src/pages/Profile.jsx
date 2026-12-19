
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  UserRound,
  Mail,
  ShieldCheck,
  CalendarDays,
  Wallet,
  ArrowRight,
  Settings,
  LockKeyhole,
  CircleUserRound,
  ChevronDown,
  ChevronUp,
  ReceiptText,
  CreditCard,
  Bell,
} from "lucide-react";

import { useAuth } from "../context/Authcontext";

const formatMemberSince = (date) => {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
  }).format(parsedDate);
};

export default function Profile() {
  const { user } = useAuth();

  const [showAccountInfo, setShowAccountInfo] = useState(true);

  const profile = useMemo(() => {
    const name =
      user?.name ||
      user?.fullName ||
      user?.username ||
      user?.email?.split("@")[0] ||
      "User";

    const email = user?.email || "Email not available";

    const initials = String(name)
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("");

    return {
      name,
      email,
      initials,
      memberSince: formatMemberSince(
        user?.createdAt || user?.created_at
      ),
    };
  }, [user]);

  const shortcuts = [
    {
      to: "/settings",
      icon: Settings,
      title: "Settings",
      description: "Manage your app preferences and configurations.",
    },
    {
      to: "/dashboard",
      icon: Wallet,
      title: "My Dashboard",
      description: "Get an overview of your financial activity.",
    },
    {
      to: "/transactions",
      icon: ReceiptText,
      title: "Transactions",
      description: "Review and manage your income and expenses.",
    },
    {
      to: "/bank-accounts",
      icon: CreditCard,
      title: "Banking",
      description: "Manage your accounts and financial records.",
    },
    {
      to: "/notifications",
      icon: Bell,
      title: "Notifications",
      description: "Check account updates and important alerts.",
    },
    {
      to: "/settings",
      icon: LockKeyhole,
      title: "Privacy & Security",
      description: "Review your account security settings.",
    },
  ];

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-5xl space-y-7">

        {/* Page Heading */}
        <header>
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.16em] text-violet-700">
            <UserRound size={16} />
            Account Management
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            My Profile
          </h1>

          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            Manage your personal information and account preferences.
          </p>
        </header>

        {/* Profile Banner */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="relative h-32 overflow-hidden bg-[#0c1f2a] sm:h-40">
            <div
              aria-hidden="true"
              className="absolute -right-10 -top-16 h-48 w-48 rounded-full border-[25px] border-white/10"
            />

            <div
              aria-hidden="true"
              className="absolute -bottom-24 right-32 h-48 w-48 rounded-full bg-white/5"
            />

            <div
              aria-hidden="true"
              className="absolute right-1/3 top-5 h-24 w-24 rounded-full border border-white/10"
            />

            <div className="absolute bottom-5 left-6 text-xs font-semibold tracking-[0.2em] text-white/70 sm:left-8">
              FINORA PERSONAL FINANCE
            </div>
          </div>

          <div className="px-5 pb-6 sm:px-8">
            <div className="-mt-12 flex flex-col gap-4 sm:-mt-14 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex min-w-0 items-end gap-4">
                <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border-4 border-white bg-violet-50 text-2xl font-extrabold text-violet-800 shadow-sm sm:h-28 sm:w-28 sm:text-3xl">
                  {profile.initials || (
                    <CircleUserRound size={40} />
                  )}
                </div>

                <div className="min-w-0 pb-1">
                  <h2 className="break-words text-xl font-bold text-slate-900 sm:text-2xl">
                    {profile.name}
                  </h2>

                  <p className="mt-1 break-all text-sm text-slate-500">
                    {profile.email}
                  </p>
                </div>
              </div>

              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                <ShieldCheck size={15} />
                Signed in
              </span>
            </div>
          </div>
        </section>

        {/* Personal Information */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
          <button
            type="button"
            onClick={() =>
              setShowAccountInfo((previous) => !previous)
            }
            aria-expanded={showAccountInfo}
            aria-controls="profile-information"
            className="flex w-full items-center justify-between gap-4 rounded-lg text-left focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2"
          >
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Personal Information
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Your account details
              </p>
            </div>

            <div className="flex items-center gap-2 text-violet-700">
              <UserRound size={21} />

              {showAccountInfo ? (
                <ChevronUp size={18} />
              ) : (
                <ChevronDown size={18} />
              )}
            </div>
          </button>

          {showAccountInfo && (
            <div
              id="profile-information"
              className="mt-6 grid gap-4 sm:grid-cols-2"
            >
              <InfoCard
                icon={UserRound}
                label="Full name"
                value={profile.name}
              />

              <InfoCard
                icon={Mail}
                label="Email address"
                value={profile.email}
              />

              <InfoCard
                icon={CalendarDays}
                label="Member since"
                value={profile.memberSince}
              />

              <InfoCard
                icon={ShieldCheck}
                label="Account status"
                value="Signed in"
              />
            </div>
          )}
        </section>

        {/* Account Shortcuts */}
        <section>
          <div className="mb-4">
            <h2 className="text-lg font-bold text-slate-900">
              Account Shortcuts
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Quickly access important sections of your account.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {shortcuts.map((shortcut) => (
              <ShortcutCard
                key={shortcut.title}
                {...shortcut}
              />
            ))}
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-slate-200 pt-6 text-center">
          <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
            <ShieldCheck size={15} />
            Your financial journey, all in one place.
          </div>

          <p className="mt-2 text-xs text-slate-400">
            Finora Personal Finance
          </p>
        </footer>
      </div>
    </main>
  );
}

/* Information Card */
function InfoCard({ icon: Icon, label, value }) {
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-4 transition hover:border-violet-100 hover:bg-violet-50/40">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-violet-700 shadow-sm">
        <Icon size={19} />
      </div>

      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500">
          {label}
        </p>

        <p className="mt-1 break-words text-sm font-semibold text-slate-800">
          {value}
        </p>
      </div>
    </div>
  );
}

/* Shortcut Card */
function ShortcutCard({
  to,
  icon: Icon,
  title,
  description,
}) {
  return (
    <Link
      to={to}
      className="group flex min-w-0 items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2"
    >
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700 transition group-hover:bg-violet-700 group-hover:text-white">
        <Icon size={22} />
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="font-semibold text-slate-900">
          {title}
        </h3>

        <p className="mt-1 text-sm leading-5 text-slate-500">
          {description}
        </p>
      </div>

      <ArrowRight
        size={18}
        className="shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-violet-700"
      />
    </Link>
  );
}
