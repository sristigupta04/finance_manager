
import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Wallet,
  CreditCard,
  Building2,
  ArrowLeftRight,
  ReceiptText,
  FileSpreadsheet,
  ClipboardCheck,
  Plus,
  ArrowUpRight,
  TrendingUp,
  ShieldCheck,
  Landmark,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import useBankAccount from "../../hooks/useBankAccount";
import useCreditCard from "../../hooks/useCreditCard";

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const getId = (item) => String(item?._id ?? item?.id ?? "");

const isActive = (item) => {
  const status = String(item?.status || "Active").toLowerCase();

  return !["archived", "inactive", "closed", "blocked", "cancelled"].includes(
    status
  );
};

const formatMoney = (value, currency = "INR") => {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(toNumber(value));
  } catch {
    return `${currency} ${toNumber(value).toLocaleString("en-IN")}`;
  }
};

const normalizeAccount = (account) => ({
  ...account,
  id: getId(account),
  accountName: account.accountName || account.name || "Unnamed account",
  bankName: account.bankName || "Bank",
  accountType: account.accountType || account.type || "Account",
  accountNumber: account.accountNumber || account.lastFour || "",
  currentBalance: toNumber(
    account.currentBalance ?? account.balance ?? account.openingBalance
  ),
  currency: account.currency || "INR",
  status: account.status || "Active",
});

const normalizeCard = (card) => {
  const creditLimit = toNumber(card.creditLimit);

  const outstandingAmount = toNumber(
    card.outstandingAmount ?? card.outstandingBalance
  );

  const availableLimit =
    card.availableLimit !== undefined && card.availableLimit !== null
      ? toNumber(card.availableLimit)
      : Math.max(0, creditLimit - outstandingAmount);

  return {
    ...card,
    id: getId(card),
    cardName: card.cardName || card.name || "Credit Card",
    bankName: card.bankName || card.issuer || "Bank",
    creditLimit,
    outstandingAmount,
    availableLimit: Math.max(0, availableLimit),
    currency: card.currency || "INR",
    status: card.status || "Active",
  };
};

const quickActions = [
  {
    title: "Add Bank Account",
    description: "Add savings, salary or cash accounts.",
    href: "/banking/accounts/add",
    icon: Plus,
    color: "blue",
  },
  {
    title: "Money Transfers",
    description: "Manage transfers between your accounts.",
    href: "/money-transfers",
    icon: ArrowLeftRight,
    color: "violet",
  },
  {
    title: "Bank Transactions",
    description: "Review deposits and withdrawals.",
    href: "/bank-transactions",
    icon: ReceiptText,
    color: "emerald",
  },
  {
    title: "Bank Statements",
    description: "Import and review bank statements.",
    href: "/bank-statements",
    icon: FileSpreadsheet,
    color: "amber",
  },
  {
    title: "Reconciliation",
    description: "Compare statement and app transactions.",
    href: "/reconciliation",
    icon: ClipboardCheck,
    color: "cyan",
  },
  {
    title: "Credit Cards",
    description: "Track credit limits and outstanding dues.",
    href: "/credit-cards",
    icon: CreditCard,
    color: "rose",
  },
];

