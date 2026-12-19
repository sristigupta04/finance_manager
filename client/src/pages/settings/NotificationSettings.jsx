
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Bell,
  Wallet,
  CalendarDays,
  TrendingUp,
  Mail,
  Smartphone,
  BellRing,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldCheck,
  Info,
  Moon,
  X,
} from "lucide-react";

const STORAGE_KEY = "expenseTrackerSettings";

const defaultNotifications = {
  budgetAlerts: true,
  expenseReminders: true,
  weeklySummary: false,
  largeExpenseAlerts: true,
  recurringReminders: true,
  emailNotifications: false,
  browserNotifications: false,
};

const notificationGroups = [
  {
    title: "Spending & budgets",
    description: "Stay informed about your financial activity.",
    items: [
      {
        key: "budgetAlerts",
        title: "Budget alerts",
        description: "Get notified when spending approaches a budget limit.",
        icon: Wallet,
      },
      {
        key: "largeExpenseAlerts",
        title: "Large expense alerts",
        description: "Receive alerts about unusually large expenses.",
        icon: TrendingUp,
      },
    ],
  },
  {
    title: "Reminders & reports",
    description: "Keep your financial routine on track.",
    items: [
      {
        key: "expenseReminders",
        title: "Expense reminders",
        description: "Reminders to record or review your expenses.",
        icon: CalendarDays,
      },
      {
        key: "recurringReminders",
        title: "Recurring payment reminders",
        description: "Reminders about upcoming recurring payments.",
        icon: Clock,
      },
      {
        key: "weeklySummary",
        title: "Weekly financial summary",
        description: "A preference for a weekly overview of your finances.",
        icon: BellRing,
      },
    ],
  },
  {
    title: "Delivery preferences",
    description: "Choose how notifications may be delivered.",
    items: [
      {
        key: "emailNotifications",
        title: "Email notifications",
        description: "Enable your preference for email updates.",
        icon: Mail,
      },
      {
        key: "browserNotifications",
        title: "Browser notifications",
        description: "Allow this website to display browser notifications.",
        icon: Smartphone,
      },
    ],
  },
];

function readNotifications() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "{}"
    );

    const stored = saved?.notifications || {};

    return Object.fromEntries(
      Object.keys(defaultNotifications).map((key) => [
        key,
        typeof stored[key] === "boolean"
          ? stored[key]
          : defaultNotifications[key],
      ])
    );
  } catch {
    return { ...defaultNotifications };
  }
}

function Toggle({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors focus:outline-none focus:ring-4 focus:ring-violet-100 ${
        checked ? "bg-violet-600" : "bg-slate-300"
      } disabled:cursor-not-allowed disabled:opacity-50`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${
          checked ? "left-[22px]" : "left-0.5"
        }`}
      />
    </button>
  );
}

function getBrowserPermission() {
  if (
    typeof window === "undefined" ||
    !("Notification" in window)
  ) {
    return "unsupported";
  }

  return window.Notification.permission;
}

