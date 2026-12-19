
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Mail,
  MessageCircle,
  Headphones,
  Send,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  FileText,
  ChevronDown,
  Trash2,
  MessageSquare,
} from "lucide-react";

const STORAGE_KEY = "expenseTrackerContactRequests";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-50";

const initialForm = {
  name: "",
  email: "",
  subject: "",
  category: "General question",
  message: "",
};

const categories = [
  "General question",
  "Account issue",
  "Transaction issue",
  "Budget issue",
  "Technical problem",
  "Feature request",
  "Bug report",
];

function readRequests() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]"
    );

    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveRequests(requests) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
}

function getErrorMessage(error) {
  if (
    error instanceof DOMException &&
    error.name === "QuotaExceededError"
  ) {
    return "Browser storage is full. Please remove older requests and try again.";
  }

  return "Unable to save your request in this browser. Please try again.";
}

export default function ContactSupport() {
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);
  const [showRequests, setShowRequests] = useState(false);
  const [requests, setRequests] = useState(readRequests);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setStatus(null);
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (saving) return;

    setStatus(null);

    const cleanForm = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      subject: form.subject.trim(),
      category: form.category,
      message: form.message.trim(),
    };

    if (
      !cleanForm.name ||
      !cleanForm.email ||
      !cleanForm.subject ||
      !cleanForm.message
    ) {
      setStatus({
        type: "error",
        text: "Please complete all required fields.",
      });
      return;
    }

    if (cleanForm.name.length > 100) {
      setStatus({
        type: "error",
        text: "Name cannot exceed 100 characters.",
      });
      return;
    }

    if (cleanForm.email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanForm.email)) {
      setStatus({
        type: "error",
        text: "Please enter a valid email address.",
      });
      return;
    }

    if (cleanForm.subject.length > 120) {
      setStatus({
        type: "error",
        text: "Subject cannot exceed 120 characters.",
      });
      return;
    }

    if (
      !categories.includes(cleanForm.category) ||
      cleanForm.message.length < 10 ||
      cleanForm.message.length > 3000
    ) {
      setStatus({
        type: "error",
        text: "Please select a valid category and enter a message between 10 and 3000 characters.",
      });
      return;
    }

    setSaving(true);

    try {
      const existing = readRequests();

      const request = {
        ...cleanForm,
        id:
          typeof crypto !== "undefined" &&
          typeof crypto.randomUUID === "function"
            ? `contact-${crypto.randomUUID()}`
            : `contact-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        createdAt: new Date().toISOString(),
        status: "pending",
        storageType: "local",
      };

      const updated = [request, ...existing];

      saveRequests(updated);

      setRequests(updated);
      setForm({ ...initialForm });

      setStatus({
        type: "success",
        text: "Your message has been saved in this browser. It has NOT been sent to a support team.",
      });

      setShowRequests(true);
    } catch (error) {
      setStatus({
        type: "error",
        text: getErrorMessage(error),
      });
    } finally {
      setSaving(false);
    }
  }

  function deleteRequest(id) {
    const confirmed = window.confirm(
      "Delete this locally saved contact request?"
    );

    if (!confirmed) return;

    try {
      const updated = requests.filter(
        (request) => request.id !== id
      );

      saveRequests(updated);
      setRequests(updated);

      setStatus({
        type: "success",
        text: "Local contact request deleted.",
      });
    } catch {
      setStatus({
        type: "error",
        text: "Unable to delete this request.",
      });
    }
  }

  return (
    <main className="min-h-screen bg-[#F7F8FC] px-4 py-6 text-slate-900 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-6xl">

        <button
          type="button"
          onClick={() => navigate("/settings/help")}
          className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-violet-700"
        >
          <ArrowLeft size={18} />
          Back to Help & Support
        </button>

        {/* Header */}
        <header className="mb-8">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-violet-700">
            <MessageCircle size={15} />
            Contact support
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Get in touch
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
            Have a question or facing an issue with Finora?
            Tell us what happened and keep track of your locally saved message.
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-[0.85fr_1.5fr]">

          {/* Sidebar */}
          <aside className="space-y-4">

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-5 inline-flex rounded-xl bg-violet-50 p-3 text-violet-700">
                <Headphones size={26} />
              </div>

              <h2 className="text-xl font-bold text-slate-900">
                We're here to help
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Share your question, report a problem or suggest a feature
                that could improve your Finora experience.
              </p>

              <button
                type="button"
                onClick={() => navigate("/settings/help")}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
              >
                <HelpCircle size={17} />
                Visit Help Centre
              </button>
            </section>

            <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-violet-50 p-3 text-violet-700">
                  <Mail size={20} />
                </div>

                <div>
                  <h3 className="font-semibold text-slate-800">
                    Contact form
                  </h3>

                  <p className="mt-1 text-sm leading-5 text-slate-500">
                    Save your query locally using the form.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-slate-100 p-3 text-slate-600">
                  <Clock size={20} />
                </div>

                <div>
                  <h3 className="font-semibold text-slate-800">
                    Response time
                  </h3>

                  <p className="mt-1 text-sm leading-5 text-slate-500">
                    A response timeline cannot be guaranteed until a
                    support service is connected.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                  <ShieldCheck size={20} />
                </div>

                <div>
                  <h3 className="font-semibold text-slate-800">
                    Protect your information
                  </h3>

                  <p className="mt-1 text-sm leading-5 text-slate-500">
                    Never include passwords, PINs, OTPs, full card
                    numbers or sensitive financial information.
                  </p>
                </div>
              </div>

            </section>

            <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex items-start gap-2.5">
                <AlertCircle
                  size={19}
                  className="mt-0.5 shrink-0 text-amber-700"
                />

                <div>
                  <h3 className="text-sm font-semibold text-amber-900">
                    Demo support mode
                  </h3>

                  <p className="mt-1 text-xs leading-5 text-amber-800">
                    Contact requests are currently stored only in this
                    browser. No email or support ticket is created.
                  </p>
                </div>
              </div>
            </section>

          </aside>

          {/* Form */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">

            <div className="mb-6">
              <div className="mb-3 inline-flex rounded-xl bg-violet-50 p-3 text-violet-700">
                <MessageSquare size={21} />
              </div>

              <h2 className="text-xl font-bold text-slate-900">
                Send us a message
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Fields marked with * are required.
              </p>
            </div>

            {status && (
              <div
                role="status"
                aria-live="polite"
                className={`mb-5 flex items-start gap-2.5 rounded-xl border p-4 text-sm ${
                  status.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-rose-200 bg-rose-50 text-rose-800"
                }`}
              >
                {status.type === "success" ? (
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
                ) : (
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />
                )}

                <span>{status.text}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">

              <div className="grid gap-5 sm:grid-cols-2">

                <div>
                  <label
                    htmlFor="contact-name"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Full name *
                  </label>

                  <input
                    id="contact-name"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    required
                    maxLength={100}
                    autoComplete="name"
                    placeholder="Enter your name"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Email address *
                  </label>

                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    required
                    maxLength={254}
                    autoComplete="email"
                    placeholder="you@example.com"
                    className={inputClass}
                  />
                </div>

              </div>

              <div>
                <label
                  htmlFor="contact-category"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  What do you need help with? *
                </label>

                <select
                  id="contact-category"
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  className={inputClass}
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="contact-subject"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Subject *
                </label>

                <input
                  id="contact-subject"
                  name="subject"
                  value={form.subject}
                  onChange={handleChange}
                  required
                  maxLength={120}
                  placeholder="Briefly describe your issue"
                  className={inputClass}
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label
                    htmlFor="contact-message"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Message *
                  </label>

                  <span className="text-xs text-slate-400">
                    {form.message.length}/3000
                  </span>
                </div>

                <textarea
                  id="contact-message"
                  name="message"
                  value={form.message}
                  onChange={handleChange}
                  required
                  minLength={10}
                  maxLength={3000}
                  rows={6}
                  placeholder="Describe your question or issue in detail..."
                  className={`${inputClass} resize-y leading-6`}
                />

                <p className="mt-2 text-xs leading-5 text-slate-400">
                  Please avoid sharing confidential account or payment information.
                </p>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-violet-700 focus:outline-none focus:ring-4 focus:ring-violet-100 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                <Send size={17} />
                {saving ? "Saving..." : "Save message"}
              </button>

              <p className="text-xs leading-5 text-slate-400">
                This demo saves the message in browser storage only.
                It does not send an email or create a real support ticket.
              </p>

            </form>
          </section>
        </div>

        {/* Request History */}
        <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          <button
            type="button"
            onClick={() => setShowRequests((current) => !current)}
            aria-expanded={showRequests}
            className="flex w-full items-center justify-between gap-3 p-5 text-left transition hover:bg-slate-50 sm:p-6"
          >
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-violet-50 p-3 text-violet-700">
                <FileText size={21} />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">
                  My contact requests
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {requests.length} locally saved request(s)
                </p>
              </div>
            </div>

            <ChevronDown
              size={20}
              className={`shrink-0 text-slate-500 transition-transform ${
                showRequests ? "rotate-180" : ""
              }`}
            />
          </button>

          {showRequests && (
            <div className="border-t border-slate-100 p-5 sm:p-6">

              {requests.length === 0 ? (
                <div className="py-10 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                    <MessageSquare size={22} />
                  </div>

                  <p className="font-semibold text-slate-700">
                    No contact requests yet
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    Your locally saved messages will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {requests.map((request) => (
                    <div
                      key={request.id}
                      className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">

                        <h3 className="break-words font-semibold text-slate-900">
                          {request.subject || "Untitled request"}
                        </h3>

                        <p className="mt-1 text-xs text-slate-500">
                          {request.category || "General question"} ·{" "}
                          {request.createdAt &&
                          !Number.isNaN(new Date(request.createdAt).getTime())
                            ? new Date(request.createdAt).toLocaleString()
                            : "Date unavailable"}
                        </p>

                        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
                          {request.message}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                            Locally saved
                          </span>

                          <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                            Not submitted to support
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => deleteRequest(request.id)}
                        aria-label={`Delete request ${request.subject || ""}`}
                        className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-lg border border-rose-100 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>

                    </div>
                  ))}
                </div>
              )}

            </div>
          )}
        </section>

      </div>
    </main>
  );
}
