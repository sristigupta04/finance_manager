
import { useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  CalendarDays,
  CreditCard,
  Landmark,
  Pencil,
  ReceiptText,
  ShieldCheck,
  Wallet,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import useBankAccount from "../../hooks/useBankAccount";
import useBankTransaction from "../../hooks/useBankTransaction";

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const getId = (item) => String(item?._id ?? item?.id ?? "");

const money = (amount, currency = "INR") => {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(toNumber(amount));
  } catch {
    return `${currency} ${toNumber(amount).toLocaleString("en-IN")}`;
  }
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const normalizeAccount = (account) => ({
  ...account,
  id: getId(account),
  accountName: account.accountName || account.name || "Bank Account",
  bankName: account.bankName || "Bank",
  accountType: account.accountType || account.type || "Account",
  accountNumber: account.accountNumber || account.lastFour || "",
  currentBalance: toNumber(
    account.currentBalance ?? account.balance ?? account.openingBalance
  ),
  openingBalance: toNumber(
    account.openingBalance ?? account.balance
  ),
  currency: account.currency || "INR",
  status: account.status || "Active",
});

function InfoRow({ label, value }) {
  return (
    <div className="flex flex-col gap-1 border-b border-slate-100 py-4 last:border-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="break-words text-sm font-semibold text-slate-800 sm:text-right">
        {value || "—"}
      </span>
    </div>
  );
}

function ActionLink({ to, icon: Icon, children }) {
  return (
    <Link
      to={to}
      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
    >
      <span className="flex items-center gap-3">
        <Icon size={17} />
        {children}
      </span>
      <ArrowUpRight size={16} />
    </Link>
  );
}

function TransactionRow({ transaction, currency }) {
  const type = String(transaction.type || "").toLowerCase();
  const isIncome = ["income", "credit", "deposit"].includes(type);

  const amount = toNumber(
    transaction.amount ?? transaction.transactionAmount
  );

  return (
    <div className="flex flex-col gap-3 border-b border-slate-100 py-4 last:border-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            isIncome
              ? "bg-emerald-50 text-emerald-600"
              : "bg-rose-50 text-rose-600"
          }`}
        >
          {isIncome ? (
            <ArrowUpRight size={19} />
          ) : (
            <ArrowUpRight size={19} className="rotate-90" />
          )}
        </div>

        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-800">
            {transaction.description ||
              transaction.title ||
              transaction.category ||
              "Bank Transaction"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {formatDate(
              transaction.date || transaction.createdAt
            )}
            {transaction.referenceNumber
              ? ` · ${transaction.referenceNumber}`
              : ""}
          </p>
        </div>
      </div>

      <p
        className={`text-sm font-bold sm:text-right ${
          isIncome ? "text-emerald-600" : "text-rose-600"
        }`}
      >
        {isIncome ? "+" : "-"}
        {money(amount, currency)}
      </p>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-violet-600" />
      <p className="mt-4 text-sm font-medium text-slate-500">
        Loading account details...
      </p>
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center">
      <AlertCircle className="mx-auto text-rose-500" size={32} />
      <h2 className="mt-3 font-bold text-slate-900">
        Unable to load account
      </h2>
      <p className="mt-2 text-sm text-slate-500">
        {message || "Something went wrong while loading account details."}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700"
      >
        <RefreshCw size={16} />
        Try again
      </button>
    </div>
  );
}

export default function BankAccountDetails() {
  const navigate = useNavigate();
  const { accountId } = useParams();

  const {
    accounts = [],
    loading: accountsLoading,
    error: accountsError,
    fetchAccounts,
    clearError: clearAccountError,
  } = useBankAccount({ autoFetch: true });

  const {
    transactions = [],
    loading: transactionsLoading,
    error: transactionsError,
    fetchTransactionsByAccount,
    fetchByAccount,
    clearError: clearTransactionError,
  } = useBankTransaction({ autoFetch: false });

  const account = useMemo(() => {
    const found = accounts.find(
      (item) => getId(item) === String(accountId)
    );

    return found ? normalizeAccount(found) : null;
  }, [accounts, accountId]);

  const balance = account?.currentBalance ?? 0;
  const openingBalance = account?.openingBalance ?? 0;
  const currency = account?.currency || "INR";

  const accountNumber = account?.accountNumber
    ? String(account.accountNumber).slice(-4)
    : "";

  const isArchived =
    String(account?.status || "").toLowerCase() === "archived";

  const details = account
    ? [
        ["Account nickname", account.accountName],
        ["Bank / Provider", account.bankName],
        ["Account type", account.accountType],
        [
          "Last 4 digits",
          accountNumber ? `•••• ${accountNumber}` : "Not provided",
        ],
        ["Currency", currency],
        ["Status", account.status],
        ["Date added", formatDate(account.createdAt)],
      ]
    : [];

  const recentTransactions = useMemo(() => {
    return [...transactions]
      .sort((a, b) => {
        const dateA = new Date(
          a.date || a.createdAt || 0
        ).getTime();

        const dateB = new Date(
          b.date || b.createdAt || 0
        ).getTime();

        return dateB - dateA;
      })
      .slice(0, 5);
  }, [transactions]);

  const handleRefresh = async () => {
    clearAccountError?.();
    clearTransactionError?.();

    await Promise.allSettled([
      fetchAccounts?.(),
      (fetchByAccount || fetchTransactionsByAccount)?.(
        accountId
      ),
    ]);
  };

  if (accountsLoading && accounts.length === 0) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <LoadingState />
        </div>
      </main>
    );
  }

  if (accountsError && !account) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <ErrorState
            message={accountsError}
            onRetry={handleRefresh}
          />
        </div>
      </main>
    );
  }

  if (!account) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
            <Building2 size={30} />
          </div>

          <h1 className="mt-5 text-2xl font-bold text-slate-900">
            Account not found
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            This account could not be found in your saved bank accounts.
          </p>

          <button
            type="button"
            onClick={() => navigate("/bank-accounts")}
            className="mt-6 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-700"
          >
            Back to Bank Accounts
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">

        <button
          type="button"
          onClick={() => navigate("/bank-accounts")}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-violet-700"
        >
          <ArrowLeft size={17} />
          Back to Accounts
        </button>

        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-violet-600">
              Banking / Account Details
            </p>

            <h1 className="mt-2 break-words text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {account.accountName}
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              {account.bankName} · {account.accountType}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to={`/bank-accounts/${encodeURIComponent(account.id)}/edit`}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50"
            >
              <Pencil size={16} />
              Edit Account
            </Link>

            <Link
              to="/money-transfers"
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
            >
              <ArrowUpRight size={16} />
              Money Transfers
            </Link>
          </div>
        </header>

        {/* Balance overview */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-slate-500">
                <Wallet size={18} />
                <p className="text-sm font-medium">Current balance</p>
              </div>

              <h2 className="mt-3 break-words text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                {money(balance, currency)}
              </h2>

              <p className="mt-3 text-sm text-slate-500">
                {account.bankName}
                {accountNumber
                  ? ` · •••• ${accountNumber}`
                  : " · No account number"}
              </p>
            </div>

            <span
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
                isArchived
                  ? "bg-slate-100 text-slate-600"
                  : "bg-emerald-50 text-emerald-700"
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-current" />
              {account.status}
            </span>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Opening balance</p>
              <p className="mt-2 text-xl font-bold text-slate-900">
                {money(openingBalance, currency)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Account type</p>
              <p className="mt-2 text-xl font-bold text-slate-900">
                {account.accountType}
              </p>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Account information */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-2">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-violet-50 p-2.5 text-violet-600">
                <Landmark size={20} />
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Account Information
                </h2>
                <p className="text-sm text-slate-500">
                  Saved account details
                </p>
              </div>
            </div>

            <div className="mt-5">
              {details.map(([label, value]) => (
                <InfoRow key={label} label={label} value={value} />
              ))}
            </div>

            {account.notes && (
              <div className="mt-5 rounded-xl bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-700">
                  Notes
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                  {account.notes}
                </p>
              </div>
            )}
          </section>

          {/* Quick actions */}
          <aside className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-lg font-bold text-slate-900">
                Quick Actions
              </h2>

              <div className="mt-4 space-y-3">
                <ActionLink to="/bank-accounts" icon={Building2}>
                  All Bank Accounts
                </ActionLink>

                <ActionLink to="/bank-transactions" icon={ReceiptText}>
                  Bank Transactions
                </ActionLink>

                <ActionLink to="/bank-statements" icon={CalendarDays}>
                  Bank Statements
                </ActionLink>

                <ActionLink to="/reconciliation" icon={ShieldCheck}>
                  Reconciliation
                </ActionLink>

                <ActionLink to="/credit-cards" icon={CreditCard}>
                  Credit Cards
                </ActionLink>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-center gap-2 text-slate-700">
                <ShieldCheck size={19} />
                <h2 className="font-bold">Data & Security</h2>
              </div>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                These details are loaded from your Finora account records.
                The displayed balance is the value saved in Finora and is
                not a live bank-verified balance.
              </p>
            </section>
          </aside>
        </div>

        {/* Recent transactions */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Recent Transactions
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Activity linked to this bank account
              </p>
            </div>

            <Link
              to={`/bank-transactions?accountId=${encodeURIComponent(account.id)}`}
              className="text-sm font-semibold text-violet-600 hover:text-violet-700"
            >
              View all transactions →
            </Link>
          </div>

          {transactionsLoading ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Loading account transactions...
            </div>
          ) : transactionsError ? (
            <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4">
              <p className="text-sm text-rose-700">
                {transactionsError}
              </p>
              <button
                type="button"
                onClick={() =>
                  (fetchByAccount || fetchTransactionsByAccount)?.(
                    account.id
                  )
                }
                className="mt-3 text-sm font-semibold text-rose-700 underline"
              >
                Retry
              </button>
            </div>
          ) : recentTransactions.length > 0 ? (
            <div className="mt-4">
              {recentTransactions.map((transaction) => (
                <TransactionRow
                  key={getId(transaction) || transaction.referenceNumber}
                  transaction={transaction}
                  currency={currency}
                />
              ))}
            </div>
          ) : (
            <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-5 py-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white text-slate-400">
                <ReceiptText size={23} />
              </div>

              <h3 className="mt-3 font-semibold text-slate-800">
                No transactions found
              </h3>

              <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">
                Transactions linked to this account will appear here.
              </p>

              <Link
                to={`/bank-transactions?accountId=${encodeURIComponent(account.id)}`}
                className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-violet-200 hover:text-violet-700"
              >
                <ReceiptText size={16} />
                Go to Bank Transactions
              </Link>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
