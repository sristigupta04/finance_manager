
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeftRight,
  CheckCircle2,
  AlertCircle,
  Search,
  RefreshCw,
  FileCheck2,
  Wallet,
  XCircle,
  Download,
  Save,
  CalendarDays,
  ShieldCheck,
  RotateCcw,
} from "lucide-react";

import useBankAccount from "../../hooks/useBankAccount";
import useBankTransaction from "../../hooks/useBankTransaction";
import useExpense from "../../hooks/useExpense";
import bankStatementService from "../../services/bankStatementService";
import reconciliationService from "../../services/reconciliationService";

const STATEMENTS_KEY = "expenseTrackerBankStatements";
const RECONCILIATION_KEY = "expenseTrackerReconciliations";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100 disabled:cursor-not-allowed disabled:bg-slate-50";

const readStorage = (key) => {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const getId = (item) => {
  const id = item?._id ?? item?.id;
  return id == null ? "" : String(id);
};

const mapServerStatement = (item) => ({
  ...item,
  id: getId(item),
  accountId: String(item?.accountId ?? ""),
  fileName: item?.fileName || "statement.csv",
  transactions: (item?.transactions || []).map((transaction, index) => ({
    ...transaction,
    id: transaction?._id || `${item?._id}-${index}`,
  })),
});

const mapServerReconciliation = (item) => ({
  ...item,
  id: getId(item),
  accountId: String(item?.accountId ?? ""),
  savedAt: item?.savedAt || item?.createdAt,
});

const getAmount = (transaction) => {
  const amount = Number(transaction?.amount);

  if (!Number.isFinite(amount)) return 0;

  const type = String(
    transaction?.type || transaction?.transactionType || ""
  ).toLowerCase();

  if (["debit", "expense", "withdrawal"].includes(type)) {
    return -Math.abs(amount);
  }

  if (["credit", "income", "deposit"].includes(type)) {
    return Math.abs(amount);
  }

  return amount;
};

const getCurrency = (transaction, fallback = "INR") =>
  String(transaction?.currency || fallback || "INR").toUpperCase();

const getDate = (transaction) => {
  const value =
    transaction?.date ||
    transaction?.transactionDate ||
    transaction?.createdAt;

  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value).slice(0, 10);
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getDescription = (transaction) =>
  String(
    transaction?.description ||
      transaction?.narration ||
      transaction?.title ||
      transaction?.merchant ||
      transaction?.category ||
      ""
  )
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ");

const getTransactionKey = (transaction, index) =>
  getId(transaction) || `transaction-index-${index}`;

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

const amountsMatch = (first, second) => {
  const firstAmount = getAmount(first);
  const secondAmount = getAmount(second);

  return Math.abs(firstAmount - secondAmount) < 0.01;
};

const descriptionsMatch = (first, second) => {
  const a = getDescription(first);
  const b = getDescription(second);

  // Empty descriptions are not considered a reliable match.
  if (!a || !b) return false;

  return a === b || a.includes(b) || b.includes(a);
};

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.message ||
  fallback;

function findMatch(bankTransaction, appTransactions, usedIds, currency) {
  const bankDate = getDate(bankTransaction);
  const bankCurrency = getCurrency(bankTransaction, currency);

  if (!bankDate) return null;

  return appTransactions.find((appTransaction, index) => {
    const key = getTransactionKey(appTransaction, index);

    if (usedIds.has(key)) return false;

    const appDate = getDate(appTransaction);
    const appCurrency = getCurrency(appTransaction, currency);

    if (bankDate !== appDate) return false;
    if (bankCurrency !== appCurrency) return false;
    if (!amountsMatch(bankTransaction, appTransaction)) return false;

    return descriptionsMatch(bankTransaction, appTransaction);
  }) || null;
}

function createReconciliationRows(
  bankTransactions,
  appTransactions,
  currency
) {
  const usedIds = new Set();
  const rows = [];

  bankTransactions.forEach((bankTransaction, index) => {
    const match = findMatch(
      bankTransaction,
      appTransactions,
      usedIds,
      currency
    );

    if (match) {
      const matchIndex = appTransactions.findIndex(
        (item) => getTransactionKey(item, -1) === getTransactionKey(match, -2)
      );

      // Resolve the exact original array index for duplicate-safe matching.
      const actualIndex = appTransactions.indexOf(match);
      const matchKey = getTransactionKey(
        match,
        actualIndex >= 0 ? actualIndex : matchIndex
      );

      usedIds.add(matchKey);
    }

    rows.push({
      id: `bank-${getTransactionKey(bankTransaction, index)}-${index}`,
      bankTransaction,
      appTransaction: match,
      status: match ? "Matched" : "Unmatched",
    });
  });

  appTransactions.forEach((appTransaction, index) => {
    const key = getTransactionKey(appTransaction, index);

    if (!usedIds.has(key)) {
      rows.push({
        id: `app-${key}-${index}`,
        bankTransaction: null,
        appTransaction,
        status: "Missing in Bank Statement",
      });
    }
  });

  return rows;
}

function buildSummary(rows) {
  return {
    matchedCount: rows.filter((row) => row.status === "Matched").length,
    unmatchedCount: rows.filter((row) => row.status === "Unmatched").length,
    missingCount: rows.filter(
      (row) => row.status === "Missing in Bank Statement"
    ).length,
  };
}

function escapeCSV(value) {
  let text = String(value ?? "");

  // Prevent spreadsheet formula injection.
  if (/^[\s]*[=+\-@]/.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

function downloadCSV(filename, headers, rows) {
  const csv = [headers, ...rows]
    .map((row) => row.map(escapeCSV).join(","))
    .join("\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Reconciliation() {
  const {
    accounts,
    fetchAccounts,
    loading: accountsLoading,
    error: accountsError,
  } = useBankAccount({ autoFetch: false });

  const {
    transactions: bankTransactions,
    fetchTransactions: fetchBankTransactions,
    loading: bankLoading,
    error: bankError,
  } = useBankTransaction({ autoFetch: false });

  const {
    transactions: appTransactions,
    fetchTransactions: fetchAppTransactions,
    loading: appLoading,
    error: appError,
  } = useExpense({ autoFetch: false });

  const [statements, setStatements] = useState(() =>
    readStorage(STATEMENTS_KEY)
  );

  const [savedReconciliations, setSavedReconciliations] = useState(() =>
    readStorage(RECONCILIATION_KEY)
  );

  const [accountId, setAccountId] = useState("");
  const [statementId, setStatementId] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [results, setResults] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  const accountList = Array.isArray(accounts) ? accounts : [];
  const bankTransactionList = Array.isArray(bankTransactions)
    ? bankTransactions
    : [];
  const appTransactionList = Array.isArray(appTransactions)
    ? appTransactions
    : [];

  const selectedAccount = useMemo(
    () => accountList.find((account) => getId(account) === accountId),
    [accountList, accountId]
  );

  const availableStatements = useMemo(
    () =>
      statements.filter(
        (statement) =>
          !accountId || String(statement.accountId) === accountId
      ),
    [statements, accountId]
  );

  const visibleResults = useMemo(() => {
    if (!results) return [];

    const query = search.trim().toLowerCase();

    return results.rows.filter((row) => {
      const text = [
        getDescription(row.bankTransaction),
        getDescription(row.appTransaction),
        getDate(row.bankTransaction),
        getDate(row.appTransaction),
        row.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = !query || text.includes(query);
      const matchesFilter = filter === "All" || row.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [results, search, filter]);

  const loadInitialData = useCallback(async () => {
    setInitialLoading(true);
    setError("");

    try {
      await Promise.all([
        fetchAccounts(),
        fetchAppTransactions(),
      ]);
    } catch (requestError) {
      setError(
        getErrorMessage(requestError, "Unable to load reconciliation data.")
      );
    } finally {
      setInitialLoading(false);
    }
  }, [fetchAccounts, fetchAppTransactions]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Load statement and reconciliation history from the backend.
  // Local storage stays as a fallback when the server is unavailable.
  useEffect(() => {
    let active = true;

    setStatements(readStorage(STATEMENTS_KEY));
    setSavedReconciliations(readStorage(RECONCILIATION_KEY));

    (async () => {
      try {
        const [statementResponse, reconciliationResponse] = await Promise.all([
          bankStatementService.getAll(),
          reconciliationService.getAll(),
        ]);

        if (!active) return;

        if (Array.isArray(statementResponse?.statements)) {
          setStatements(statementResponse.statements.map(mapServerStatement));
        }

        if (Array.isArray(reconciliationResponse?.reconciliations)) {
          setSavedReconciliations(
            reconciliationResponse.reconciliations.map(mapServerReconciliation)
          );
        }
      } catch {
        // Backend unavailable: keep local history.
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const refreshBankTransactions = useCallback(async () => {
    if (!accountId) return;

    try {
      await fetchBankTransactions({ accountId });
    } catch (requestError) {
      setError(
        getErrorMessage(
          requestError,
          "Unable to load bank transactions for this account."
        )
      );
    }
  }, [accountId, fetchBankTransactions]);

  useEffect(() => {
    if (accountId) {
      refreshBankTransactions();
    }
  }, [accountId, refreshBankTransactions]);

  const resetResults = () => {
    setResults(null);
    setSearch("");
    setFilter("All");
  };

  const handleAccountChange = (value) => {
    setAccountId(value);
    setStatementId("");
    resetResults();
    setError("");
    setSuccess("");
  };

  const handleStatementChange = (value) => {
    setStatementId(value);
    resetResults();
    setError("");
    setSuccess("");
  };

  const getStatementTransactions = (statement) => {
    if (!Array.isArray(statement?.transactions)) return [];

    return statement.transactions.map((transaction) => ({
      ...transaction,
      accountId: statement.accountId,
      currency: transaction.currency || selectedAccount?.currency || "INR",
    }));
  };

  const runReconciliation = async () => {
    setError("");
    setSuccess("");
    resetResults();

    if (!accountId || !selectedAccount) {
      setError("Please select a valid bank account.");
      return;
    }

    setRunning(true);

    try {
      let statementRows = [];

      if (statementId) {
        const statement = statements.find(
          (item) => getId(item) === statementId
        );

        if (!statement) {
          throw new Error("Selected statement was not found.");
        }

        if (String(statement.accountId) !== accountId) {
          throw new Error(
            "Selected statement does not belong to this account."
          );
        }

        statementRows = getStatementTransactions(statement);
      } else {
        // Always use backend-loaded bank transactions.
        statementRows = bankTransactionList.filter(
          (transaction) =>
            String(transaction.accountId ?? transaction.bankAccountId ?? "") ===
            accountId
        );
      }

      if (statementRows.length === 0) {
        throw new Error(
          "No bank transactions found. Import a statement or select another account."
        );
      }

      const relevantAppTransactions = appTransactionList.filter(
        (transaction) => {
          const transactionAccountId =
            transaction.accountId ?? transaction.bankAccountId;

          // Preserve compatibility with older app transactions that do not
          // have an accountId, while preferring explicitly linked records.
          return (
            !transactionAccountId ||
            String(transactionAccountId) === accountId
          );
        }
      );

      if (relevantAppTransactions.length === 0) {
        throw new Error(
          "No app transactions are available to compare for this account."
        );
      }

      const currency = selectedAccount.currency || "INR";

      const rows = createReconciliationRows(
        statementRows,
        relevantAppTransactions,
        currency
      );

      const summary = buildSummary(rows);

      setResults({
        accountId,
        accountName: selectedAccount.accountName || selectedAccount.bankName,
        currency,
        statementId: statementId || null,
        rows,
        ...summary,
        createdAt: new Date().toISOString(),
      });
    } catch (requestError) {
      setError(
        getErrorMessage(requestError, "Could not run reconciliation.")
      );
    } finally {
      setRunning(false);
    }
  };

  const saveReconciliation = async () => {
    if (!results || saving) return;

    setError("");
    setSuccess("");
    setSaving(true);

    try {
      // Save on the server first. The server recomputes and stores the report.
      const response = await reconciliationService.start({
        accountId: results.accountId,
        statementId: results.statementId || undefined,
      });

      if (!response?.reconciliation) {
        throw new Error("The server did not return a saved reconciliation.");
      }

      const savedRecord = mapServerReconciliation(response.reconciliation);
      const updated = [
        savedRecord,
        ...savedReconciliations.filter((item) => item.id !== savedRecord.id),
      ];

      setSavedReconciliations(updated);
      setSuccess("Reconciliation report saved.");

      // Keep a local copy for the details page fallback.
      try {
        const local = readStorage(RECONCILIATION_KEY);
        localStorage.setItem(
          RECONCILIATION_KEY,
          JSON.stringify([savedRecord, ...local])
        );
      } catch {
        // Server copy is the source of truth.
      }
    } catch (serverError) {
      // Fallback: save in this browser when the server cannot save the report.
      const record = {
        id:
          globalThis.crypto?.randomUUID?.() ||
          `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        accountId: results.accountId,
        accountName: results.accountName,
        statementId: results.statementId,
        matchedCount: results.matchedCount,
        unmatchedCount: results.unmatchedCount,
        missingCount: results.missingCount,
        status:
          results.unmatchedCount === 0 && results.missingCount === 0
            ? "Reconciled"
            : "Needs Review",
        rows: results.rows,
        createdAt: results.createdAt,
        savedAt: new Date().toISOString(),
      };

      try {
        const existing = readStorage(RECONCILIATION_KEY);
        const updated = [record, ...existing];

        localStorage.setItem(RECONCILIATION_KEY, JSON.stringify(updated));

        setSavedReconciliations(updated);
        setError(
          `Saved in this browser only. Server save failed: ${getErrorMessage(
            serverError,
            "Unknown error"
          )}`
        );
      } catch {
        setError("Could not save the report. Browser storage may be full.");
      }
    } finally {
      setSaving(false);
    }
  };

  const exportCSV = () => {
    if (!results || results.rows.length === 0) {
      setError("There are no reconciliation results to export.");
      return;
    }

    const headers = [
      "Status",
      "Bank Date",
      "Bank Description",
      "Bank Amount",
      "Bank Currency",
      "App Date",
      "App Description",
      "App Amount",
      "App Currency",
    ];

    const rows = results.rows.map((row) => [
      row.status,
      getDate(row.bankTransaction),
      getDescription(row.bankTransaction),
      row.bankTransaction ? getAmount(row.bankTransaction) : "",
      row.bankTransaction
        ? getCurrency(row.bankTransaction, results.currency)
        : "",
      getDate(row.appTransaction),
      getDescription(row.appTransaction),
      row.appTransaction ? getAmount(row.appTransaction) : "",
      row.appTransaction
        ? getCurrency(row.appTransaction, results.currency)
        : "",
    ]);

    downloadCSV(
      `reconciliation-${results.accountId}-${Date.now()}.csv`,
      headers,
      rows
    );
  };

  const refreshAll = async () => {
    setError("");
    setSuccess("");
    resetResults();

    await loadInitialData();

    if (accountId) {
      await refreshBankTransactions();
    }

    setStatements(readStorage(STATEMENTS_KEY));
    setSavedReconciliations(readStorage(RECONCILIATION_KEY));
  };

  const isLoading =
    initialLoading || accountsLoading || appLoading || bankLoading;

  const combinedHookError =
    accountsError || bankError || appError;

  return (
    <main className="min-h-screen space-y-6 bg-slate-50 p-4 text-slate-900 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Link
              to="/banking"
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-violet-700"
            >
              <ArrowLeftRight size={16} />
              Banking Dashboard
            </Link>

            <p className="mt-4 text-sm font-semibold text-violet-700">
              Banking / Reconciliation
            </p>

            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Bank Reconciliation
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              Compare imported bank statement entries with your Finora
              transaction records and identify missing or unmatched entries.
            </p>
          </div>

          <button
            type="button"
            onClick={refreshAll}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={isLoading ? "animate-spin" : ""}
            />
            Refresh data
          </button>
        </header>

        {(error || combinedHookError) && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <span>
              {error ||
                getErrorMessage(
                  combinedHookError,
                  "Some reconciliation data could not be loaded."
                )}
            </span>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
          >
            <CheckCircle2 size={19} className="shrink-0" />
            {success}
          </div>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
              <Wallet size={21} />
            </div>

            <div>
              <h2 className="font-bold text-slate-900">
                Select Account & Statement
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Select the bank account and statement you want to reconcile.
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">
                Bank Account
              </span>

              <select
                value={accountId}
                onChange={(event) => handleAccountChange(event.target.value)}
                disabled={isLoading}
                className={inputClass}
              >
                <option value="">Choose a bank account</option>

                {accountList.map((account) => {
                  const id = getId(account);

                  return (
                    <option key={id} value={id}>
                      {account.accountName || "Bank Account"}
                      {account.bankName ? ` — ${account.bankName}` : ""}
                    </option>
                  );
                })}
              </select>
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">
                Imported Statement
              </span>

              <select
                value={statementId}
                onChange={(event) =>
                  handleStatementChange(event.target.value)
                }
                disabled={!accountId}
                className={inputClass}
              >
                <option value="">Use backend bank transactions</option>

                {availableStatements.map((statement, index) => (
                  <option
                    key={getId(statement) || index}
                    value={getId(statement)}
                  >
                    {statement.fileName ||
                      statement.accountName ||
                      "Imported statement"}
                    {" — "}
                    {statement.transactionCount ??
                      statement.transactions?.length ??
                      0}{" "}
                    transactions
                  </option>
                ))}
              </select>
            </label>
          </div>

          {selectedAccount && (
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs text-slate-600">
              <span className="font-semibold text-slate-800">
                {selectedAccount.accountName || "Bank Account"}
              </span>
              <span>Bank: {selectedAccount.bankName || "—"}</span>
              <span>Currency: {selectedAccount.currency || "INR"}</span>
              <span>
                Account: ••••{" "}
                {String(selectedAccount.accountNumber || "").slice(-4) || "—"}
              </span>
            </div>
          )}

          {accountList.length === 0 && !isLoading && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              No bank accounts found. Add an account before starting
              reconciliation.{" "}
              <Link
                to="/bank-accounts/add"
                className="font-semibold underline"
              >
                Add bank account
              </Link>
            </div>
          )}

          {accountId && availableStatements.length === 0 && (
            <p className="mt-3 text-xs text-slate-500">
              No saved statement metadata was found for this account. You can
              still reconcile backend bank transaction records.
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={runReconciliation}
              disabled={!accountId || isLoading || running}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={running ? "animate-spin" : ""}
              />
              {running ? "Comparing transactions..." : "Run Reconciliation"}
            </button>

            <Link
              to="/bank-statements/import"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Download size={16} />
              Import Statement
            </Link>
          </div>
        </section>

        {results && (
          <>
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <SummaryCard
                title="Matched"
                value={results.matchedCount}
                icon={<CheckCircle2 size={20} />}
                color="emerald"
              />
              <SummaryCard
                title="Unmatched Bank Entries"
                value={results.unmatchedCount}
                icon={<AlertCircle size={20} />}
                color="amber"
              />
              <SummaryCard
                title="Missing in Bank Statement"
                value={results.missingCount}
                icon={<XCircle size={20} />}
                color="rose"
              />
              <SummaryCard
                title="Total Compared"
                value={results.rows.length}
                icon={<FileCheck2 size={20} />}
                color="violet"
              />
            </section>

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:p-6">
                <div>
                  <h2 className="font-bold text-slate-900">
                    Reconciliation Results
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    A match requires the same date, signed amount, currency
                    and compatible description.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={exportCSV}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <Download size={16} />
                    Export CSV
                  </button>

                  <button
                    type="button"
                    onClick={saveReconciliation}
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50"
                  >
                    {saving ? (
                      <RefreshCw size={16} className="animate-spin" />
                    ) : (
                      <Save size={16} />
                    )}
                    {saving ? "Saving..." : "Save Report"}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row">
                <div className="relative min-w-0 flex-1">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search descriptions or dates..."
                    className={`${inputClass} pl-10`}
                  />
                </div>

                <select
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                  className={`${inputClass} sm:max-w-[250px]`}
                >
                  <option value="All">All results</option>
                  <option value="Matched">Matched</option>
                  <option value="Unmatched">Unmatched bank entries</option>
                  <option value="Missing in Bank Statement">
                    Missing in bank statement
                  </option>
                </select>
              </div>

              {visibleResults.length === 0 ? (
                <div className="p-10 text-center">
                  <Search size={30} className="mx-auto text-slate-300" />
                  <p className="mt-3 text-sm font-medium text-slate-600">
                    No results match these filters.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setFilter("All");
                    }}
                    className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-violet-700 hover:underline"
                  >
                    <RotateCcw size={14} />
                    Reset filters
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1000px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-4 py-4 font-semibold">Status</th>
                        <th className="px-4 py-4 font-semibold">
                          Bank Transaction
                        </th>
                        <th className="px-4 py-4 text-right font-semibold">
                          Bank Amount
                        </th>
                        <th className="px-4 py-4 font-semibold">
                          Finora Transaction
                        </th>
                        <th className="px-4 py-4 text-right font-semibold">
                          App Amount
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {visibleResults.map((row) => (
                        <tr
                          key={row.id}
                          className="align-top transition hover:bg-slate-50"
                        >
                          <td className="px-4 py-4">
                            <StatusBadge status={row.status} />
                          </td>

                          <td className="max-w-xs px-4 py-4">
                            {row.bankTransaction ? (
                              <>
                                <p className="break-words font-semibold text-slate-800">
                                  {getDescription(row.bankTransaction) ||
                                    "Bank transaction"}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                  {formatDate(getDate(row.bankTransaction))}
                                </p>
                              </>
                            ) : (
                              <span className="text-slate-400">Not found</span>
                            )}
                          </td>

                          <td className="whitespace-nowrap px-4 py-4 text-right font-semibold text-slate-800">
                            {row.bankTransaction
                              ? formatCurrency(
                                  getAmount(row.bankTransaction),
                                  getCurrency(
                                    row.bankTransaction,
                                    results.currency
                                  )
                                )
                              : "—"}
                          </td>

                          <td className="max-w-xs px-4 py-4">
                            {row.appTransaction ? (
                              <>
                                <p className="break-words font-semibold text-slate-800">
                                  {getDescription(row.appTransaction) ||
                                    "Finora transaction"}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                  {formatDate(getDate(row.appTransaction))}
                                </p>
                              </>
                            ) : (
                              <span className="text-slate-400">Not found</span>
                            )}
                          </td>

                          <td className="whitespace-nowrap px-4 py-4 text-right font-semibold text-slate-800">
                            {row.appTransaction
                              ? formatCurrency(
                                  getAmount(row.appTransaction),
                                  getCurrency(
                                    row.appTransaction,
                                    results.currency
                                  )
                                )
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
                Showing {visibleResults.length} of {results.rows.length} entries
              </div>
            </section>
          </>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
              <CalendarDays size={20} />
            </div>
            <div>
              <h2 className="font-bold text-slate-900">
                Recent Reconciliation History
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Reports saved in this browser.
              </p>
            </div>
          </div>

          {savedReconciliations.length === 0 ? (
            <div className="mt-5 rounded-xl bg-slate-50 p-7 text-center">
              <FileCheck2
                size={30}
                className="mx-auto text-slate-300"
              />
              <p className="mt-3 text-sm font-medium text-slate-600">
                No saved reconciliation reports yet.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {savedReconciliations.slice(0, 5).map((record, index) => (
                <div
                  key={getId(record) || index}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <p className="break-words font-semibold text-slate-800">
                      {record.accountName || "Bank Account"}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Saved {formatDate(record.savedAt || record.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span className="font-semibold text-emerald-700">
                      Matched: {record.matchedCount || 0}
                    </span>
                    <span className="font-semibold text-rose-600">
                      Review:{" "}
                      {(record.unmatchedCount || 0) +
                        (record.missingCount || 0)}
                    </span>
                    <StatusBadge status={record.status} />
                    <Link
                      to={`/reconciliation/${getId(record)}`}
                      className="font-semibold text-violet-700 hover:underline"
                    >
                      View details
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <ShieldCheck
            size={19}
            className="mt-0.5 shrink-0 text-violet-700"
          />
          <p className="text-xs leading-5 text-slate-500">
            Reconciliation compares available Finora and imported bank
            records. A matched result is an automated comparison, not bank
            verification. Saved reports and imported statement metadata
            currently remain in this browser until a dedicated backend
            reconciliation and statement service is connected.
          </p>
        </div>
      </div>
    </main>
  );
}

function SummaryCard({ title, value, icon, color }) {
  const colors = {
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    rose: "bg-rose-50 text-rose-700",
    violet: "bg-violet-50 text-violet-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`rounded-xl p-2.5 ${colors[color] || colors.violet}`}>
          {icon}
        </div>
      </div>
      <p className="mt-4 text-2xl font-bold tabular-nums text-slate-900">
        {value}
      </p>
    </div>
  );
}

function StatusBadge({ status }) {
  const normalized = String(status || "").toLowerCase();

  const className =
    normalized === "matched" || normalized === "reconciled"
      ? "bg-emerald-50 text-emerald-700"
      : normalized === "unmatched" || normalized === "needs review"
        ? "bg-amber-50 text-amber-700"
        : normalized === "pending"
          ? "bg-blue-50 text-blue-700"
          : "bg-rose-50 text-rose-700";

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${className}`}
    >
      {status || "Unknown"}
    </span>
  );
}
