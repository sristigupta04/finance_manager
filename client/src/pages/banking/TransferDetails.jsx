
import { useEffect, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
  Hash,
  Wallet,
  XCircle,
  Building2,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import useTransfer from "../../hooks/useTransfer";
import useBankAccount from "../../hooks/useBankAccount";

const getId = (item) => {
  const value = item?._id ?? item?.id;
  return value == null ? "" : String(value);
};

const formatCurrency = (amount, currency = "INR") => {
  const numericAmount = Number(amount);

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(Number.isFinite(numericAmount) ? numericAmount : 0);
  } catch {
    return `${currency} ${Number.isFinite(numericAmount) ? numericAmount.toLocaleString("en-IN") : "0"}`;
  }
};

function formatDate(value) {
  if (!value) return "Not provided";

  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})(?:T00:00:00(?:\.000)?Z?)?$/);
  const date = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(value);

  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatDateTime(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function normalizeStatus(value) {
  return String(value || "Pending").trim().toLowerCase();
}

const statusConfig = {
  completed: {
    icon: CheckCircle2,
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
    description: "This transfer is marked as completed in your tracker.",
  },
  pending: {
    icon: Clock,
    className: "border-amber-200 bg-amber-50 text-amber-700",
    description: "This transfer is awaiting completion.",
  },
  failed: {
    icon: XCircle,
    className: "border-rose-200 bg-rose-50 text-rose-700",
    description: "This transfer is marked as failed.",
  },
  cancelled: {
    icon: XCircle,
    className: "border-slate-200 bg-slate-100 text-slate-600",
    description: "This transfer has been cancelled.",
  },
};

export default function TransferDetails() {
  const { transferId: routeTransferId, id: legacyId } = useParams();
  const id = routeTransferId || legacyId;

  const {
    transfers,
    fetchTransfers,
    loading: transferLoading,
    error: transferError,
    clearError: clearTransferError,
  } = useTransfer({ autoFetch: false });

  const {
    accounts,
    fetchAccounts,
    loading: accountLoading,
    error: accountError,
    clearError: clearAccountError,
  } = useBankAccount({ autoFetch: false });

  useEffect(() => {
    fetchTransfers();
    fetchAccounts();
  }, [fetchTransfers, fetchAccounts]);

  const transfer = useMemo(
    () => transfers.find((item) => getId(item) === String(id)),
    [transfers, id]
  );

  const fromAccount = useMemo(() => {
    if (!transfer) return null;

    const fromId = transfer.fromAccountId?._id
      ?? transfer.fromAccountId?.id
      ?? transfer.fromAccountId;

    return accounts.find(
      (account) => getId(account) === String(fromId ?? "")
    ) || null;
  }, [accounts, transfer]);

  const toAccount = useMemo(() => {
    if (!transfer) return null;

    const toId = transfer.toAccountId?._id
      ?? transfer.toAccountId?.id
      ?? transfer.toAccountId;

    return accounts.find(
      (account) => getId(account) === String(toId ?? "")
    ) || null;
  }, [accounts, transfer]);

  const loading = transferLoading || accountLoading;
  const error = transferError || accountError;

  const currency =
    transfer?.currency ||
    fromAccount?.currency ||
    toAccount?.currency ||
    "INR";

  const status = transfer?.status || "Pending";
  const normalizedStatus = normalizeStatus(status);
  const statusInfo =
    statusConfig[normalizedStatus] || statusConfig.pending;

  const StatusIcon = statusInfo.icon;

  const handleRetry = () => {
    clearTransferError?.();
    clearAccountError?.();
    fetchTransfers();
    fetchAccounts();
  };

  if (loading && !transfer) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-4">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border-4 border-slate-200 border-t-violet-600">
            <span className="sr-only">Loading</span>
          </div>
          <p className="mt-4 text-sm font-semibold text-slate-700">
            Loading transfer details...
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Fetching your transfer and account information.
          </p>
        </div>
      </main>
    );
  }

  if (error && !transfer) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-4 py-8">
        <section className="w-full max-w-lg rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <AlertCircle size={27} />
          </div>

          <h1 className="mt-5 text-xl font-bold text-slate-900">
            Unable to Load Transfer
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            {error}
          </p>

          <button
            type="button"
            onClick={handleRetry}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
          >
            <RefreshCw size={16} />
            Try Again
          </button>

          <div>
            <Link
              to="/money-transfers"
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-violet-700"
            >
              <ArrowLeft size={16} />
              Back to Transfers
            </Link>
          </div>
        </section>
      </main>
    );
  }

  if (!transfer) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-4 py-8">
        <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
            <ArrowLeftRight size={30} />
          </div>

          <h1 className="mt-5 text-xl font-bold text-slate-900">
            Transfer Not Found
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            This transfer could not be found in your account records.
            It may have been removed or the link may be incorrect.
          </p>

          <Link
            to="/money-transfers"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
          >
            <ArrowLeft size={17} />
            Back to Transfers
          </Link>
        </section>
      </main>
    );
  }

  const transferId = getId(transfer);
  const reference = transfer.reference || transfer.referenceNumber || "Not provided";

  return (
    <main className="min-h-screen space-y-6 bg-slate-50 p-4 text-slate-900 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-6xl space-y-6">

        <header>
          <Link
            to="/money-transfers"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-violet-700"
          >
            <ArrowLeft size={17} />
            Back to Money Transfers
          </Link>

          <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-violet-700">
                Banking / Transfers / Details
              </p>

              <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Transfer Details
              </h1>

              <p className="mt-2 text-sm text-slate-500">
                Complete information for this transfer record.
              </p>
            </div>

            <span
              className={`inline-flex w-fit items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold ${statusInfo.className}`}
            >
              <StatusIcon size={18} />
              {status}
            </span>
          </div>
        </header>

        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-amber-700" />
            <p className="text-sm text-amber-800">
              Some account information could not be refreshed: {error}
            </p>
          </div>
        )}

        {/* Transfer Amount */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                <ArrowLeftRight size={23} />
              </div>

              <div>
                <p className="text-sm font-medium text-slate-500">
                  Transfer Amount
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Reference: {reference}
                </p>
              </div>
            </div>

            <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${statusInfo.className}`}>
              <StatusIcon size={15} />
              {status}
            </span>
          </div>

          <h2 className="mt-7 break-words text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            {formatCurrency(transfer.amount, currency)}
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            {statusInfo.description}
          </p>

          <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 pt-5">
            <InfoPill icon={<CalendarDays size={16} />}>
              {formatDate(transfer.date || transfer.transferDate)}
            </InfoPill>

            <InfoPill icon={<Hash size={16} />}>
              ID: {transferId.slice(0, 12) || "Unavailable"}
            </InfoPill>
          </div>
        </section>

        {/* Transfer Route */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <SectionHeading
            icon={<ArrowLeftRight size={20} />}
            title="Transfer Route"
            subtitle="Source and destination accounts"
          />

          <div className="mt-5 grid items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
            <AccountPanel
              label="From Account"
              account={fromAccount}
              fallbackName={transfer.fromAccountName}
              fallbackId={transfer.fromAccountId}
              type="from"
            />

            <div className="flex justify-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-full border border-violet-100 bg-violet-50 text-violet-700">
                <ArrowRight size={21} />
              </div>
            </div>

            <AccountPanel
              label="To Account"
              account={toAccount}
              fallbackName={transfer.toAccountName}
              fallbackId={transfer.toAccountId}
              type="to"
            />
          </div>
        </section>

        {/* Transfer Information */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <SectionHeading
            icon={<FileText size={20} />}
            title="Transfer Information"
            subtitle="Complete record information"
          />

          <div className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2">
            <DetailItem
              icon={<CalendarDays size={18} />}
              label="Transfer Date"
              value={formatDate(transfer.date || transfer.transferDate)}
            />

            <DetailItem
              icon={<Hash size={18} />}
              label="Reference Number"
              value={reference}
            />

            <DetailItem
              icon={<CheckCircle2 size={18} />}
              label="Status"
              value={status}
            />

            <DetailItem
              icon={<Wallet size={18} />}
              label="Currency"
              value={currency}
            />

            <DetailItem
              icon={<Clock size={18} />}
              label="Created At"
              value={formatDateTime(transfer.createdAt)}
            />

            <DetailItem
              icon={<FileText size={18} />}
              label="Notes"
              value={transfer.notes || "No notes added"}
            />

            <DetailItem
              icon={<ArrowLeftRight size={18} />}
              label="Transfer Method"
              value={transfer.method || transfer.transferMethod || "Not provided"}
            />
          </div>
        </section>

        {/* Actions */}
        <div className="flex flex-wrap gap-3">
          <Link
            to="/money-transfers"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50"
          >
            <ArrowLeft size={17} />
            All Transfers
          </Link>

          <Link
            to="/bank-transactions"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
          >
            <Wallet size={17} />
            View Bank Transactions
            <ArrowRight size={16} />
          </Link>
        </div>

        {/* Disclaimer */}
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <ShieldCheck size={19} className="mt-0.5 shrink-0 text-slate-500" />
          <p className="text-xs leading-5 text-slate-500">
            This page displays the transfer record stored in Finora.
            A completed status in the application does not independently
            verify settlement through a real bank or payment network.
          </p>
        </div>
      </div>
    </main>
  );
}

function SectionHeading({ icon, title, subtitle }) {
  return (
    <div className="flex items-center gap-3">
      <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
        {icon}
      </div>
      <div>
        <h2 className="font-bold text-slate-900">{title}</h2>
        <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
      </div>
    </div>
  );
}

function InfoPill({ icon, children }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600">
      {icon}
      {children}
    </span>
  );
}

function AccountPanel({ label, account, fallbackName, fallbackId, type }) {
  const isSource = type === "from";

  const accountId = getId(account) || String(
    fallbackId?._id ?? fallbackId?.id ?? fallbackId ?? ""
  );

  const accountNumber = account?.accountNumber
    ? `•••• ${String(account.accountNumber).slice(-4)}`
    : null;

  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
      <div className="flex items-center gap-3">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
            isSource
              ? "bg-rose-50 text-rose-600"
              : "bg-emerald-50 text-emerald-700"
          }`}
        >
          {account?.bankName ? <Building2 size={22} /> : <Wallet size={22} />}
        </div>

        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <h3 className="mt-1 break-words font-bold text-slate-900">
            {account?.accountName ||
              fallbackName ||
              "Account unavailable"}
          </h3>
        </div>
      </div>

      <div className="mt-5 space-y-3 border-t border-slate-200 pt-4 text-sm">
        <AccountDetail
          label="Bank"
          value={account?.bankName || "Not available"}
        />
        <AccountDetail
          label="Account type"
          value={account?.accountType || "Not available"}
        />
        <AccountDetail
          label="Account number"
          value={accountNumber || "Not available"}
        />
        <AccountDetail
          label="Account ID"
          value={accountId || "Not available"}
        />
      </div>
    </div>
  );
}

function AccountDetail({ label, value }) {
  return (
    <div className="flex min-w-0 items-start justify-between gap-3">
      <span className="shrink-0 text-slate-500">{label}</span>
      <span className="break-all text-right font-semibold text-slate-800">
        {value}
      </span>
    </div>
  );
}

function DetailItem({ icon, label, value }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="mt-1 break-words text-sm font-semibold text-slate-800">
          {value}
        </p>
      </div>
    </div>
  );
}
