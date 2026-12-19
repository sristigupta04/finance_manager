
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  UserRound,
  Palette,
  Bell,
  SlidersHorizontal,
  ShieldCheck,
  CircleHelp,
  UserRoundCog,
  Sun,
  Moon,
  Monitor,
  Mail,
  CalendarDays,
  IndianRupee,
  LockKeyhole,
  MessageCircle,
  AlertTriangle,
  ChevronRight,
  Settings as SettingsIcon,
  CreditCard,
} from "lucide-react";

const pageInfo = {
  profile: {
    title: "Profile",
    description: "Manage your personal information and profile photo.",
    icon: UserRound,
    route: "/settings/profile",
    details: [
      "Update your name and contact information.",
      "Manage your profile photo.",
      "Keep your account details up to date.",
    ],
    links: [
      { label: "Personal information", route: "/settings/profile", icon: UserRound },
    ],
  },

  appearance: {
    title: "Appearance",
    description: "Customize the look and feel of Finora.",
    icon: Palette,
    details: [
      "Choose light or dark appearance.",
      "Preview your selected theme.",
      "Manage your workspace appearance.",
    ],
    links: [
      { label: "Appearance settings", route: "/settings/appearance", icon: Palette },
    ],
  },

  preferences: {
    title: "Preferences",
    description: "Customize regional and financial display preferences.",
    icon: SlidersHorizontal,
    details: [
      "Choose your preferred currency.",
      "Set date and number formats.",
      "Customize how financial values are displayed.",
    ],
    links: [
      { label: "Regional preferences", route: "/settings/preferences", icon: IndianRupee },
    ],
  },

  notifications: {
    title: "Notifications",
    description: "Manage your financial reminders and alert preferences.",
    icon: Bell,
    details: [
      "Configure budget and expense alerts.",
      "Manage browser notification permission.",
      "Choose your notification preferences.",
    ],
    links: [
      { label: "Notification settings", route: "/settings/notifications", icon: Bell },
    ],
  },

  privacy: {
    title: "Privacy & Security",
    description: "Protect your account and manage security options.",
    icon: ShieldCheck,
    details: [
      "Change your account password.",
      "Review security and authentication options.",
      "Export available account information.",
    ],
    links: [
      { label: "Privacy & security settings", route: "/settings/privacy", icon: LockKeyhole },
      { label: "Forgot password", route: "/forgot-password", icon: ShieldCheck },
    ],
  },

  account: {
    title: "Account Management",
    description: "Manage your account access and account-related actions.",
    icon: UserRoundCog,
    details: [
      "Review your account information.",
      "Manage sign-in and session access.",
      "Review account deactivation and deletion options.",
    ],
    links: [
      { label: "Account management", route: "/settings/account", icon: UserRoundCog },
    ],
  },

  help: {
    title: "Help & Support",
    description: "Find answers and get assistance with Finora.",
    icon: CircleHelp,
    details: [
      "Find answers to common questions.",
      "Learn how to use financial features.",
      "Report issues through the available support channel.",
    ],
    links: [
      { label: "Help & support", route: "/settings/help", icon: MessageCircle },
    ],
  },
};

function InfoCard({ icon: Icon, title, description }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
      <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
        <Icon size={19} />
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
        <p className="mt-1 text-sm leading-5 text-slate-500">
          {description}
        </p>
      </div>
    </div>
  );
}

function NavigationRow({ icon: Icon, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-violet-200 hover:bg-violet-50/40 focus:outline-none focus:ring-4 focus:ring-violet-100"
    >
      <span className="flex min-w-0 items-center gap-3">
        <span className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
          <Icon size={19} />
        </span>

        <span className="truncate text-sm font-semibold text-slate-800">
          {label}
        </span>
      </span>

      <ChevronRight size={18} className="shrink-0 text-slate-400" />
    </button>
  );
}

export default function SettingsDetail() {
  const { section } = useParams();
  const navigate = useNavigate();

  const page = pageInfo[section];

  if (!page) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-10">
        <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
            <SettingsIcon size={25} />
          </div>

          <h1 className="mt-4 text-xl font-bold text-slate-900">
            Settings page not found
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            The requested settings section does not exist or is unavailable.
          </p>

          <button
            type="button"
            onClick={() => navigate("/settings")}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-800"
          >
            <ArrowLeft size={16} />
            Back to Settings
          </button>
        </div>
      </main>
    );
  }

  const PageIcon = page.icon;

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

        <header className="mb-7">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-100 bg-violet-50 text-violet-700">
            <PageIcon size={26} />
          </div>

          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-violet-700">
            Finora / Settings
          </p>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {page.title}
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
            {page.description}
          </p>
        </header>

        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
              <SettingsIcon size={21} />
            </div>

            <div>
              <h2 className="font-bold text-slate-900">
                Manage {page.title.toLowerCase()}
              </h2>

              <p className="mt-1 text-sm leading-6 text-slate-500">
                Use the dedicated settings page to manage these options.
                Your settings are handled in their respective sections to
                avoid conflicting or duplicate preferences.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {page.details.map((detail) => (
              <InfoCard
                key={detail}
                icon={PageIcon}
                title={detail}
                description="Available through the dedicated settings section."
              />
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-base font-bold text-slate-900">
            Available settings
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Open the relevant page to view or update your settings.
          </p>

          <div className="mt-5 space-y-3">
            {page.links.map((link) => (
              <NavigationRow
                key={link.route}
                icon={link.icon}
                label={link.label}
                onClick={() => navigate(link.route)}
              />
            ))}
          </div>
        </section>

        {section === "account" && (
          <section className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <div className="flex items-start gap-3">
              <AlertTriangle
                size={20}
                className="mt-0.5 shrink-0 text-amber-700"
              />

              <div>
                <h2 className="font-semibold text-amber-900">
                  Important account information
                </h2>

                <p className="mt-1 text-sm leading-6 text-amber-800">
                  Permanent account deletion and deactivation must be
                  processed by authenticated backend endpoints. Do not
                  assume an account has been deactivated or deleted unless
                  the server confirms the operation.
                </p>
              </div>
            </div>
          </section>
        )}

        {section === "notifications" && (
          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-start gap-3">
              <Bell size={20} className="mt-0.5 text-violet-700" />

              <div>
                <h2 className="font-semibold text-slate-900">
                  Notification delivery
                </h2>

                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Saving a notification preference does not itself send
                  emails or schedule reminders. Delivery requires the
                  corresponding notification service.
                </p>
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
