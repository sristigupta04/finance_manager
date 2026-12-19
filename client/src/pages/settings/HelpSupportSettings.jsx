
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  HelpCircle,
  Search,
  MessageCircle,
  Mail,
  Bug,
  BookOpen,
  ChevronDown,
  Send,
  CircleHelp,
  Wallet,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  FileText,
  X,
  Trash2,
  Headphones,
} from "lucide-react";

const SUPPORT_STORAGE_KEY = "expenseTrackerContactRequests";
const LEGACY_STORAGE_KEY = "expenseTrackerSupportRequests";

const categories = [
  "General question",
  "Bug report",
  "Account issue",
  "Transaction issue",
  "Budget issue",
  "Technical problem",
  "Feature request",
];

const faqs = [
  {
    question: "How do I add a new transaction?",
    answer:
      "Open Transactions, select Add Transaction, enter the amount, category, date and transaction type, then save. Your transaction should appear in the transactions list.",
  },
  {
    question: "How can I create a budget?",
    answer:
      "Open Budgets, create a budget for a category, set your spending limit and select the period. Your budget progress depends on the transactions recorded in your account.",
  },
  {
    question: "Why is my dashboard balance incorrect?",
    answer:
      "Check that your income and expense transactions are recorded correctly, including their amounts and types. Refresh the dashboard and confirm that your transactions have been saved.",
  },
  {
    question: "How do I change my account details?",
    answer:
      "Open Settings and select Profile to edit the details supported by your account. Some changes may require a backend profile-update endpoint.",
  },
  {
    question: "How do I manage notifications?",
    answer:
      "Go to Settings → Notifications to change your notification preferences. Browser notifications also require permission from your browser.",
  },
  {
    question: "Is my financial data secure?",
    answer:
      "Use a strong password and sign out on shared devices. Actual data security depends on your application's authentication, backend authorization and database configuration.",
  },
  {
    question: "How do I import a bank statement?",
    answer:
      "Open Bank Statements or Import Statement, select an account and upload a supported CSV file. Review the preview before importing your transactions.",
  },
  {
    question: "Can I transfer money between bank accounts?",
    answer:
      "Open Money Transfers and create a transfer record between your accounts. This application records internal transfer details; it does not move actual money between bank accounts.",
  },
];

const quickLinks = [
  {
    title: "Getting started",
    description: "Learn the basics of tracking income and expenses.",
    icon: BookOpen,
    target: "/dashboard",
  },
  {
    title: "Transactions",
    description: "Review and manage your financial activity.",
    icon: Wallet,
    target: "/transactions",
  },
  {
    title: "Privacy & security",
    description: "Review your account security settings.",
    icon: ShieldCheck,
    target: "/settings/privacy",
  },
];

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-50";

function readSupportRequests() {
  try {
    const current = JSON.parse(
      localStorage.getItem(SUPPORT_STORAGE_KEY) || "[]"
    );

    const legacy = JSON.parse(
      localStorage.getItem(LEGACY_STORAGE_KEY) || "[]"
    );

    const currentRequests = Array.isArray(current) ? current : [];
    const legacyRequests = Array.isArray(legacy) ? legacy : [];

    const normalizedLegacy = legacyRequests.map((request) => ({
      ...request,
      id: request.id || `legacy-${Date.now()}-${Math.random()}`,
      subject: request.subject || "",
      category: request.category || "General question",
      email: request.email || "",
      message: request.message || request.details || "",
      createdAt: request.createdAt || new Date().toISOString(),
      status: request.status || "pending",
      storageType: "local",
    }));

    const ids = new Set(currentRequests.map((item) => item.id));

    const merged = [
      ...currentRequests,
      ...normalizedLegacy.filter((item) => !ids.has(item.id)),
    ];

    if (
      merged.length !== currentRequests.length ||
      !localStorage.getItem(SUPPORT_STORAGE_KEY)
    ) {
      localStorage.setItem(
        SUPPORT_STORAGE_KEY,
        JSON.stringify(merged)
      );
    }

    return merged;
  } catch {
    return [];
  }
}

