import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  XCircle,
  FileSearch,
  CalendarDays,
  ShieldCheck,
  Landmark,
} from "lucide-react";

import reconciliationService from "../../services/reconciliationService";

const RECONCILIATION_KEY = "expenseTrackerReconciliations";

function readRecord(id) {
  try {
    const list = JSON.parse(localStorage.getItem(RECONCILIATION_KEY) || "[]");
    if (!Array.isArray(list)) return null;
    return list.find((item) => String(item.id) === String(id)) || null;
  } catch {
    return null;
  }
}

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const formatCurrency = (amount, currency = "INR") => {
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
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getAmount = (transaction) => {
  if (!transaction) return 0;
  const amount = Math.abs(toNumber(transaction.amount));
  const type = String(transaction.type || "").toLowerCase();
  if (["debit", "expense", "withdrawal"].includes(type)) return -amount;
  return amount;
};

const getDescription = (transaction) =>
  transaction?.description ||
  transaction?.narration ||
  transaction?.title ||
  transaction?.merchant ||
  "Transaction";

const statusStyles = {
  Matched: {
    icon: CheckCircle2,
    className: "bg-emerald-50 text-emerald-700",
  },
  Unmatched: {
    icon: AlertCircle,
    className: "bg-amber-50 text-amber-700",
  },
  "Missing in Bank Statement": {
    icon: XCircle,
    className: "bg-rose-50 text-rose-700",
  },
  "Missing in App": {
    icon: FileSearch,
    className: "bg-blue-50 text-blue-700",
  },
};

function StatusBadge({ status }) {
  const config = statusStyles[status] || {
    icon: AlertCircle,
    className: "bg-slate-100 text-slate-600",
  };
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${config.className}`}
    >
      <Icon size={13} />
      {status}
    </span>
  );
}

export default function ReconciliationDetails() {
  const { reconciliationId } = useParams();
  const navigate = useNavigate();

  const [record, setRecord] = useState(() => readRecord(reconciliationId));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);

    const isValidId = /^[a-f\d]{24}$/i.test(String(reconciliationId || ""));

    if (!isValidId) {
      setRecord(readRecord(reconciliationId));
      setLoading(false);
      return () => {
        active = false;
      };
    }

    reconciliationService
      .getById(reconciliationId)
      .then((response) => {
        if (!active) return;

        const item = response?.reconciliation;

        if (!item) {
          setRecord(readRecord(reconciliationId));
          return;
        }

        const normalized = {
          ...item,
          id: String(item._id ?? item.id ?? reconciliationId),
          savedAt: item.savedAt || item.createdAt,
        };

        setRecord(normalized);

        // Keep a local copy as an offline fallback.
        try {
          const list = JSON.parse(
            localStorage.getItem(RECONCILIATION_KEY) || "[]"
          );
          const kept = Array.isArray(list)
            ? list.filter((entry) => String(entry.id) !== String(normalized.id))
            : [];
          localStorage.setItem(
            RECONCILIATION_KEY,
            JSON.stringify([normalized, ...kept])
          );
        } catch {
          // Local cache is optional.
        }
      })
      .catch(() => {
        if (!active) return;
        setRecord(readRecord(reconciliationId));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reconciliationId]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
        <p className="text-sm font-medium text-slate-500">
          Loading reconciliation report...
        </p>
      </main>
    );
  }

  if (!record) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
            <ShieldCheck size={26} />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            Reconciliation report not found
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            This report does not exist in your account. It may have been
            deleted.
          </p>
          <button
            type="button"
            onClick={() => navigate("/reconciliation")}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-800"
          >
            <ArrowLeft size={16} />
            Back to Reconciliation
          </button>
        </div>
      </main>
    );
  }

  const rows = Array.isArray(record.rows) ? record.rows : [];
  const currency = record.currency || "INR";

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              to="/reconciliation"
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-violet-700"
            >
              <ArrowLeft size={16} />
              Reconciliation
            </Link>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Reconciliation Report
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {record.accountName || "Bank account"} · Saved{" "}
              {formatDate(record.savedAt || record.createdAt)}
            </p>
          </div>

          <StatusBadge status={record.status || "Needs Review"} />
        </header>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <SummaryCard
            label="Matched"
            value={record.matchedCount || 0}
            tone="emerald"
            icon={<CheckCircle2 size={19} />}
          />
          <SummaryCard
            label="Unmatched"
            value={record.unmatchedCount || 0}
            tone="amber"
            icon={<AlertCircle size={19} />}
          />
          <SummaryCard
            label="Missing in bank"
            value={record.missingCount || 0}
            tone="rose"
            icon={<XCircle size={19} />}
          />
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center gap-3 border-b border-slate-100 p-5">
            <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
              <CalendarDays size={20} />
            </div>
            <div>
              <h2 className="font-bold text-slate-900">Matched Rows</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {rows.length} total entries in this report
              </p>
            </div>
          </div>

          {rows.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              This report has no rows.
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[820px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 font-semibold">Bank Transaction</th>
                      <th className="px-5 py-3 font-semibold">Bank Amount</th>
                      <th className="px-5 py-3 font-semibold">App Transaction</th>
                      <th className="px-5 py-3 font-semibold">App Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((row, index) => (
                      <tr key={row.id || index} className="hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <StatusBadge status={row.status} />
                        </td>
                        <td className="px-5 py-4">
                          {row.bankTransaction ? (
                            <>
                              <p className="font-medium text-slate-800">
                                {getDescription(row.bankTransaction)}
                              </p>
                              <p className="mt-0.5 text-xs text-slate-400">
                                {formatDate(
                                  row.bankTransaction.date ||
                                    row.bankTransaction.transactionDate
                                )}
                              </p>
                            </>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 font-semibold tabular-nums text-slate-700">
                          {row.bankTransaction
                            ? formatCurrency(getAmount(row.bankTransaction), currency)
                            : "—"}
                        </td>
                        <td className="px-5 py-4">
                          {row.appTransaction ? (
                            <>
                              <p className="font-medium text-slate-800">
                                {getDescription(row.appTransaction)}
                              </p>
                              <p className="mt-0.5 text-xs text-slate-400">
                                {formatDate(
                                  row.appTransaction.date ||
                                    row.appTransaction.transactionDate
                                )}
                              </p>
                            </>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 font-semibold tabular-nums text-slate-700">
                          {row.appTransaction
                            ? formatCurrency(getAmount(row.appTransaction), currency)
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-slate-100 md:hidden">
                {rows.map((row, index) => (
                  <article key={row.id || index} className="space-y-3 p-4">
                    <StatusBadge status={row.status} />
                    <div className="rounded-xl bg-slate-50 p-3 text-sm">
                      <div className="flex items-start gap-2">
                        <Landmark size={15} className="mt-0.5 shrink-0 text-slate-400" />
                        <div className="min-w-0 flex-1">
                          <p className="break-words font-medium text-slate-800">
                            {row.bankTransaction
                              ? getDescription(row.bankTransaction)
                              : "No bank transaction"}
                          </p>
                          {row.bankTransaction && (
                            <p className="mt-1 text-xs text-slate-500">
                              {formatDate(
                                row.bankTransaction.date ||
                                  row.bankTransaction.transactionDate
                              )}{" "}
                              ·{" "}
                              {formatCurrency(getAmount(row.bankTransaction), currency)}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3 text-sm">
                      <div className="flex items-start gap-2">
                        <FileSearch size={15} className="mt-0.5 shrink-0 text-slate-400" />
                        <div className="min-w-0 flex-1">
                          <p className="break-words font-medium text-slate-800">
                            {row.appTransaction
                              ? getDescription(row.appTransaction)
                              : "No app transaction"}
                          </p>
                          {row.appTransaction && (
                            <p className="mt-1 text-xs text-slate-500">
                              {formatDate(
                                row.appTransaction.date ||
                                  row.appTransaction.transactionDate
                              )}{" "}
                              ·{" "}
                              {formatCurrency(getAmount(row.appTransaction), currency)}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>

        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <ShieldCheck size={18} className="mt-0.5 shrink-0 text-violet-700" />
          <p className="text-xs leading-5 text-slate-500">
            A matched result is an automated comparison between Finora records and
            imported bank rows. It is not confirmation from your bank.
          </p>
        </div>
      </div>
    </main>
  );
}

function SummaryCard({ label, value, tone, icon }) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    rose: "bg-rose-50 text-rose-700",
  };

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <div className={`rounded-xl p-2.5 ${tones[tone]}`}>{icon}</div>
      </div>
      <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
    </article>
  );
}