export default function NotificationSettings() {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState(readNotifications);
  const [original, setOriginal] = useState(readNotifications);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const [permission, setPermission] = useState(getBrowserPermission);
  const [requestingPermission, setRequestingPermission] = useState(false);

  const dirty = useMemo(
    () => Object.keys(defaultNotifications).some(
      (key) => notifications[key] !== original[key]
    ),
    [notifications, original]
  );

  const enabledCount = Object.values(notifications).filter(Boolean).length;

  const browserEnabled =
    notifications.browserNotifications && permission === "granted";

  useEffect(() => {
    function syncPermission() {
      setPermission(getBrowserPermission());
    }

    window.addEventListener("focus", syncPermission);

    return () => {
      window.removeEventListener("focus", syncPermission);
    };
  }, []);

  function showMessage(text, type = "success") {
    setMessage(text);
    setMessageType(type);
  }

  function update(key, value) {
    setNotifications((current) => ({
      ...current,
      [key]: value,
    }));

    setMessage("");
  }

  async function toggleBrowserNotifications(enabled) {
    setMessage("");

    if (!enabled) {
      update("browserNotifications", false);
      return;
    }

    const currentPermission = getBrowserPermission();
    setPermission(currentPermission);

    if (currentPermission === "unsupported") {
      showMessage(
        "Your browser does not support web notifications.",
        "error"
      );
      return;
    }

    if (currentPermission === "granted") {
      update("browserNotifications", true);
      return;
    }

    if (currentPermission === "denied") {
      showMessage(
        "Notifications are blocked. Enable them from your browser's site settings.",
        "error"
      );
      return;
    }

    if (!window.isSecureContext) {
      showMessage(
        "Browser notifications require a secure context (HTTPS or localhost).",
        "error"
      );
      return;
    }

    setRequestingPermission(true);

    try {
      const result = await Notification.requestPermission();
      setPermission(result);

      if (result === "granted") {
        update("browserNotifications", true);
        showMessage(
          "Browser permission granted. Save your preferences to keep this setting."
        );
      } else {
        update("browserNotifications", false);
        showMessage(
          result === "denied"
            ? "You blocked browser notifications."
            : "Notification permission was not granted.",
          "error"
        );
      }
    } catch {
      showMessage(
        "Could not request browser notification permission.",
        "error"
      );
    } finally {
      setRequestingPermission(false);
    }
  }

  function saveNotifications(event) {
    event.preventDefault();
    setMessage("");

    try {
      const existing = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || "{}"
      );

      const updated = {
        ...existing,
        notifications: { ...notifications },
      };

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updated)
      );

      setOriginal({ ...notifications });

      showMessage("Notification preferences saved successfully.");
    } catch {
      showMessage(
        "Could not save preferences in this browser.",
        "error"
      );
    }
  }

  function resetNotifications() {
    setNotifications({ ...defaultNotifications });
    setMessage("");
  }

  function discardChanges() {
    setNotifications({ ...original });
    setMessage("Unsaved changes discarded.");
  }

  function testBrowserNotification() {
    setPermission(getBrowserPermission());

    if (getBrowserPermission() !== "granted") {
      showMessage(
        "Enable browser notifications and grant permission first.",
        "error"
      );
      return;
    }

    try {
      const notification = new Notification("Finora", {
        body: "Your browser notifications are working on this device.",
        icon: "/favicon.ico",
        tag: "finora-test-notification",
      });

      notification.onclick = () => {
        window.focus();
        notification.close();
      };

      showMessage("Test notification displayed successfully.");
    } catch {
      showMessage(
        "Unable to display a test notification.",
        "error"
      );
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
            <Bell size={15} />
            Preferences
          </div>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Notification settings
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
            Manage financial alerts, payment reminders and notification
            delivery preferences.
          </p>
        </header>

        {message && (
          <div
            role="status"
            aria-live="polite"
            className={`mb-5 flex items-start gap-3 rounded-xl border p-4 text-sm ${
              messageType === "error"
                ? "border-rose-200 bg-rose-50 text-rose-800"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            {messageType === "error" ? (
              <AlertCircle size={19} className="mt-0.5 shrink-0" />
            ) : (
              <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
            )}

            <span>{message}</span>

            <button
              type="button"
              onClick={() => setMessage("")}
              aria-label="Dismiss message"
              className="ml-auto shrink-0 opacity-70 hover:opacity-100"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Overview */}
        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-violet-50 p-3 text-violet-700">
                <BellRing size={23} />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">
                  Your notification preferences
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Control which notification preferences are enabled.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-violet-100 bg-violet-50 px-4 py-3 text-center">
              <p className="text-2xl font-bold tabular-nums text-violet-700">
                {enabledCount}
              </p>
              <p className="text-xs font-medium text-slate-500">
                Enabled
              </p>
            </div>
          </div>

          <div className="mt-5 flex items-start gap-3 rounded-xl bg-slate-50 p-4">
            <Info size={19} className="mt-0.5 shrink-0 text-violet-600" />
            <p className="text-sm leading-6 text-slate-600">
              Saving a preference does not automatically send a notification.
              Scheduled alerts, email delivery and reminders require a
              connected backend notification service.
            </p>
          </div>
        </section>

        <form onSubmit={saveNotifications} className="space-y-6">
          {notificationGroups.map((group) => (
            <section
              key={group.title}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
                <h2 className="text-lg font-bold text-slate-900">
                  {group.title}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {group.description}
                </p>
              </div>

              <div className="px-5 sm:px-7">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isBrowserToggle =
                    item.key === "browserNotifications";

                  return (
                    <div
                      key={item.key}
                      className="flex flex-col gap-3 border-b border-slate-100 py-5 last:border-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-start gap-3">
                        <div className="rounded-xl bg-slate-50 p-2.5 text-slate-600">
                          <Icon size={20} />
                        </div>

                        <div>
                          <h3 className="font-semibold text-slate-800">
                            {item.title}
                          </h3>

                          <p className="mt-1 max-w-lg text-sm leading-5 text-slate-500">
                            {item.description}
                          </p>

                          {isBrowserToggle && (
                            <p className="mt-2 text-xs text-slate-500">
                              Browser permission:{" "}
                              <span className="font-semibold capitalize text-slate-700">
                                {permission}
                              </span>
                            </p>
                          )}

                          {item.key === "emailNotifications" && (
                            <p className="mt-2 text-xs text-slate-400">
                              Requires a configured email delivery service.
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-4 sm:shrink-0">
                        {isBrowserToggle && browserEnabled && (
                          <button
                            type="button"
                            onClick={testBrowserNotification}
                            className="text-xs font-semibold text-violet-700 hover:underline"
                          >
                            Send test
                          </button>
                        )}

                        <Toggle
                          label={item.title}
                          checked={notifications[item.key]}
                          disabled={
                            isBrowserToggle && requestingPermission
                          }
                          onChange={(value) =>
                            isBrowserToggle
                              ? toggleBrowserNotifications(value)
                              : update(item.key, value)
                          }
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}

          {/* Privacy */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                <ShieldCheck size={21} />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">
                  Notification privacy
                </h2>

                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Your preferences are currently saved in this browser.
                  Browser permission is controlled separately by your browser.
                  Never include sensitive financial information in notification
                  previews.
                </p>
              </div>
            </div>
          </section>

          {/* Actions */}
          <div className="flex flex-col-reverse gap-3 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={resetNotifications}
                disabled={
                  Object.keys(defaultNotifications).every(
                    (key) =>
                      notifications[key] === defaultNotifications[key]
                  )
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RotateCcw size={16} />
                Reset defaults
              </button>

              <button
                type="button"
                onClick={discardChanges}
                disabled={!dirty}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Discard changes
              </button>
            </div>

            <button
              type="submit"
              disabled={!dirty}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 focus:outline-none focus:ring-4 focus:ring-violet-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save size={17} />
              Save preferences
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
