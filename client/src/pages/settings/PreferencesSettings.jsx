
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  SlidersHorizontal,
  CalendarDays,
  IndianRupee,
  Hash,
  CalendarRange,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Globe,
  Eye,
} from "lucide-react";

const STORAGE_KEY = "expenseTrackerSettings";

const defaults = {
  currency: "INR",
  dateFormat: "DD/MM/YYYY",
  weekStartsOn: "monday",
  numberFormat: "en-IN",
  compactNumbers: false,
  showDecimals: true,
};

const currencyOptions = [
  { value: "INR", label: "INR — Indian Rupee" },
  { value: "USD", label: "USD — US Dollar" },
  { value: "EUR", label: "EUR — Euro" },
  { value: "GBP", label: "GBP — British Pound" },
  { value: "JPY", label: "JPY — Japanese Yen" },
];

const dateOptions = [
  "DD/MM/YYYY",
  "MM/DD/YYYY",
  "YYYY-MM-DD",
];

const numberOptions = [
  { value: "en-IN", label: "Indian — 1,23,456.78" },
  { value: "en-US", label: "International — 123,456.78" },
  { value: "de-DE", label: "European — 123.456,78" },
];

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-700 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-50";

function readPreferences() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "{}"
    );

    const stored = saved.preferences || {};

    return {
      ...defaults,
      ...stored,
      currency:
        stored.currency || saved.currency || defaults.currency,
      dateFormat:
        stored.dateFormat ||
        saved.dateFormat ||
        defaults.dateFormat,
    };
  } catch {
    return { ...defaults };
  }
}

