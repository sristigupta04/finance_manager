import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Wallet,
  CalendarDays,
  ShieldCheck,
  Receipt,
} from "lucide-react";

import useCreditCard from "../../hooks/useCreditCard";
import useBankAccount from "../../hooks/useBankAccount";

const today = () => new Date().toISOString().slice(0, 10);

const formatMoney = (value, currency = "INR") => {
  const amount = Number(value);
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(Number.isFinite(amount) ? amount : 0);
  } catch {
    return `${currency} ${Number.isFinite(amount) ? amount : 0}`;
  }
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const inputClass =
  "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-50 disabled:bg-slate-50";

export default function CreditCardPayment() {
  const { cardId } = useParams();
  const navigate = useNavigate();

  const {
    creditCards = [],
    loading: cardsLoading,
    error: cardsError,
    fetchCreditCards,
    makePayment,
    fetchPayments,
  } = useCreditCard({ autoFetch: true });

  const { accounts = [], fetchAccounts } = useBankAccount({
    autoFetch: true,
  });

  const [amount, setAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(today());
  const [paymentMethod, setPaymentMethod] = useState("Bank Transfer");
  const [accountId, setAccountId] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [payments, setPayments] = useState([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const card = useMemo(
    () =>
      creditCards.find(
        (item) => String(item._id ?? item.id) === String(cardId)
      ) || null,
    [creditCards, cardId]
  );

  const activeAccounts = useMemo(
    () =>
      accounts.filter(
        (account) =>
          String(account.status || "Active").toLowerCase() === "active"
      ),
    [accounts]
  );

  const loadPayments = async () => {
    if (!cardId) return;
    setPaymentsLoading(true);
    try {
      const result = await fetchPayments(cardId);
      const list = result?.payments ?? result?.data?.payments ?? [];
      setPayments(Array.isArray(list) ? list : []);
    } catch {
      setPayments([]);
    } finally {
      setPaymentsLoading(false);
    }
  };

  useEffect(() => {
    loadPayments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardId]);

  const creditLimit = toNumber(card?.creditLimit);
  const outstanding = toNumber(card?.outstandingAmount);
  const available = Math.max(0, creditLimit - outstanding);
  const selectedAccount = activeAccounts.find(
    (account) => String(account._id ?? account.id) === String(accountId)
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!card) {
      setError("Credit card not found.");
      return;
    }

    const value = Number(amount);

    if (!Number.isFinite(value) || value <= 0) {
      setError("Enter a payment amount greater than zero.");
      return;
    }

    if (value > outstanding) {
      setError("Payment amount cannot exceed the outstanding balance.");
      return;
    }

    if (
      selectedAccount &&
      value > toNumber(selectedAccount.currentBalance)
    ) {
      setError("Selected account does not have enough balance.");
      return;
    }

    setSaving(true);

    try {
      await makePayment(card._id ?? card.id, {
        amount: value,
        paymentDate,
        paymentMethod,
        referenceNumber: referenceNumber.trim(),
        notes: notes.trim(),
        accountId:
          selectedAccount?._id ?? selectedAccount?.id ?? undefined,
      });

      setSuccess("Payment recorded successfully.");
      setAmount("");
      setReferenceNumber("");
      setNotes("");

      await Promise.all([
        fetchCreditCards(),
        fetchAccounts(),
        loadPayments(),
      ]);
    } catch (submitError) {
      setError(
        submitError?.response?.data?.message ||
          submitError?.message ||
          "Unable to record payment. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  if (cardsLoading && !card) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-violet-600" />
      </main>
    );
  }

  if (!card) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-10">
        <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
            <CreditCard size={26} />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            Credit card not found
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {cardsError || "This card may have been removed."}
          </p>
          <Link
            to="/credit-cards"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-800"
          >
            <ArrowLeft size={16} />
            Back to Credit Cards
          </Link>
        </div>
      </main>
    );
  }

  const currency = card.currency || "INR";

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <header>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-violet-700"
          >
            <ArrowLeft size={16} />
            Back
          </button>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Record Card Payment
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {card.cardName} · {card.bankName} · •••• {card.lastFourDigits}
          </p>
        </header>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Summary label="Outstanding" value={formatMoney(outstanding, currency)} tone="rose" />
          <Summary label="Available credit" value={formatMoney(available, currency)} tone="emerald" />
          <Summary label="Credit limit" value={formatMoney(creditLimit, currency)} tone="violet" />
        </section>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
          >
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            {success}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
        >
          <h2 className="text-lg font-bold text-slate-900">Payment details</h2>
          <p className="mt-1 text-sm text-slate-500">
            Card repayments reduce the outstanding balance and are not counted
            as new expenses.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="payment-amount" className="text-sm font-semibold text-slate-700">
                Payment amount *
              </label>
              <input
                id="payment-amount"
                type="number"
                min="0.01"
                max={outstanding || undefined}
                step="0.01"
                required
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0.00"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="payment-date" className="text-sm font-semibold text-slate-700">
                Payment date *
              </label>
              <input
                id="payment-date"
                type="date"
                required
                value={paymentDate}
                onChange={(event) => setPaymentDate(event.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="payment-method" className="text-sm font-semibold text-slate-700">
                Payment method
              </label>
              <select
                id="payment-method"
                value={paymentMethod}
                onChange={(event) => setPaymentMethod(event.target.value)}
                className={inputClass}
              >
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label htmlFor="payment-account" className="text-sm font-semibold text-slate-700">
                Pay from account (optional)
              </label>
              <select
                id="payment-account"
                value={accountId}
                onChange={(event) => setAccountId(event.target.value)}
                className={inputClass}
              >
                <option value="">No account debit</option>
                {activeAccounts.map((account) => (
                  <option
                    key={account._id ?? account.id}
                    value={String(account._id ?? account.id)}
                  >
                    {account.accountName} · {formatMoney(account.currentBalance, account.currency)}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-slate-500">
                If selected, this account is debited in the same operation.
              </p>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="payment-reference" className="text-sm font-semibold text-slate-700">
                Reference number
              </label>
              <input
                id="payment-reference"
                type="text"
                maxLength={150}
                value={referenceNumber}
                onChange={(event) => setReferenceNumber(event.target.value)}
                placeholder="Optional reference number"
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="payment-notes" className="text-sm font-semibold text-slate-700">
                Notes
              </label>
              <textarea
                id="payment-notes"
                rows={3}
                maxLength={1000}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Optional notes"
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => navigate(-1)}
              disabled={saving}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || outstanding <= 0}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-6 py-3 text-sm font-semibold text-white hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Wallet size={17} />
              {saving ? "Recording..." : "Record Payment"}
            </button>
          </div>
        </form>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
              <Receipt size={20} />
            </div>
            <div>
              <h2 className="font-bold text-slate-900">Payment history</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {payments.length} recorded payment{payments.length === 1 ? "" : "s"}
              </p>
            </div>
          </div>

          {paymentsLoading ? (
            <p className="mt-5 text-sm text-slate-500">Loading payments...</p>
          ) : payments.length === 0 ? (
            <p className="mt-5 rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
              No payments recorded yet.
            </p>
          ) : (
            <div className="mt-5 divide-y divide-slate-100">
              {payments.map((payment) => (
                <div
                  key={payment._id || payment.id}
                  className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {formatMoney(payment.amount, currency)}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <CalendarDays size={12} />
                      {formatDate(payment.paymentDate)}
                      {payment.paymentMethod ? ` · ${payment.paymentMethod}` : ""}
                      {payment.referenceNumber ? ` · ${payment.referenceNumber}` : ""}
                    </p>
                  </div>
                  <span className="inline-flex w-fit items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 size={12} />
                    Completed
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <ShieldCheck size={18} className="mt-0.5 shrink-0 text-emerald-600" />
          <p className="text-xs leading-5 text-slate-500">
            Finora never stores full card numbers, CVV or PIN. Payments are
            recorded against your own records only.
          </p>
        </div>
      </div>
    </main>
  );
}

function Summary({ label, value, tone }) {
  const tones = {
    rose: "text-rose-600",
    emerald: "text-emerald-700",
    violet: "text-violet-700",
  };
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className={`mt-2 text-xl font-bold ${tones[tone]}`}>{value}</p>
    </article>
  );
}
