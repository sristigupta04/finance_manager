
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Save,
  Wallet,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  LoaderCircle,
} from "lucide-react";

import useBankAccount from "../../hooks/useBankAccount";

const initialForm = {
  accountName: "",
  bankName: "",
  accountType: "Savings",
  accountNumber: "",
  openingBalance: "0",
  currency: "INR",
  status: "Active",
  notes: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 disabled:cursor-not-allowed disabled:bg-slate-50";

const getAccountId = (account) =>
  account?._id ?? account?.id ?? "";

const normalizeAccount = (account) => ({
  accountName: account?.accountName || account?.name || "",
  bankName: account?.bankName || "",
  accountType:
    account?.accountType || account?.type || "Savings",
  accountNumber: String(
    account?.accountNumber ||
      account?.lastFour ||
      account?.lastFourDigits ||
      ""
  ).slice(-4),
  openingBalance:
    account?.openingBalance ??
    account?.balance ??
    account?.currentBalance ??
    0,
  currency: account?.currency || "INR",
  status: account?.status || "Active",
  notes: account?.notes || "",
});

const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  "Something went wrong. Please try again.";

const formatAmount = (value) => {
  const amount = Number(value);

  return Number.isFinite(amount)
    ? amount.toFixed(2)
    : "0.00";
};

export default function EditBankAccount() {
  const { accountId } = useParams();
  const navigate = useNavigate();

  const {
    accounts = [],
    fetchAccounts,
    updateAccount,
    loading: hookLoading = false,
    error: hookError = "",
    clearError,
  } = useBankAccount({ autoFetch: false });

  const [form, setForm] = useState(initialForm);
  const [initialLoading, setInitialLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [accountLoaded, setAccountLoaded] = useState(false);

  const account = useMemo(
    () =>
      accounts.find(
        (item) =>
          String(getAccountId(item)) === String(accountId)
      ),
    [accounts, accountId]
  );

  // Fetch the actual account from the backend.
  useEffect(() => {
    let active = true;

    const loadAccount = async () => {
      setInitialLoading(true);
      setFetchError("");
      setNotFound(false);
      setAccountLoaded(false);

      try {
        await fetchAccounts();

        if (active) {
          setAccountLoaded(true);
        }
      } catch (err) {
        if (active) {
          setFetchError(getErrorMessage(err));
          setAccountLoaded(true);
        }
      } finally {
        if (active) {
          setInitialLoading(false);
        }
      }
    };

    loadAccount();

    return () => {
      active = false;
    };
  }, [fetchAccounts, accountId]);

  // Populate the form after the backend account list is available.
  useEffect(() => {
    if (!accountLoaded || initialLoading) return;

    if (!account) {
      setNotFound(true);
      return;
    }

    const normalized = normalizeAccount(account);

    setForm({
      ...normalized,
      openingBalance: String(normalized.openingBalance),
    });

    setNotFound(false);
  }, [account, accountLoaded, initialLoading]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
    setFetchError("");

    if (clearError) clearError();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving || !account) return;

    setError("");
    setSuccess("");
    setFetchError("");

    const accountName = form.accountName.trim();
    const bankName = form.bankName.trim();
    const accountNumber = form.accountNumber.trim();
    const notes = form.notes.trim();

    if (!accountName || !bankName || !accountNumber) {
      setError("Please fill in all required fields.");
      return;
    }

    if (!/^\d{4}$/.test(accountNumber)) {
      setError("Enter exactly the last 4 digits of the account number.");
      return;
    }

    if (
      form.openingBalance.trim() === "" ||
      !/^\d+(\.\d{1,2})?$/.test(form.openingBalance.trim())
    ) {
      setError("Enter a valid opening balance with up to 2 decimal places.");
      return;
    }

    const openingBalance = Number(form.openingBalance);

    if (!Number.isFinite(openingBalance) || openingBalance < 0) {
      setError("Opening balance cannot be negative.");
      return;
    }

    const currentId = String(getAccountId(account));

    // Avoid duplicate bank + last-four combinations.
    const duplicate = accounts.some((item) => {
      if (String(getAccountId(item)) === currentId) {
        return false;
      }

      const existing = normalizeAccount(item);

      return (
        existing.accountNumber === accountNumber &&
        existing.bankName.trim().toLowerCase() ===
          bankName.toLowerCase()
      );
    });

    if (duplicate) {
      setError(
        "An account with these last four digits already exists for this bank."
      );
      return;
    }

    // Do not update currentBalance here.
    // Opening balance and current balance are different financial values.
    const payload = {
      accountName,
      bankName,
      accountType: form.accountType,
      accountNumber,
      openingBalance,
      currency: form.currency,
      status: form.status,
      notes,
    };

    setSaving(true);

    try {
      await updateAccount(currentId, payload);

      setSuccess("Bank account updated successfully.");

      // Navigate only after the backend update succeeds.
      navigate(
        `/bank-accounts/${encodeURIComponent(currentId)}`,
        {
          replace: true,
          state: { message: "Bank account updated successfully." },
        }
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (initialLoading || hookLoading && !accountLoaded) {
    return (
      <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3">
        <LoaderCircle
          size={30}
          className="animate-spin text-violet-600"
        />
        <p className="text-sm font-medium text-slate-500">
          Loading account details...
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
          Unable to load account
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          {fetchError || hookError}
        </p>

        <button
          type="button"
          onClick={() => {
            setFetchError("");
            if (clearError) clearError();
            fetchAccounts().catch((err) =>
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

  if (notFound || !account) {
    return (
      <div className="mx-auto max-w-xl px-6 py-16 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <Wallet size={27} />
        </div>

        <h1 className="mt-5 text-xl font-bold text-slate-900">
          Account not found
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          This bank account may have been deleted or is no longer available.
        </p>

        <Link
          to="/bank-accounts"
          className="mt-6 inline-flex rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
        >
          Back to Bank Accounts
        </Link>
      </div>
    );
  }

  const detailUrl = `/bank-accounts/${encodeURIComponent(
    String(getAccountId(account))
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
            Back to Account Details
          </Link>

          <div className="mt-5 flex items-center gap-4">
            <div className="rounded-2xl border border-violet-100 bg-violet-50 p-3.5 text-violet-700">
              <Wallet size={26} />
            </div>

            <div>
              <p className="text-sm font-semibold text-violet-700">
                Banking / Bank Accounts
              </p>

              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Edit Bank Account
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Update your account information and preferences.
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

        {success && (
          <div
            role="status"
            className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
          >
            <CheckCircle2 size={19} />
            {success}
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-7 p-5 sm:p-8">
            <div>
              <SectionHeading
                title="Account Information"
                description="Update your account name and banking details."
              />

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <Field label="Account Nickname *">
                  <input
                    required
                    name="accountName"
                    value={form.accountName}
                    onChange={handleChange}
                    maxLength={50}
                    placeholder="e.g. Personal Savings"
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
                    placeholder="e.g. SBI"
                    className={inputClass}
                    disabled={saving}
                  />
                </Field>

                <Field label="Account Type">
                  <select
                    name="accountType"
                    value={form.accountType}
                    onChange={handleChange}
                    className={inputClass}
                    disabled={saving}
                  >
                    <option value="Savings">Savings</option>
                    <option value="Current">Current</option>
                    <option value="Salary">Salary</option>
                    <option value="Business">Business</option>
                    <option value="Cash">Cash</option>
                    <option value="Other">Other</option>
                  </select>
                </Field>

                <Field label="Last 4 Digits *">
                  <input
                    required
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    name="accountNumber"
                    value={form.accountNumber}
                    onChange={(event) =>
                      handleChange({
                        target: {
                          name: "accountNumber",
                          value: event.target.value
                            .replace(/\D/g, "")
                            .slice(0, 4),
                        },
                      })
                    }
                    maxLength={4}
                    pattern="[0-9]{4}"
                    placeholder="1234"
                    className={inputClass}
                    disabled={saving}
                  />
                </Field>
              </div>
            </div>

            <Divider />

            <div>
              <SectionHeading
                title="Account Balance"
                description="Update the opening balance and currency."
              />

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <Field label="Opening Balance">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    name="openingBalance"
                    value={form.openingBalance}
                    onChange={handleChange}
                    placeholder="Enter opening balance"
                    className={inputClass}
                    disabled={saving}
                  />
                  <p className="mt-1 text-xs text-slate-400">
                    This does not directly change your current balance.
                  </p>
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
            </div>

            <Divider />

            <div>
              <SectionHeading
                title="Account Preferences"
                description="Manage account status and additional notes."
              />

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <Field label="Account Status">
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    className={inputClass}
                    disabled={saving}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Closed">Closed</option>
                  </select>
                </Field>

                <Field label="Notes">
                  <input
                    name="notes"
                    value={form.notes}
                    onChange={handleChange}
                    maxLength={250}
                    placeholder="Optional notes"
                    className={inputClass}
                    disabled={saving}
                  />
                </Field>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <ShieldCheck
                size={19}
                className="mt-0.5 shrink-0 text-violet-700"
              />

              <p className="text-xs leading-5 text-slate-600">
                Only the last four digits of your account number should
                be stored. Never enter your full account number, PIN,
                OTP or banking password.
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
