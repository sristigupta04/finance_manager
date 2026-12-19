
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Palette,
  Sun,
  Moon,
  Monitor,
  Check,
  RotateCcw,
  Save,
  Eye,
  LayoutDashboard,
  Smartphone,
} from "lucide-react";

const STORAGE_KEY = "expenseTrackerSettings";

const defaults = {
  theme: "light",
  accentColor: "#7C3AED",
  compactLayout: false,
};

const accentColors = [
  { name: "Violet", value: "#7C3AED" },
  { name: "Royal Blue", value: "#0D21A1" },
  { name: "Bright Blue", value: "#2563EB" },
  { name: "Deep Navy", value: "#03045E" },
  { name: "Teal", value: "#0F766E" },
  { name: "Rose", value: "#E11D48" },
];

const themeOptions = [
  {
    value: "light",
    title: "Light",
    description: "Clean and bright",
    Icon: Sun,
  },
  {
    value: "dark",
    title: "Dark",
    description: "Comfortable in low light",
    Icon: Moon,
  },
  {
    value: "system",
    title: "System",
    description: "Follow your device",
    Icon: Monitor,
  },
];

function readAppearance() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "{}"
    );

    const appearance = saved?.appearance || {};

    return {
      ...defaults,
      ...appearance,
      theme: ["light", "dark", "system"].includes(appearance.theme)
        ? appearance.theme
        : defaults.theme,
      accentColor:
        typeof appearance.accentColor === "string" &&
        /^#[0-9A-Fa-f]{6}$/.test(appearance.accentColor)
          ? appearance.accentColor
          : defaults.accentColor,
      compactLayout:
        typeof appearance.compactLayout === "boolean"
          ? appearance.compactLayout
          : defaults.compactLayout,
    };
  } catch {
    return { ...defaults };
  }
}

function getEffectiveTheme(theme) {
  if (theme === "system") {
    return window.matchMedia?.(
      "(prefers-color-scheme: dark)"
    ).matches
      ? "dark"
      : "light";
  }

  return theme;
}

function applyAppearance(settings) {
  const root = document.documentElement;
  const effectiveTheme = getEffectiveTheme(settings.theme);

  root.classList.toggle("dark", effectiveTheme === "dark");
  root.dataset.theme = effectiveTheme;
  root.dataset.compact = String(settings.compactLayout);
  root.style.setProperty("--app-accent", settings.accentColor);
}

function getSavedAppearance() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "{}"
    );

    return saved?.appearance || {};
  } catch {
    return {};
  }
}