export default function BankingDashboard() {
  const {
    accounts = [],
    loading: accountsLoading,
    error: accountsError,
    fetchAccounts,
    clearError: clearAccountError,
  } = useBankAccount({ autoFetch: true });

  const {
    creditCards = [],
    loading: cardsLoading,
    error: cardsError,
    fetchCreditCards,
    clearError: clearCardError,
  } = useCreditCard({ autoFetch: true });

  const normalizedAccounts = useMemo(
    () => accounts.map(normalizeAccount),
    [accounts]
  );

  const normalizedCards = useMemo(
    () => creditCards.map(normalizeCard),
    [creditCards]
  );

  const activeAccounts = useMemo(
    () => normalizedAccounts.filter(isActive),
    [normalizedAccounts]
  );

  const activeCards = useMemo(
    () => normalizedCards.filter(isActive),
    [normalizedCards]
  );

  // INR accounts are totalled separately to avoid mixing currencies.
  const inrAccounts = useMemo(
    () =>
      activeAccounts.filter(
        (account) => account.currency.toUpperCase() === "INR"
      ),
    [activeAccounts]
  );

  const inrCards = useMemo(
    () =>
      activeCards.filter(
        (card) => card.currency.toUpperCase() === "INR"
      ),
    [activeCards]
  );

  const inrBalance = useMemo(
    () =>
      inrAccounts.reduce(
        (total, account) => total + account.currentBalance,
        0
      ),
    [inrAccounts]
  );

  const totalCreditLimit = useMemo(
    () =>
      inrCards.reduce(
        (total, card) => total + card.creditLimit,
        0
      ),
    [inrCards]
  );

  const totalOutstanding = useMemo(
    () =>
      inrCards.reduce(
        (total, card) => total + card.outstandingAmount,
        0
      ),
    [inrCards]
  );

  const availableCredit = useMemo(
    () =>
      inrCards.reduce(
        (total, card) => total + card.availableLimit,
        0
      ),
    [inrCards]
  );

  const utilization =
    totalCreditLimit > 0
      ? Math.min(
          100,
          Math.max(0, (totalOutstanding / totalCreditLimit) * 100)
        )
      : 0;

  const stats = [
    {
      label: "Total INR Account Balance",
      value: formatMoney(inrBalance),
      detail: `${inrAccounts.length} active INR account(s)`,
      icon: Wallet,
      color: "blue",
    },
    {
      label: "Active Bank Accounts",
      value: String(activeAccounts.length),
      detail: `${normalizedAccounts.length} total account(s)`,
      icon: Building2,
      color: "violet",
    },
    {
      label: "Credit Card Outstanding",
      value: formatMoney(totalOutstanding),
      detail: `${inrCards.length} active INR card(s)`,
      icon: CreditCard,
      color: "rose",
    },
    {
      label: "Available Credit",
      value: formatMoney(availableCredit),
      detail: `Limit: ${formatMoney(totalCreditLimit)}`,
      icon: TrendingUp,
      color: "emerald",
    },
  ];

  const handleRefresh = async () => {
    clearAccountError?.();
    clearCardError?.();

    await Promise.allSettled([
      fetchAccounts?.(),
      fetchCreditCards?.(),
    ]);
  };

  const initialLoading =
    (accountsLoading && normalizedAccounts.length === 0) ||
    (cardsLoading && normalizedCards.length === 0);

  const hasError = Boolean(accountsError || cardsError);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-7">

        {/* Header */}
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-violet-600">
              Finora / Banking
            </p>

            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Banking Dashboard
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Manage accounts, balances, transfers and credit cards.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={accountsLoading || cardsLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                size={16}
                className={
                  accountsLoading || cardsLoading ? "animate-spin" : ""
                }
              />
              Refresh
            </button>

            <Link
              to="/banking/accounts/add"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
            >
              <Plus size={18} />
              Add Bank Account
            </Link>
          </div>
        </header>

        {/* API errors */}
        {hasError && (
          <section className="rounded-xl border border-rose-200 bg-rose-50 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <AlertCircle
                  size={19}
                  className="mt-0.5 shrink-0 text-rose-600"
                />
                <div>
                  <p className="text-sm font-semibold text-rose-800">
                    Some banking information could not be loaded.
                  </p>
                  <p className="mt-1 text-sm text-rose-700">
                    {[accountsError, cardsError].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRefresh}
                className="shrink-0 text-sm font-semibold text-rose-700 underline"
              >
                Retry
              </button>
            </div>
          </section>
        )}

        {initialLoading ? (
          <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-violet-600" />
            <p className="mt-4 text-sm font-medium text-slate-500">
              Loading your banking overview...
            </p>
          </div>
        ) : (
          <>
            {/* Hero */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
              <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                <div className="max-w-xl">
                  <div className="inline-flex items-center gap-2 rounded-full bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700">
                    <Landmark size={14} />
                    Your banking overview
                  </div>

                  <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                    Keep your money organized.
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    Review your saved accounts, track credit usage and manage
                    your banking records from one place.
                  </p>

                  <Link
                    to="/bank-accounts"
                    className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-violet-600 transition hover:text-violet-700"
                  >
                    View all accounts
                    <ArrowUpRight size={16} />
                  </Link>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:min-w-60">
                  <p className="text-sm font-medium text-slate-500">
                    Combined INR balance
                  </p>

                  <p className="mt-2 break-words text-2xl font-bold text-slate-900">
                    {formatMoney(inrBalance)}
                  </p>

                  <p className="mt-2 text-xs text-slate-500">
                    Across {inrAccounts.length} active INR account(s)
                  </p>
                </div>
              </div>
            </section>

            {/* Summary cards */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => (
                <SummaryCard key={stat.label} stat={stat} />
              ))}
            </section>

            {/* Accounts and credit utilization */}
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Your Bank Accounts
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Accounts connected to your Finora records.
                    </p>
                  </div>

                  <Link
                    to="/bank-accounts"
                    className="text-sm font-semibold text-violet-600 hover:text-violet-700"
                  >
                    View all →
                  </Link>
                </div>

                {accountsLoading && normalizedAccounts.length > 0 && (
                  <p className="mt-3 text-xs text-slate-400">
                    Updating account information...
                  </p>
                )}

                {activeAccounts.length === 0 ? (
                  <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-5 py-10 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                      <Building2 size={26} />
                    </div>

                    <h3 className="mt-3 font-semibold text-slate-800">
                      No active bank accounts
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      Add an account to start tracking its balance.
                    </p>

                    <Link
                      to="/banking/accounts/add"
                      className="mt-4 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700"
                    >
                      <Plus size={16} />
                      Add Your First Account
                    </Link>
                  </div>
                ) : (
                  <div className="mt-5 space-y-3">
                    {activeAccounts.slice(0, 5).map((account, index) => {
                      const accountContent = (
                        <>
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 font-bold text-violet-700">
                              {account.bankName.charAt(0).toUpperCase()}
                            </div>

                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-900">
                                {account.accountName}
                              </p>

                              <p className="mt-1 truncate text-xs text-slate-500">
                                {account.bankName} · {account.accountType}
                                {account.accountNumber
                                  ? ` · •••• ${String(account.accountNumber).slice(-4)}`
                                  : ""}
                              </p>
                            </div>
                          </div>

                          <div className="sm:text-right">
                            <p className="break-words font-bold text-slate-900">
                              {formatMoney(
                                account.currentBalance,
                                account.currency
                              )}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              {account.currency}
                            </p>
                          </div>
                        </>
                      );

                      return account.id ? (
                        <Link
                          key={account.id}
                          to={`/bank-accounts/${encodeURIComponent(account.id)}`}
                          className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 p-4 transition hover:border-violet-200 hover:bg-violet-50/40 sm:flex-row sm:items-center"
                        >
                          {accountContent}
                        </Link>
                      ) : (
                        <div
                          key={`account-${index}`}
                          className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 p-4 sm:flex-row sm:items-center"
                        >
                          {accountContent}
                        </div>
                      );
                    })}

                    {activeAccounts.length > 5 && (
                      <Link
                        to="/bank-accounts"
                        className="block rounded-xl border border-dashed border-slate-200 px-4 py-3 text-center text-sm font-semibold text-violet-600 hover:bg-violet-50"
                      >
                        View {activeAccounts.length - 5} more accounts →
                      </Link>
                    )}
                  </div>
                )}
              </div>

              {/* Credit utilization */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Credit Utilization
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Active INR credit cards
                    </p>
                  </div>

                  <div className="rounded-xl bg-violet-50 p-2.5 text-violet-600">
                    <CreditCard size={21} />
                  </div>
                </div>

                <div className="mt-7">
                  <div className="flex items-end justify-between gap-3">
                    <span className="text-sm text-slate-500">
                      Used credit
                    </span>

                    <span className="text-2xl font-bold text-slate-900">
                      {utilization.toFixed(1)}%
                    </span>
                  </div>

                  <div
                    className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100"
                    role="progressbar"
                    aria-label="Credit utilization"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(utilization)}
                  >
                    <div
                      className={`h-full rounded-full transition-all ${
                        utilization >= 80
                          ? "bg-rose-500"
                          : utilization >= 30
                            ? "bg-amber-500"
                            : "bg-violet-600"
                      }`}
                      style={{ width: `${utilization}%` }}
                    />
                  </div>

                  <p className="mt-3 text-xs leading-5 text-slate-500">
                    {totalCreditLimit <= 0
                      ? "Add an active INR credit card to see utilization."
                      : utilization >= 80
                        ? "A large portion of your credit limit is in use."
                        : utilization >= 30
                          ? "Keep monitoring your outstanding credit balance."
                          : "Your current credit utilization is relatively low."}
                  </p>

                  <div className="mt-6 space-y-4 border-t border-slate-100 pt-5">
                    <MoneyRow
                      label="Outstanding"
                      value={formatMoney(totalOutstanding)}
                      valueClass="text-rose-600"
                    />

                    <MoneyRow
                      label="Available credit"
                      value={formatMoney(availableCredit)}
                      valueClass="text-emerald-700"
                    />

                    <MoneyRow
                      label="Total credit limit"
                      value={formatMoney(totalCreditLimit)}
                    />
                  </div>
                </div>

                <Link
                  to="/credit-cards"
                  className="mt-6 block rounded-xl border border-slate-200 px-4 py-3 text-center text-sm font-semibold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
                >
                  Manage Credit Cards →
                </Link>
              </div>
            </section>

            {/* Quick actions */}
            <section>
              <div className="mb-4">
                <h2 className="text-lg font-bold text-slate-900">
                  Quick Actions
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Open a banking feature.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {quickActions.map((action) => (
                  <QuickActionCard
                    key={action.title}
                    action={action}
                  />
                ))}
              </div>
            </section>

            {/* Security notice */}
            <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
              <ShieldCheck
                size={18}
                className="mt-0.5 shrink-0 text-emerald-600"
              />

              <p className="text-xs leading-5 text-slate-500">
                Banking information is displayed from your Finora records.
                Account balances and credit limits are not independently
                verified against live bank systems.
              </p>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

function SummaryCard({ stat }) {
  const colors = {
    blue: "bg-blue-50 text-blue-700",
    violet: "bg-violet-50 text-violet-700",
    rose: "bg-rose-50 text-rose-700",
    emerald: "bg-emerald-50 text-emerald-700",
  };

  const Icon = stat.icon;

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-violet-200">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium leading-5 text-slate-500">
          {stat.label}
        </p>

        <div className={`rounded-xl p-2.5 ${colors[stat.color]}`}>
          <Icon size={20} />
        </div>
      </div>

      <p className="mt-4 break-words text-2xl font-bold text-slate-900">
        {stat.value}
      </p>

      <p className="mt-2 text-xs text-slate-500">
        {stat.detail}
      </p>
    </article>
  );
}

function MoneyRow({ label, value, valueClass = "text-slate-900" }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className={`break-words text-right font-semibold ${valueClass}`}>
        {value}
      </span>
    </div>
  );
}

function QuickActionCard({ action }) {
  const Icon = action.icon;

  const colors = {
    blue: "bg-blue-50 text-blue-700 group-hover:bg-blue-700",
    violet: "bg-violet-50 text-violet-700 group-hover:bg-violet-700",
    emerald: "bg-emerald-50 text-emerald-700 group-hover:bg-emerald-700",
    amber: "bg-amber-50 text-amber-700 group-hover:bg-amber-600",
    cyan: "bg-cyan-50 text-cyan-700 group-hover:bg-cyan-700",
    rose: "bg-rose-50 text-rose-700 group-hover:bg-rose-700",
  };

  return (
    <Link
      to={action.href}
      className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-violet-200"
    >
      <div className="flex items-start gap-4">
        <span
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition group-hover:text-white ${colors[action.color]}`}
        >
          <Icon size={22} />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold text-slate-900">
              {action.title}
            </h3>

            <ArrowUpRight
              size={16}
              className="shrink-0 text-slate-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-violet-600"
            />
          </div>

          <p className="mt-1 text-sm leading-5 text-slate-500">
            {action.description}
          </p>
        </div>
      </div>
    </Link>
  );
}