function saveSupportRequests(requests) {
  localStorage.setItem(
    SUPPORT_STORAGE_KEY,
    JSON.stringify(requests)
  );
}

export default function HelpSupport() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [openFaq, setOpenFaq] = useState(0);

  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("General question");
  const [email, setEmail] = useState("");
  const [details, setDetails] = useState("");

  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);

  const [showRequests, setShowRequests] = useState(false);
  const [supportRequests, setSupportRequests] = useState(
    readSupportRequests
  );

  const filteredFaqs = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return faqs;

    return faqs.filter((faq) =>
      `${faq.question} ${faq.answer}`
        .toLowerCase()
        .includes(query)
    );
  }, [search]);

  function showSection(id) {
    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function handleSearch(value) {
    setSearch(value);
    setOpenFaq(-1);
  }

  function submitSupportRequest(event) {
    event.preventDefault();

    if (saving) return;

    setStatus(null);

    const cleanSubject = subject.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanDetails = details.trim();

    if (!cleanSubject || !cleanEmail || !cleanDetails) {
      setStatus({
        type: "error",
        text: "Please fill in your subject, email and message.",
      });
      return;
    }

    if (
      cleanEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
    ) {
      setStatus({
        type: "error",
        text: "Please enter a valid email address.",
      });
      return;
    }

    if (
      !categories.includes(category) ||
      cleanSubject.length > 120 ||
      cleanDetails.length < 10 ||
      cleanDetails.length > 3000
    ) {
      setStatus({
        type: "error",
        text: "Please check your category, subject and message length.",
      });
      return;
    }

    setSaving(true);

    try {
      const existing = readSupportRequests();

      const request = {
        id:
          typeof crypto !== "undefined" &&
          typeof crypto.randomUUID === "function"
            ? `support-${crypto.randomUUID()}`
            : `support-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        name: "",
        subject: cleanSubject,
        category,
        email: cleanEmail,
        message: cleanDetails,
        createdAt: new Date().toISOString(),
        status: "pending",
        storageType: "local",
      };

      const updated = [request, ...existing];

      saveSupportRequests(updated);

      setSupportRequests(updated);

      setStatus({
        type: "success",
        text: "Your request has been saved in this browser. It has NOT been sent to a support team.",
      });

      setSubject("");
      setCategory("General question");
      setEmail("");
      setDetails("");
      setShowRequests(true);
    } catch {
      setStatus({
        type: "error",
        text: "Could not save your request. Please try again.",
      });
    } finally {
      setSaving(false);
    }
  }

  function deleteSupportRequest(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this locally saved support request?"
    );

    if (!confirmed) return;

    try {
      const updated = supportRequests.filter(
        (request) => request.id !== id
      );

      saveSupportRequests(updated);
      setSupportRequests(updated);

      setStatus({
        type: "success",
        text: "Locally saved request deleted successfully.",
      });
    } catch {
      setStatus({
        type: "error",
        text: "Could not delete this request.",
      });
    }
  }

  return (
    <main className="min-h-screen bg-[#F7F8FC] px-4 py-6 text-slate-900 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-5xl">

        {/* Back */}
        <button
          type="button"
          onClick={() => navigate("/settings")}
          className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-violet-700"
        >
          <ArrowLeft size={18} />
          Back to Settings
        </button>

        {/* Hero */}
        <section className="relative mb-8 overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
          <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full border-[30px] border-violet-50" />

          <div className="pointer-events-none absolute -bottom-24 right-24 h-44 w-44 rounded-full bg-violet-50/70" />

          <div className="relative max-w-2xl">
            <div className="mb-5 inline-flex rounded-2xl bg-violet-50 p-3 text-violet-700">
              <HelpCircle size={28} />
            </div>

            <p className="mb-2 text-xs font-bold uppercase tracking-widest text-violet-700">
              Finora Help Centre
            </p>

            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              How can we help?
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-500 sm:text-base">
              Find answers to common questions or describe the issue
              you're facing with your personal finance dashboard.
            </p>

            <div className="mt-6 flex max-w-xl items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <Search size={20} className="shrink-0 text-slate-400" />

              <input
                type="search"
                value={search}
                onChange={(event) => handleSearch(event.target.value)}
                placeholder="Search help articles..."
                aria-label="Search frequently asked questions"
                className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setOpenFaq(0);
                  }}
                  aria-label="Clear search"
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-200"
                >
                  <X size={17} />
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Quick actions */}
        <section className="mb-8 grid gap-4 sm:grid-cols-3">

          <button
            type="button"
            onClick={() => showSection("faq-section")}
            className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-violet-200 hover:shadow-md"
          >
            <div className="mb-4 inline-flex rounded-xl bg-violet-50 p-3 text-violet-700">
              <CircleHelp size={22} />
            </div>

            <h2 className="font-bold text-slate-900">FAQs</h2>

            <p className="mt-1 text-sm leading-5 text-slate-500">
              Find quick answers to common questions.
            </p>
          </button>

          <button
            type="button"
            onClick={() => showSection("contact-section")}
            className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-violet-200 hover:shadow-md"
          >
            <div className="mb-4 inline-flex rounded-xl bg-violet-50 p-3 text-violet-700">
              <MessageCircle size={22} />
            </div>

            <h2 className="font-bold text-slate-900">
              Contact support
            </h2>

            <p className="mt-1 text-sm leading-5 text-slate-500">
              Describe your issue using the support form.
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              setCategory("Bug report");
              showSection("contact-section");
            }}
            className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-violet-200 hover:shadow-md"
          >
            <div className="mb-4 inline-flex rounded-xl bg-amber-50 p-3 text-amber-700">
              <Bug size={22} />
            </div>

            <h2 className="font-bold text-slate-900">Report a bug</h2>

            <p className="mt-1 text-sm leading-5 text-slate-500">
              Tell us about an error or unexpected behaviour.
            </p>
          </button>

        </section>

        {/* FAQs */}
        <section
          id="faq-section"
          className="mb-8 scroll-mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
        >
          <div className="mb-5">
            <div className="mb-3 inline-flex rounded-xl bg-violet-50 p-3 text-violet-700">
              <BookOpen size={21} />
            </div>

            <h2 className="text-xl font-bold text-slate-900">
              Frequently asked questions
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Answers to help you use Finora.
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredFaqs.map((faq, index) => {
              const isOpen = openFaq === index;

              return (
                <div key={faq.question} className="py-1">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : index)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 py-4 text-left"
                  >
                    <span className="text-sm font-semibold leading-6 text-slate-800 sm:text-base">
                      {faq.question}
                    </span>

                    <ChevronDown
                      size={19}
                      className={`shrink-0 text-slate-500 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <p className="max-w-3xl whitespace-pre-line pb-4 pr-5 text-sm leading-6 text-slate-500">
                      {faq.answer}
                    </p>
                  )}
                </div>
              );
            })}

            {filteredFaqs.length === 0 && (
              <div className="py-8 text-center">
                <Search
                  className="mx-auto mb-3 text-slate-300"
                  size={28}
                />

                <p className="font-semibold text-slate-700">
                  No matching questions
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  Try another search term or contact support.
                </p>

                <button
                  type="button"
                  onClick={() => showSection("contact-section")}
                  className="mt-4 text-sm font-semibold text-violet-700 hover:underline"
                >
                  Contact support
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Quick links */}
        <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-xl font-bold text-slate-900">
            Quick links
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Jump directly to useful areas of your application.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {quickLinks.map((link) => {
              const Icon = link.icon;

              return (
                <button
                  key={link.title}
                  type="button"
                  onClick={() => navigate(link.target)}
                  className="flex items-start gap-3 rounded-xl border border-slate-200 p-4 text-left transition hover:border-violet-200 hover:bg-violet-50/40"
                >
                  <Icon
                    size={20}
                    className="mt-0.5 shrink-0 text-violet-700"
                  />

                  <div>
                    <p className="font-semibold text-slate-800">
                      {link.title}
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      {link.description}
                    </p>
                  </div>

                  <ExternalLink
                    size={14}
                    className="ml-auto shrink-0 text-slate-400"
                  />
                </button>
              );
            })}
          </div>
        </section>

        {/* Request history */}
        <section className="mb-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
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
                  My support requests
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {supportRequests.length} locally saved request(s)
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
              {supportRequests.length === 0 ? (
                <div className="py-8 text-center">
                  <FileText
                    size={28}
                    className="mx-auto mb-3 text-slate-300"
                  />

                  <p className="font-semibold text-slate-700">
                    No support requests yet
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    Your locally saved messages will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {supportRequests.map((request) => (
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
                          !Number.isNaN(
                            new Date(request.createdAt).getTime()
                          )
                            ? new Date(request.createdAt).toLocaleString()
                            : "Date unavailable"}
                        </p>

                        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
                          {request.message || request.details || ""}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                            Locally saved
                          </span>

                          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                            Not sent to support
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => deleteSupportRequest(request.id)}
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

        {/* Contact form */}
        <section
          id="contact-section"
          className="scroll-mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
        >
          <div className="mb-6 flex items-start gap-3">
            <div className="rounded-xl bg-violet-50 p-3 text-violet-700">
              <Headphones size={23} />
            </div>

            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Contact support
              </h2>

              <p className="mt-1 text-sm leading-5 text-slate-500">
                Fill in the details below to save your support request.
              </p>
            </div>
          </div>

          {status && (
            <div
              role="status"
              aria-live="polite"
              className={`mb-5 flex items-start gap-2 rounded-xl border p-4 text-sm ${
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

          <form onSubmit={submitSupportRequest} className="space-y-5">

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="support-subject"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Subject *
                </label>

                <input
                  id="support-subject"
                  required
                  maxLength={120}
                  value={subject}
                  onChange={(event) => setSubject(event.target.value)}
                  placeholder="What do you need help with?"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="support-category"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Request type *
                </label>

                <select
                  id="support-category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className={inputClass}
                >
                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="support-email"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Email address *
              </label>

              <input
                id="support-email"
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className={inputClass}
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label
                  htmlFor="support-details"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Describe your issue *
                </label>

                <span className="text-xs text-slate-400">
                  {details.length}/3000
                </span>
              </div>

              <textarea
                id="support-details"
                required
                minLength={10}
                maxLength={3000}
                rows={5}
                value={details}
                onChange={(event) => setDetails(event.target.value)}
                placeholder="Explain what happened and what you expected..."
                className={`${inputClass} resize-y leading-6`}
              />

              <p className="mt-2 text-xs leading-5 text-slate-400">
                Do not include passwords, PINs, OTPs or full bank/card details.
              </p>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-violet-700 focus:outline-none focus:ring-4 focus:ring-violet-100 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              <Send size={17} />
              {saving ? "Saving..." : "Save support request"}
            </button>

            <p className="text-xs leading-5 text-slate-400">
              Demo mode: requests are saved in this browser only. No email
              is sent and no server-side support ticket is created.
            </p>

          </form>
        </section>

        <div className="mt-6 flex items-start gap-2 rounded-xl border border-slate-200 bg-white p-4 text-xs leading-5 text-slate-500">
          <AlertCircle size={16} className="mt-0.5 shrink-0 text-slate-400" />
          <p>
            Support history is stored locally in your browser. Clearing browser
            storage may remove these records. Connect a backend support API
            for persistent, account-linked tickets.
          </p>
        </div>

      </div>
    </main>
  );
}