export default function AppearanceSettings() {
  const navigate = useNavigate();

  const [appearance, setAppearance] = useState(readAppearance);
  const [original, setOriginal] = useState(readAppearance);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const dirty = useMemo(
    () => JSON.stringify(appearance) !== JSON.stringify(original),
    [appearance, original]
  );

  const selectedColor =
    accentColors.find(
      (color) => color.value === appearance.accentColor
    )?.name || "Custom";

  const showMessage = useCallback((text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  }, []);

  const updateSetting = useCallback((key, value) => {
    setAppearance((current) => ({
      ...current,
      [key]: value,
    }));

    setMessage("");
  }, []);

  // Apply preview immediately.
  useEffect(() => {
    applyAppearance(appearance);
  }, [appearance]);

  // Synchronize with device theme.
  useEffect(() => {
    if (appearance.theme !== "system") return;

    const media = window.matchMedia(
      "(prefers-color-scheme: dark)"
    );

    const updateTheme = () => applyAppearance(appearance);

    media.addEventListener?.("change", updateTheme);

    return () => {
      media.removeEventListener?.("change", updateTheme);
    };
  }, [appearance]);

  // Restore the previously saved application appearance on unmount.
  useEffect(() => {
    return () => {
      const saved = getSavedAppearance();

      applyAppearance({
        ...defaults,
        ...saved,
      });
    };
  }, []);

  function saveAppearance(event) {
    event.preventDefault();

    try {
      const saved = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || "{}"
      );

      const updated = {
        ...saved,
        appearance: { ...appearance },
      };

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updated)
      );

      setOriginal({ ...appearance });
      showMessage("Appearance preferences saved successfully.");
    } catch {
      showMessage(
        "Could not save settings. Please check browser storage permissions.",
        "error"
      );
    }
  }

  function resetAppearance() {
    setAppearance({ ...defaults });
    showMessage("Default appearance restored. Save to keep these changes.");
  }

  function discardChanges() {
    setAppearance({ ...original });
    showMessage("Unsaved changes discarded.");
  }

  return (
    <main className="min-h-screen bg-[#F7F8FC] px-4 py-6 text-slate-900 transition-colors sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-4xl">

        <button
          type="button"
          onClick={() => navigate("/settings")}
          className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-violet-700"
        >
          <ArrowLeft size={18} />
          Back to Settings
        </button>

        {/* Header */}
        <header className="mb-8">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-violet-700">
            <Palette size={15} />
            Personalization
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Appearance
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
            Personalize your Finora experience with your preferred
            theme, accent color and layout.
          </p>
        </header>

        {message && (
          <div
            role="status"
            aria-live="polite"
            className={`mb-6 rounded-xl border p-4 text-sm font-medium ${
              messageType === "error"
                ? "border-rose-200 bg-rose-50 text-rose-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            {message}
          </div>
        )}

        <form onSubmit={saveAppearance} className="space-y-6">

          {/* Theme */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-6 flex items-start gap-3">
              <div className="rounded-xl bg-violet-50 p-3 text-violet-700">
                <Sun size={21} />
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Theme preferences
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Choose how Finora appears on your device.
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {themeOptions.map(({ value, title, description, Icon }) => {
                const selected = appearance.theme === value;

                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => updateSetting("theme", value)}
                    className={`rounded-xl border-2 p-4 text-left transition ${
                      selected
                        ? "border-violet-600 bg-violet-50/60"
                        : "border-slate-200 hover:border-violet-200"
                    }`}
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <Icon
                        size={23}
                        className={
                          selected
                            ? "text-violet-700"
                            : "text-slate-500"
                        }
                      />

                      {selected && (
                        <span className="rounded-full bg-violet-600 p-1 text-white">
                          <Check size={13} />
                        </span>
                      )}
                    </div>

                    <p className="font-semibold text-slate-900">
                      {title}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Accent Color */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-6 flex items-start gap-3">
              <div className="rounded-xl bg-violet-50 p-3 text-violet-700">
                <Palette size={21} />
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Accent color
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Choose the highlight color used across supported components.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-5">
              {accentColors.map((color) => {
                const selected =
                  appearance.accentColor === color.value;

                return (
                  <button
                    key={color.value}
                    type="button"
                    onClick={() =>
                      updateSetting("accentColor", color.value)
                    }
                    aria-label={`Select ${color.name}`}
                    aria-pressed={selected}
                    title={color.name}
                    className={`flex h-12 w-12 items-center justify-center rounded-full border-2 transition ${
                      selected
                        ? "scale-110 border-slate-900 ring-2 ring-slate-300 ring-offset-2"
                        : "border-transparent hover:scale-105"
                    }`}
                    style={{ backgroundColor: color.value }}
                  >
                    {selected && (
                      <Check size={21} className="text-white" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="text-sm text-slate-500">
                Selected color:
              </span>

              <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-800">
                {selectedColor}
              </span>

              <span className="font-mono text-xs text-slate-400">
                {appearance.accentColor}
              </span>
            </div>
          </section>

          {/* Layout */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-6 flex items-start gap-3">
              <div className="rounded-xl bg-violet-50 p-3 text-violet-700">
                <LayoutDashboard size={21} />
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Layout preferences
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Adjust the spacing of supported application sections.
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={appearance.compactLayout}
              onClick={() =>
                updateSetting(
                  "compactLayout",
                  !appearance.compactLayout
                )
              }
              className="flex w-full items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 text-left transition hover:bg-slate-50"
            >
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-slate-100 p-2 text-slate-600">
                  <Smartphone size={19} />
                </div>

                <div>
                  <p className="font-semibold text-slate-900">
                    Compact layout
                  </p>

                  <p className="mt-1 text-sm leading-5 text-slate-500">
                    Reduce spacing for a denser interface where supported.
                  </p>
                </div>
              </div>

              <span
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                  appearance.compactLayout
                    ? "bg-violet-600"
                    : "bg-slate-300"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${
                    appearance.compactLayout
                      ? "left-[22px]"
                      : "left-0.5"
                  }`}
                />
              </span>
            </button>
          </section>

          {/* Live Preview */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-6 flex items-start gap-3">
              <div className="rounded-xl bg-violet-50 p-3 text-violet-700">
                <Eye size={21} />
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Live preview
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  See how your selected accent color looks.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold tracking-wider text-slate-500">
                    TOTAL BALANCE
                  </p>

                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    ₹24,850
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Sample dashboard preview
                  </p>
                </div>

                <span
                  className="rounded-lg px-4 py-2.5 text-sm font-semibold text-white"
                  style={{
                    backgroundColor: appearance.accentColor,
                  }}
                >
                  Dashboard
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
                  <p className="text-xs text-slate-500">Income</p>

                  <p className="mt-1 text-lg font-bold text-emerald-700">
                    ₹35,000
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
                  <p className="text-xs text-slate-500">Expenses</p>

                  <p className="mt-1 text-lg font-bold text-rose-600">
                    ₹10,150
                  </p>
                </div>
              </div>

              <div
                className="mt-5 h-2 overflow-hidden rounded-full bg-slate-200"
                role="progressbar"
                aria-label="Example budget progress"
                aria-valuenow={67}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full w-2/3 rounded-full transition-colors"
                  style={{
                    backgroundColor: appearance.accentColor,
                  }}
                />
              </div>
            </div>
          </section>

          {/* Actions */}
          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={resetAppearance}
                disabled={!dirty}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RotateCcw size={16} />
                Reset defaults
              </button>

              <button
                type="button"
                onClick={discardChanges}
                disabled={!dirty}
                className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Discard changes
              </button>
            </div>

            <button
              type="submit"
              disabled={!dirty}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save size={17} />
              Save appearance
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