function PreferenceRow({
  icon: Icon,
  title,
  description,
  children,
}) {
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

      <div className="w-full sm:w-64 sm:shrink-0">
        {children}
      </div>
    </div>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 rounded-full transition focus:outline-none focus:ring-4 focus:ring-violet-100 ${
        checked ? "bg-violet-600" : "bg-slate-300"
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
          checked ? "left-[22px]" : "left-0.5"
        }`}
      />
    </button>
  );
}

function SelectField({ label, value, onChange, children }) {
  return (
    <label className="block">
      <span className="sr-only">{label}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      >
        {children}
      </select>
    </label>
  );
}

function formatPreviewAmount(preferences) {
  try {
    const options = {
      style: "currency",
      currency: preferences.currency,
      minimumFractionDigits: preferences.showDecimals ? 2 : 0,
      maximumFractionDigits: preferences.showDecimals ? 2 : 0,
    };

    if (preferences.compactNumbers) {
      options.notation = "compact";
      options.maximumFractionDigits = 1;
    }

    return new Intl.NumberFormat(
      preferences.numberFormat,
      options
    ).format(123456.78);
  } catch {
    return "₹1,23,456.78";
  }
}

function formatPreviewDate(format) {
  const date = new Date(2026, 9, 29);

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  switch (format) {
    case "YYYY-MM-DD":
      return `${year}-${month}-${day}`;

    case "MM/DD/YYYY":
      return `${month}/${day}/${year}`;

    default:
      return `${day}/${month}/${year}`;
  }
}

export default function PreferencesSettings() {
  const navigate = useNavigate();

  const [preferences, setPreferences] = useState(readPreferences);
  const [original, setOriginal] = useState(readPreferences);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const dirty =
    JSON.stringify(preferences) !== JSON.stringify(original);

  const exampleAmount = useMemo(
    () => formatPreviewAmount(preferences),
    [preferences]
  );

  const exampleDate = useMemo(
    () => formatPreviewDate(preferences.dateFormat),
    [preferences.dateFormat]
  );

  function update(key, value) {
    setPreferences((current) => ({
      ...current,
      [key]: value,
    }));

    setMessage("");
  }

  function savePreferences(event) {
    event.preventDefault();

    try {
      const existing = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || "{}"
      );

      const updated = {
        ...existing,
        currency: preferences.currency,
        dateFormat: preferences.dateFormat,
        preferences: {
          ...(existing.preferences || {}),
          ...preferences,
        },
      };

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updated)
      );

      setOriginal({ ...preferences });
      setMessage("Your preferences have been saved successfully.");
      setMessageType("success");
    } catch {
      setMessage("Unable to save preferences in this browser.");
      setMessageType("error");
    }
  }

  function resetPreferences() {
    setPreferences({ ...defaults });
    setMessage("");
  }

  function discardChanges() {
    setPreferences({ ...original });
    setMessage("");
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

        <header className="mb-7">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700">
            <SlidersHorizontal size={15} />
            PREFERENCES
          </div>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Preferences
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
            Customize how dates, currencies and financial values
            appear throughout Finora.
          </p>
        </header>

        {message && (
          <div
            role="status"
            aria-live="polite"
            className={`mb-5 flex items-start gap-2.5 rounded-xl border p-4 text-sm ${
              messageType === "error"
                ? "border-red-200 bg-red-50 text-red-800"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            {messageType === "error" ? (
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
            ) : (
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            )}
            <span>{message}</span>
          </div>
        )}

        <form onSubmit={savePreferences}>
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white px-5 shadow-sm sm:px-7">
            <div className="border-b border-slate-100 py-5">
              <h2 className="text-lg font-bold">
                Regional preferences
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Choose how financial information is formatted.
              </p>
            </div>

            <PreferenceRow
              icon={IndianRupee}
              title="Currency"
              description="Choose the currency used for displaying financial amounts."
            >
              <SelectField
                label="Currency"
                value={preferences.currency}
                onChange={(value) => update("currency", value)}
              >
                {currencyOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </SelectField>
            </PreferenceRow>

            <PreferenceRow
              icon={CalendarDays}
              title="Date format"
              description="Choose how transaction and report dates should appear."
            >
              <SelectField
                label="Date format"
                value={preferences.dateFormat}
                onChange={(value) => update("dateFormat", value)}
              >
                {dateOptions.map((format) => (
                  <option key={format} value={format}>
                    {format}
                  </option>
                ))}
              </SelectField>
            </PreferenceRow>

            <PreferenceRow
              icon={CalendarRange}
              title="Week starts on"
              description="Choose the first day of your weekly reports."
            >
              <SelectField
                label="Week starts on"
                value={preferences.weekStartsOn}
                onChange={(value) => update("weekStartsOn", value)}
              >
                <option value="monday">Monday</option>
                <option value="sunday">Sunday</option>
                <option value="saturday">Saturday</option>
              </SelectField>
            </PreferenceRow>

            <PreferenceRow
              icon={Globe}
              title="Number format"
              description="Choose the thousands separator and decimal convention."
            >
              <SelectField
                label="Number format"
                value={preferences.numberFormat}
                onChange={(value) => update("numberFormat", value)}
              >
                {numberOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </SelectField>
            </PreferenceRow>
          </section>

          <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white px-5 shadow-sm sm:px-7">
            <div className="border-b border-slate-100 py-5">
              <h2 className="text-lg font-bold">Display options</h2>
              <p className="mt-1 text-sm text-slate-500">
                Adjust how financial amounts are presented.
              </p>
            </div>

            <PreferenceRow
              icon={Hash}
              title="Show decimal places"
              description="Display decimal places for financial amounts."
            >
              <Toggle
                label="Show decimal places"
                checked={preferences.showDecimals}
                onChange={(value) => update("showDecimals", value)}
              />
            </PreferenceRow>

            <PreferenceRow
              icon={Eye}
              title="Compact numbers"
              description="Shorten large amounts where supported by the selected locale."
            >
              <Toggle
                label="Compact numbers"
                checked={preferences.compactNumbers}
                onChange={(value) => update("compactNumbers", value)}
              />
            </PreferenceRow>
          </section>

          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-2">
              <Eye size={19} className="text-violet-700" />
              <h2 className="font-bold text-slate-800">
                Live preview
              </h2>
            </div>

            <p className="mt-1 text-sm text-slate-500">
              See how your selected preferences format example values.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">
                  Example amount
                </p>
                <p className="mt-2 break-words text-2xl font-bold text-violet-700">
                  {exampleAmount}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">
                  Example date
                </p>
                <p className="mt-2 text-xl font-bold text-slate-800">
                  {exampleDate}
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs leading-5 text-slate-500">
              These preferences are currently stored in this browser.
              Other pages must read the saved preferences to apply them
              consistently across Finora.
            </p>
          </section>

          <div className="mt-6 flex flex-col-reverse gap-3 pb-4 sm:flex-row sm:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={resetPreferences}
                disabled={
                  JSON.stringify(preferences) ===
                  JSON.stringify(defaults)
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RotateCcw size={16} />
                Reset to default
              </button>

              <button
                type="button"
                onClick={discardChanges}
                disabled={!dirty}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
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
