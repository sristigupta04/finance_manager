
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CreditCard,
  Save,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  LoaderCircle,
} from "lucide-react";

import useCreditCard from "../../hooks/useCreditCard";

const initialForm = {
  cardName: "",
  bankName: "",
  lastFourDigits: "",
  cardType: "Visa",
  creditLimit: "",
  minimumDue: "0",
  statementDate: "",
  dueDate: "",
  currency: "INR",
  status: "Active",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 disabled:cursor-not-allowed disabled:bg-slate-50";

const getCardId = (card) => card?._id ?? card?.id ?? "";

const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  "Something went wrong. Please try again.";

const toDateInput = (value) => {
  if (!value) return "";

  const dateString = String(value);
  const match = dateString.match(/^\d{4}-\d{2}-\d{2}/);

  if (match) return match[0];

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const normalizeCard = (card) => {
  const outstanding =
    card?.outstandingAmount ??
    card?.outstandingBalance ??
    0;

  return {
    cardName: card?.cardName || "",
    bankName: card?.bankName || "",
    lastFourDigits: String(
      card?.lastFourDigits ||
        card?.lastFour ||
        card?.cardNumber ||
        ""
    ).slice(-4),
    cardType: card?.cardType || card?.cardBrand || "Visa",
    creditLimit: card?.creditLimit ?? "",
    outstandingAmount: outstanding,
    minimumDue:
      card?.minimumDue ??
      card?.minimumAmountDue ??
      0,
    statementDate: toDateInput(
      card?.statementDate || card?.billingDate
    ),
    dueDate: toDateInput(card?.dueDate),
    currency: card?.currency || "INR",
    status: card?.status || "Active",
  };
};

export default function EditCreditCard() {
  const params = useParams();
  const id = params.cardId || params.id;
  const navigate = useNavigate();

  const {
    creditCards = [],
    fetchCreditCards,
    updateCreditCard,
    loading: hookLoading = false,
    error: hookError = "",
    clearError,
  } = useCreditCard({ autoFetch: false });

  const [form, setForm] = useState(initialForm);
  const [outstandingAmount, setOutstandingAmount] = useState(0);
  const [initialLoading, setInitialLoading] = useState(true);
  const [cardsLoaded, setCardsLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const card = useMemo(
    () =>
      creditCards.find(
        (item) => String(getCardId(item)) === String(id)
      ),
    [creditCards, id]
  );

  // Load the card from the backend.
  useEffect(() => {
    let active = true;

    const loadCards = async () => {
      setInitialLoading(true);
      setCardsLoaded(false);
      setFetchError("");
      setNotFound(false);

      try {
        await fetchCreditCards();

        if (active) setCardsLoaded(true);
      } catch (err) {
        if (active) {
          setFetchError(getErrorMessage(err));
          setCardsLoaded(true);
        }
      } finally {
        if (active) setInitialLoading(false);
      }
    };

    loadCards();

    return () => {
      active = false;
    };
  }, [fetchCreditCards, id]);

  // Populate the form when the requested card is loaded.
  useEffect(() => {
    if (!cardsLoaded || initialLoading) return;

    if (!card) {
      setNotFound(true);
      return;
    }

    const normalized = normalizeCard(card);

    setForm({
      cardName: normalized.cardName,
      bankName: normalized.bankName,
      lastFourDigits: normalized.lastFourDigits,
      cardType: normalized.cardType,
      creditLimit: String(normalized.creditLimit),
      minimumDue: String(normalized.minimumDue),
      statementDate: normalized.statementDate,
      dueDate: normalized.dueDate,
      currency: normalized.currency,
      status: normalized.status,
    });

    setOutstandingAmount(Number(normalized.outstandingAmount) || 0);
    setNotFound(false);
  }, [card, cardsLoaded, initialLoading]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");

    if (clearError) clearError();
  };

  const creditLimit = Number(form.creditLimit) || 0;

  const availableLimit = Math.max(
    creditLimit - outstandingAmount,
    0
  );

  const utilization =
    creditLimit > 0
      ? Math.min((outstandingAmount / creditLimit) * 100, 100)
      : 0;

  const formatCurrency = (amount, currency = "INR") => {
    try {
      return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
      }).format(Number(amount) || 0);
    } catch {
      return `${currency} ${(Number(amount) || 0).toLocaleString("en-IN")}`;
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving || !card) return;

    setError("");

    const cardName = form.cardName.trim();
    const bankName = form.bankName.trim();
    const lastFourDigits = form.lastFourDigits.trim();

    if (!cardName || !bankName || !/^\d{4}$/.test(lastFourDigits)) {
      setError(
        "Enter card name, bank name and exactly 4 card digits."
      );
      return;
    }

    if (
      form.creditLimit.trim() === "" ||
      !/^\d+(\.\d{1,2})?$/.test(form.creditLimit.trim())
    ) {
      setError("Enter a valid credit limit with up to 2 decimal places.");
      return;
    }

    const newCreditLimit = Number(form.creditLimit);

    if (!Number.isFinite(newCreditLimit) || newCreditLimit <= 0) {
      setError("Credit limit must be greater than zero.");
      return;
    }

    // Do not allow a limit below the already-recorded outstanding balance.
    if (outstandingAmount > newCreditLimit) {
      setError(
        "Credit limit cannot be lower than the current outstanding balance."
      );
      return;
    }

    if (
      form.minimumDue.trim() === "" ||
      !/^\d+(\.\d{1,2})?$/.test(form.minimumDue.trim())
    ) {
      setError("Enter a valid minimum due amount.");
      return;
    }

    const minimumDue = Number(form.minimumDue);

    if (
      !Number.isFinite(minimumDue) ||
      minimumDue < 0 ||
      minimumDue > outstandingAmount
    ) {
      setError(
        "Minimum due must be between zero and the outstanding amount."
      );
      return;
    }

    if (
      form.statementDate &&
      form.dueDate &&
      form.dueDate < form.statementDate
    ) {
      setError(
        "Payment due date should not be before statement date."
      );
      return;
    }

    const currentId = String(getCardId(card));

    const duplicate = creditCards.some((item) => {
      if (String(getCardId(item)) === currentId) return false;

      const existing = normalizeCard(item);

      return (
        existing.lastFourDigits === lastFourDigits &&
        existing.bankName.trim().toLowerCase() ===
          bankName.toLowerCase()
      );
    });

    if (duplicate) {
      setError(
        "A card with these last four digits already exists for this bank."
      );
      return;
    }

    // Keep the existing outstanding amount.
    // Payments must update it through the payment service, not this form.
    const payload = {
      cardName,
      bankName,
      lastFourDigits,
      cardType: form.cardType,
      creditLimit: newCreditLimit,
      outstandingAmount,
      availableLimit,
      statementDate: form.statementDate || "",
      dueDate: form.dueDate || "",
      minimumDue,
      currency: form.currency,
      status: form.status,
    };

    setSaving(true);

    try {
      await updateCreditCard(currentId, payload);

      navigate(`/credit-cards/${encodeURIComponent(currentId)}`, {
        replace: true,
        state: {
          message: "Credit card updated successfully.",
        },
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (initialLoading || (hookLoading && !cardsLoaded)) {
    return (
      <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3">
        <LoaderCircle
          size={30}
          className="animate-spin text-violet-600"
        />
        <p className="text-sm font-medium text-slate-500">
          Loading credit card...
        </p>
      </div>
    );
  }

  if (fetchError || hookError) {
    return (
      <main className="mx-auto max-w-xl px-5 py-16 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <AlertCircle size={26} />
        </div>

        <h1 className="mt-5 text-xl font-bold text-slate-900">
          Unable to load credit card
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          {fetchError || hookError}
        </p>

        <button
          type="button"
          onClick={() => {
            setFetchError("");
            if (clearError) clearError();

            fetchCreditCards().catch((err) =>
              setFetchError(getErrorMessage(err))
            );
          }}
          className="mt-6 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
        >
          Try Again
        </button>
      </main>
    );
  }

  if (notFound || !card) {
    return (
      <div className="mx-auto max-w-xl px-6 py-16 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <CreditCard size={27} />
        </div>

        <h1 className="mt-5 text-xl font-bold text-slate-900">
          Credit card not found
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          This card may have been deleted or is no longer available.
        </p>

        <Link
          to="/credit-cards"
          className="mt-6 inline-flex rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
        >
          Back to Credit Cards
        </Link>
      </div>
    );
  }

  const detailUrl = `/credit-cards/${encodeURIComponent(
    String(getCardId(card))
  )}`;

  return (
    <main className="min-h-screen bg-slate-50/80 p-4 text-slate-900 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <header>
          <Link
            to={detailUrl}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-violet-700"
          >
            <ArrowLeft size={17} />
            Back to Card Details
          </Link>

          <div className="mt-5 flex items-center gap-4">
            <div className="rounded-2xl border border-violet-100 bg-violet-50 p-3.5 text-violet-700">
              <CreditCard size={26} />
            </div>

            <div>
              <p className="text-sm font-semibold text-violet-700">
                Banking / Credit Cards
              </p>

              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Edit Credit Card
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Update your card information and payment preferences.
              </p>
            </div>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-7 p-5 sm:p-8">
            <div>
              <SectionHeading
                title="Card Information"
                description="Update your card identity and network details."
              />

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <Field label="Card Nickname *">
                  <input
                    required
                    name="cardName"
                    value={form.cardName}
                    onChange={handleChange}
                    maxLength={50}
                    placeholder="e.g. My Credit Card"
                    className={inputClass}
                    disabled={saving}
                  />
                </Field>

                <Field label="Bank / Provider *">
                  <input
                    required
                    name="bankName"
                    value={form.bankName}
                    onChange={handleChange}
                    maxLength={60}
                    placeholder="e.g. HDFC Bank"
                    className={inputClass}
                    disabled={saving}
                  />
                </Field>

                <Field label="Last 4 Digits *">
                  <input
                    required
                    name="lastFourDigits"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={4}
                    pattern="[0-9]{4}"
                    value={form.lastFourDigits}
                    onChange={(event) =>
                      handleChange({
                        target: {
                          name: "lastFourDigits",
                          value: event.target.value
                            .replace(/\D/g, "")
                            .slice(0, 4),
                        },
                      })
                    }
                    placeholder="1234"
                    className={inputClass}
                    disabled={saving}
                  />
                </Field>

                <Field label="Card Network">
                  <select
                    name="cardType"
                    value={form.cardType}
                    onChange={handleChange}
                    className={inputClass}
                    disabled={saving}
                  >
                    <option value="Visa">Visa</option>
                    <option value="Mastercard">Mastercard</option>
                    <option value="RuPay">RuPay</option>
                    <option value="American Express">
                      American Express
                    </option>
                    <option value="Other">Other</option>
                  </select>
                </Field>
              </div>
            </div>

            <Divider />

            <div>
              <SectionHeading
                title="Credit Details"
                description="Manage the credit limit and view your recorded balance."
              />

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <Field label="Credit Limit *">
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    name="creditLimit"
                    value={form.creditLimit}
                    onChange={handleChange}
                    placeholder="Enter credit limit"
                    className={inputClass}
                    disabled={saving}
                  />
                </Field>

                <Field label="Outstanding Amount">
                  <input
                    type="text"
                    value={formatCurrency(outstandingAmount, form.currency)}
                    readOnly
                    className={`${inputClass} cursor-not-allowed bg-slate-50 font-semibold text-slate-600`}
                  />
                  <p className="mt-1 text-xs text-slate-400">
                    Updated through recorded card payments and transactions.
                  </p>
                </Field>

                <Field label="Minimum Due">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    name="minimumDue"
                    value={form.minimumDue}
                    onChange={handleChange}
                    placeholder="Minimum payment"
                    className={inputClass}
                    disabled={saving}
                  />
                </Field>

                <Field label="Currency">
                  <select
                    name="currency"
                    value={form.currency}
                    onChange={handleChange}
                    className={inputClass}
                    disabled={saving}
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                </Field>
              </div>

              <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-700">
                      Available Credit
                    </p>
                    <p className="mt-1 text-xl font-bold text-violet-700">
                      {formatCurrency(availableLimit, form.currency)}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs text-slate-500">
                      Credit Utilization
                    </p>
                    <p className="mt-1 font-bold text-slate-800">
                      {utilization.toFixed(1)}%
                    </p>
                  </div>
                </div>

                <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white">
                  <div
                    className={`h-full rounded-full transition-all ${
                      utilization >= 80
                        ? "bg-rose-500"
                        : utilization >= 50
                          ? "bg-amber-500"
                          : "bg-violet-600"
                    }`}
                    style={{ width: `${utilization}%` }}
                  />
                </div>
              </div>
            </div>

            <Divider />

            <div>
              <SectionHeading
                title="Payment Details"
                description="Update statement and payment due dates."
              />

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <Field label="Statement Date">
                  <input
                    type="date"
                    name="statementDate"
                    value={form.statementDate}
                    onChange={handleChange}
                    className={inputClass}
                    disabled={saving}
                  />
                </Field>

                <Field label="Payment Due Date">
                  <input
                    type="date"
                    name="dueDate"
                    value={form.dueDate}
                    min={form.statementDate || undefined}
                    onChange={handleChange}
                    className={inputClass}
                    disabled={saving}
                  />
                </Field>
              </div>
            </div>

            <Divider />

            <div>
              <SectionHeading
                title="Card Status"
                description="Manage the current status of this card."
              />

              <div className="mt-5">
                <Field label="Status">
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    className={inputClass}
                    disabled={saving}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Blocked">Blocked</option>
                  </select>
                </Field>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <ShieldCheck
                size={19}
                className="mt-0.5 shrink-0 text-violet-700"
              />

              <p className="text-xs leading-5 text-slate-600">
                Only the last four digits should be stored. Never enter
                your full card number, CVV, PIN or OTP.
              </p>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
              <Link
                to={detailUrl}
                className="rounded-xl border border-slate-200 px-5 py-3 text-center text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                Cancel
              </Link>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <LoaderCircle size={17} className="animate-spin" />
                ) : (
                  <Save size={17} />
                )}
                {saving ? "Saving Changes..." : "Save Changes"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}

function SectionHeading({ title, description }) {
  return (
    <div>
      <h2 className="font-bold text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-semibold text-slate-700">
        {label}
      </span>
      {children}
    </label>
  );
}

function Divider() {
  return <div className="border-t border-slate-100" />;
}
