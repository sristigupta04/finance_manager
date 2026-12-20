
import { useMemo, useRef, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Upload,
  FileSpreadsheet,
  Download,
  Search,
  Trash2,
  Plus,
  AlertCircle,
  CheckCircle2,
  Building2,
  ReceiptText,
  X,
  Eye,
  RefreshCw,
  CalendarDays,
} from "lucide-react";

import useBankAccount from "../../hooks/useBankAccount";
import useBankTransaction from "../../hooks/useBankTransaction";
import bankStatementService from "../../services/bankStatementService";

const STATEMENTS_KEY = "finoraBankStatementHistory";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const getId = (item) => item?._id ?? item?.id ?? "";

const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  "Something went wrong. Please try again.";

function readStatementHistory() {
  try {
    const value = JSON.parse(localStorage.getItem(STATEMENTS_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function mapServerStatement(item) {
  const accountId = String(item?.accountId ?? "");
  const slice = (value) => (value ? String(value).slice(0, 10) : "");

  return {
    id: String(item?._id ?? item?.id ?? ""),
    accountId,
    accountName: item?.accountName || "Bank account",
    fileName: item?.fileName || "statement.csv",
    statementDate: slice(item?.statementDate || item?.uploadedAt),
    period:
      item?.periodStart && item?.periodEnd
        ? `${slice(item.periodStart)} to ${slice(item.periodEnd)}`
        : "",
    transactionCount:
      item?.importedTransactions > 0
        ? item.importedTransactions
        : item?.transactionCount || 0,
    skippedDuplicates: item?.skippedDuplicates || 0,
    transactions: (item?.transactions || []).map((transaction, index) => ({
      ...transaction,
      id: transaction?._id || `${item?._id}-${index}`,
      date: slice(transaction?.date),
      accountId,
      accountName: item?.accountName || "Bank account",
      category: transaction?.category || "Bank Statement",
      currency: transaction?.currency || item?.currency || "INR",
      source: "bank-statement",
    })),
    status: item?.status || "Imported",
    uploadedAt: item?.uploadedAt || item?.createdAt || "",
  };
}

function formatMoney(value, currency = "INR") {
  const amount = Number(value);

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(Number.isFinite(amount) ? amount : 0);
  } catch {
    return `₹${(Number.isFinite(amount) ? amount : 0).toLocaleString("en-IN")}`;
  }
}

function formatDate(value) {
  if (!value) return "—";

  const text = String(value);
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  const date = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(text);

  if (Number.isNaN(date.getTime())) return text;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"') {
      if (quoted && next === '"') {
        field += '"';
        i += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      row.push(field.trim());
      field = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") i += 1;

      row.push(field.trim());

      if (row.some((value) => value !== "")) rows.push(row);

      row = [];
      field = "";
    } else {
      field += char;
    }
  }

  if (quoted) {
    throw new Error("CSV contains an unclosed quotation mark.");
  }

  row.push(field.trim());

  if (row.some((value) => value !== "")) rows.push(row);

  return rows;
}

function normalizeHeader(value) {
  return String(value || "")
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "");
}

function parseDate(value) {
  const text = String(value || "").trim();

  if (!text) return "";

  let match = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);

  if (match) {
    const [, year, month, day] = match;
    const y = Number(year);
    const m = Number(month);
    const d = Number(day);

    const date = new Date(y, m - 1, d);

    if (
      date.getFullYear() !== y ||
      date.getMonth() !== m - 1 ||
      date.getDate() !== d
    ) {
      return "";
    }

    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }

  match = text.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);

  if (match) {
    const [, day, month, year] = match;
    const d = Number(day);
    const m = Number(month);
    const y = Number(year);
    const date = new Date(y, m - 1, d);

    if (
      date.getFullYear() !== y ||
      date.getMonth() !== m - 1 ||
      date.getDate() !== d
    ) {
      return "";
    }

    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }

  return "";
}

function parseAmount(value) {
  const text = String(value ?? "")
    .trim()
    .replace(/[₹$€£,\s]/g, "");

  if (!text) return 0;

  const negative = /^\(.*\)$/.test(text);
  const cleaned = text.replace(/[()]/g, "");

  if (!/^-?\d+(\.\d{1,2})?$/.test(cleaned)) return null;

  const number = Number(cleaned);

  if (!Number.isFinite(number)) return null;

  return negative ? -Math.abs(number) : number;
}

function escapeCSV(value) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

function downloadCSV(statement) {
  const rows = [
    ["Date", "Description", "Amount", "Type", "Reference"],
    ...(statement.transactions || []).map((transaction) => [
      transaction.date,
      transaction.description,
      transaction.amount,
      transaction.type,
      transaction.reference || "",
    ]),
  ];

  const csv = rows
    .map((row) => row.map(escapeCSV).join(","))
    .join("\r\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = `${String(statement.fileName || "statement").replace(
    /\.csv$/i,
    ""
  )}-transactions.csv`;

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function SummaryCard({ title, value, icon, tone = "violet" }) {
  const tones = {
    violet: "bg-violet-50 text-violet-700",
    green: "bg-emerald-50 text-emerald-700",
    blue: "bg-blue-50 text-blue-700",
  };

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`rounded-xl p-2.5 ${tones[tone]}`}>{icon}</div>
      </div>
      <p className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </p>
    </article>
  );
}

function PreviewStat({ label, value }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-slate-900">
        {value}
      </p>
    </div>
  );
}

export default function BankStatements() {
  const {
    accounts = [],
    fetchAccounts,
    loading: accountsLoading,
    error: accountError,
  } = useBankAccount({ autoFetch: true });

  const {
    transactions: bankTransactions = [],
    createTransaction,
    fetchTransactions,
    loading: transactionsLoading,
    error: transactionError,
  } = useBankTransaction({ autoFetch: true });

  const [statements, setStatements] = useState(readStatementHistory);

  const [search, setSearch] = useState("");
  const [accountFilter, setAccountFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [selectedAccount, setSelectedAccount] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [previewStatement, setPreviewStatement] = useState(null);
  const [removingId, setRemovingId] = useState("");

  const fileInputRef = useRef(null);

  useEffect(() => {
    if (accounts.length === 1 && !selectedAccount) {
      setSelectedAccount(String(getId(accounts[0])));
    }
  }, [accounts, selectedAccount]);

  useEffect(() => {
    try {
      localStorage.setItem(STATEMENTS_KEY, JSON.stringify(statements));
    } catch {
      setError("Statement history could not be saved in this browser.");
    }
  }, [statements]);

  // Load statement history from the backend. Local storage stays as a fallback.
  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const response = await bankStatementService.getAll();
        if (!active) return;

        if (Array.isArray(response?.statements)) {
          setStatements(response.statements.map(mapServerStatement));
        }
      } catch {
        // Backend unavailable: keep the local history.
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const accountMap = useMemo(() => {
    return new Map(
      accounts.map((account) => [String(getId(account)), account])
    );
  }, [accounts]);

  const filteredStatements = useMemo(() => {
    const query = search.trim().toLowerCase();

    return statements
      .filter((statement) => {
        const account = accountMap.get(String(statement.accountId));

        const searchable = [
          statement.fileName,
          statement.accountName,
          account?.accountName,
          account?.bankName,
          statement.period,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        const matchesSearch = searchable.includes(query);

        const matchesAccount =
          accountFilter === "all" ||
          String(statement.accountId) === accountFilter;

        const statementDate = statement.statementDate || "";
        const matchesFrom = !fromDate || statementDate >= fromDate;
        const matchesTo = !toDate || statementDate <= toDate;

        return (
          matchesSearch &&
          matchesAccount &&
          matchesFrom &&
          matchesTo
        );
      })
      .sort((a, b) =>
        String(b.uploadedAt || "").localeCompare(
          String(a.uploadedAt || "")
        )
      );
  }, [statements, accountMap, search, accountFilter, fromDate, toDate]);

  const totalTransactions = statements.reduce(
    (total, statement) => total + (Number(statement.transactionCount) || 0),
    0
  );

  const resetFilters = () => {
    setSearch("");
    setAccountFilter("all");
    setFromDate("");
    setToDate("");
  };

  const refreshBankData = async () => {
    try {
      await Promise.all([
        fetchAccounts?.(),
        fetchTransactions?.(),
      ]);
    } catch (refreshError) {
      setError(getErrorMessage(refreshError));
    }
  };

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];

    setMessage("");
    setError("");

    if (!file) return;

    const resetInput = () => {
      if (event.target) event.target.value = "";
    };

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setError("Please select a CSV file. PDF and Excel parsing are not supported.");
      resetInput();
      return;
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      setError("Choose a non-empty CSV file smaller than 5 MB.");
      resetInput();
      return;
    }

    if (accounts.length === 0) {
      setError("Please add a bank account before importing a statement.");
      resetInput();
      return;
    }

    if (!selectedAccount) {
      setError("Please select the bank account for this statement.");
      resetInput();
      return;
    }

    const account = accountMap.get(String(selectedAccount));

    if (!account) {
      setError("Selected bank account could not be found. Refresh and try again.");
      resetInput();
      return;
    }

    if (typeof createTransaction !== "function") {
      setError("Bank transaction service is not available. Please check the banking hook.");
      resetInput();
      return;
    }

    setUploading(true);

    try {
      const text = (await file.text()).replace(/^\uFEFF/, "");
      const rows = parseCSV(text);

      if (rows.length < 2) {
        throw new Error("The CSV file does not contain transaction rows.");
      }

      const headers = rows[0].map(normalizeHeader);

      const findColumn = (names) =>
        headers.findIndex((header) => names.includes(header));

      const dateIndex = findColumn([
        "date",
        "transactiondate",
        "valuedate",
      ]);

      const descriptionIndex = findColumn([
        "description",
        "details",
        "narration",
        "particulars",
        "remarks",
      ]);

      const amountIndex = findColumn([
        "amount",
        "transactionamount",
      ]);

      const debitIndex = findColumn([
        "debit",
        "withdrawal",
        "withdrawals",
      ]);

      const creditIndex = findColumn([
        "credit",
        "deposit",
        "deposits",
      ]);

      const referenceIndex = findColumn([
        "reference",
        "referenceno",
        "transactionid",
        "refno",
      ]);

      if (
        dateIndex === -1 ||
        (amountIndex === -1 && debitIndex === -1 && creditIndex === -1)
      ) {
        throw new Error(
          "CSV needs a Date column and an Amount, Debit, or Credit column."
        );
      }

      const statementId = `statement-${Date.now()}-${Math.random()
        .toString(16)
        .slice(2)}`;

      const accountId = getId(account);

      const parsedTransactions = rows.slice(1).map((row, index) => {
        const date = parseDate(row[dateIndex]);

        if (!date) {
          throw new Error(
            `Invalid date on CSV row ${index + 2}. Use YYYY-MM-DD or DD-MM-YYYY.`
          );
        }

        let amount;

        if (amountIndex !== -1) {
          amount = parseAmount(row[amountIndex]);

          if (amount === null || amount === 0) {
            throw new Error(`Invalid or zero amount on CSV row ${index + 2}.`);
          }
        } else {
          const debit =
            debitIndex !== -1 ? parseAmount(row[debitIndex]) : 0;

          const credit =
            creditIndex !== -1 ? parseAmount(row[creditIndex]) : 0;

          if (debit === null || credit === null) {
            throw new Error(
              `Invalid debit or credit value on CSV row ${index + 2}.`
            );
          }

          if (debit > 0 && credit > 0) {
            throw new Error(
              `Both Debit and Credit contain values on CSV row ${index + 2}.`
            );
          }

          amount =
            credit > 0
              ? Math.abs(credit)
              : debit > 0
                ? -Math.abs(debit)
                : 0;

          if (amount === 0) {
            throw new Error(`Missing amount on CSV row ${index + 2}.`);
          }
        }

        const type = amount > 0 ? "credit" : "debit";

        return {
          id: `${statementId}-${index}`,
          statementId,
          accountId,
          accountName:
            account.accountName || account.bankName || "Bank account",
          date,
          description:
            (descriptionIndex !== -1 ? row[descriptionIndex] : "") ||
            "Statement transaction",
          amount: Math.abs(amount),
          type,
          category: "Bank Statement",
          currency: account.currency || "INR",
          reference:
            referenceIndex !== -1 ? row[referenceIndex] || "" : "",
          source: "bank-statement",
        };
      });

      if (parsedTransactions.length === 0) {
        throw new Error("No valid transaction rows found.");
      }

      const duplicate = statements.some(
        (item) =>
          String(item.accountId) === String(accountId) &&
          String(item.fileName).toLowerCase() === file.name.toLowerCase()
      );

      if (duplicate) {
        throw new Error(
          "A statement with this filename has already been imported for this account."
        );
      }

      // Detect duplicate references already present in the backend list.
      const existingReferences = new Set(
        bankTransactions
          .filter((transaction) => transaction.reference)
          .map(
            (transaction) =>
              `${getId(transaction.accountId) || transaction.accountId}:${String(
                transaction.reference
              ).trim().toLowerCase()}`
          )
      );

      const seenReferences = new Set();

      const transactionsToImport = parsedTransactions.filter((item) => {
        if (!item.reference) return true;

        const key = `${item.accountId}:${item.reference.trim().toLowerCase()}`;

        if (existingReferences.has(key) || seenReferences.has(key)) {
          return false;
        }

        seenReferences.add(key);
        return true;
      });

      if (transactionsToImport.length === 0) {
        throw new Error(
          "All rows appear to be duplicates. No transactions were imported."
        );
      }

      // Persist each transaction through the existing backend hook.
      // If a request fails part-way through, already-created records remain saved.
      let importedCount = 0;

      try {
        for (const transaction of transactionsToImport) {
          const payload = {
            accountId: transaction.accountId,
            date: transaction.date,
            description: transaction.description,
            amount: transaction.amount,
            type: transaction.type,
            category: transaction.category,
            currency: transaction.currency,
            reference: transaction.reference,
            source: transaction.source,
            statementId,
          };

          await createTransaction(payload);
          importedCount += 1;
        }
      } catch (importError) {
        try {
          await fetchTransactions?.();
        } catch {
          // Preserve the original import error.
        }

        throw new Error(
          `${importedCount} of ${transactionsToImport.length} transactions were saved before the import failed. Refresh your transactions before retrying. ${getErrorMessage(importError)}`
        );
      }

      const dateValues = parsedTransactions.map((item) => item.date).sort();

      let statement = {
        id: statementId,
        accountId,
        accountName:
          account.accountName || account.bankName || "Bank account",
        fileName: file.name,
        statementDate: new Date().toISOString().slice(0, 10),
        period: `${dateValues[0]} to ${dateValues[dateValues.length - 1]}`,
        transactionCount: importedCount,
        skippedDuplicates: parsedTransactions.length - importedCount,
        transactions: transactionsToImport,
        status: "Imported",
        uploadedAt: new Date().toISOString(),
      };

      // Save the statement record and parsed rows on the server.
      try {
        const saved = await bankStatementService.upload(file, accountId);
        if (saved?.statement) {
          statement = {
            ...mapServerStatement(saved.statement),
            transactionCount: importedCount,
            skippedDuplicates: parsedTransactions.length - importedCount,
            status: "Imported",
          };
        }
      } catch {
        // Keep the local statement record if the server could not save it.
      }

      setStatements((current) => [
        statement,
        ...current.filter((item) => String(item.id) !== String(statement.id)),
      ]);

      setMessage(
        `${file.name}: ${importedCount} transactions imported successfully${
          statement.skippedDuplicates
            ? `; ${statement.skippedDuplicates} duplicate rows skipped`
            : ""
        }.`
      );

      try {
        await fetchTransactions?.();
      } catch {
        // The import succeeded; the next page refresh can reload the list.
      }
    } catch (uploadError) {
      setError(getErrorMessage(uploadError));
    } finally {
      setUploading(false);
      resetInput();
    }
  };

  const removeStatementHistory = async (statementId) => {
    const confirmed = window.confirm(
      "Remove this statement from history? Imported bank transactions will NOT be deleted."
    );

    if (!confirmed) return;

    setRemovingId(statementId);

    if (/^[a-f\d]{24}$/i.test(String(statementId))) {
      try {
        await bankStatementService.remove(statementId);
      } catch {
        setError("The statement could not be removed from the server. Try again.");
        setRemovingId("");
        return;
      }
    }

    setStatements((current) =>
      current.filter((item) => String(item.id) !== String(statementId))
    );

    if (previewStatement?.id === statementId) {
      setPreviewStatement(null);
    }

    setMessage("Statement history entry removed. Bank transactions are unchanged.");
    setError("");
    setRemovingId("");
  };

  const hasActiveFilters =
    Boolean(search || fromDate || toDate || accountFilter !== "all");

  const isLoading = accountsLoading || transactionsLoading;

  return (
    <main className="min-h-screen bg-slate-50/70 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">

        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-700">
              Banking / Statements
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Bank Statements
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-500">
              Import bank CSV files, review transactions and keep your statement
              history organised.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={refreshBankData}
              disabled={isLoading || uploading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
              Refresh
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading || accounts.length === 0 || !selectedAccount}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Upload size={17} />
              {uploading ? "Importing..." : "Import CSV"}
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={handleUpload}
          />
        </header>

        {(message || error || accountError || transactionError) && (
          <div className="space-y-3">
            {message && (
              <div
                role="status"
                className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
              >
                <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
                <span>{message}</span>
                <button
                  type="button"
                  onClick={() => setMessage("")}
                  className="ml-auto text-emerald-700"
                  aria-label="Dismiss success message"
                >
                  <X size={17} />
                </button>
              </div>
            )}

            {(error || accountError || transactionError) && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
              >
                <AlertCircle size={19} className="mt-0.5 shrink-0" />
                <span>{error || accountError || transactionError}</span>
                <button
                  type="button"
                  onClick={() => setError("")}
                  className="ml-auto text-rose-700"
                  aria-label="Dismiss error message"
                >
                  <X size={17} />
                </button>
              </div>
            )}
          </div>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-violet-50 p-3 text-violet-700">
              <FileSpreadsheet size={22} />
            </div>
            <div>
              <h2 className="font-bold text-slate-900">Import a statement</h2>
              <p className="mt-1 text-sm text-slate-500">
                Select the bank account associated with this CSV file.
              </p>
            </div>
          </div>

          {accountsLoading ? (
            <div className="mt-5 animate-pulse rounded-xl bg-slate-100 p-5 text-sm text-slate-500">
              Loading your bank accounts...
            </div>
          ) : accounts.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
              <Building2 size={27} className="mx-auto text-slate-400" />
              <p className="mt-3 text-sm font-semibold text-slate-800">
                No bank accounts available
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Add a bank account before importing a statement.
              </p>
              <Link
                to="/bank-accounts/add"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-800"
              >
                <Plus size={16} />
                Add Bank Account
              </Link>
            </div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="statement-account"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Bank account
                </label>
                <select
                  id="statement-account"
                  value={selectedAccount}
                  onChange={(event) => setSelectedAccount(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                >
                  <option value="">Choose an account</option>
                  {accounts.map((account) => {
                    const id = getId(account);
                    return (
                      <option key={id} value={String(id)}>
                        {account.accountName || account.bankName || "Bank account"}
                        {account.accountNumber
                          ? ` •••• ${String(account.accountNumber).slice(-4)}`
                          : ""}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={!selectedAccount || uploading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm font-semibold text-violet-800 transition hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Upload size={17} />
                  Choose CSV File
                </button>
              </div>
            </div>
          )}

          <div className="mt-5 rounded-xl bg-slate-50 p-4">
            <p className="text-xs font-semibold text-slate-700">
              Supported CSV format
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Required: Date and Amount, or Date with Debit/Credit columns.
              Optional: Description and Reference. Maximum file size: 5 MB.
              PDF and Excel files are not supported.
            </p>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <SummaryCard
            title="Imported Statements"
            value={statements.length}
            icon={<FileSpreadsheet size={20} />}
            tone="blue"
          />
          <SummaryCard
            title="Visible Statements"
            value={filteredStatements.length}
            icon={<Eye size={20} />}
            tone="violet"
          />
          <SummaryCard
            title="Imported Transactions"
            value={totalTransactions}
            icon={<ReceiptText size={20} />}
            tone="green"
          />
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Statement History
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Search and filter your imported statement records.
                </p>
              </div>

              <Link
                to="/bank-transactions"
                className="text-sm font-semibold text-violet-700 hover:text-violet-900"
              >
                View Bank Transactions →
              </Link>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="relative">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search statements..."
                  aria-label="Search statements"
                  className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                />
              </div>

              <select
                value={accountFilter}
                onChange={(event) => setAccountFilter(event.target.value)}
                aria-label="Filter by account"
                className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500"
              >
                <option value="all">All accounts</option>
                {accounts.map((account) => (
                  <option key={getId(account)} value={String(getId(account))}>
                    {account.accountName || account.bankName || "Bank account"}
                  </option>
                ))}
              </select>

              <input
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(event) => setFromDate(event.target.value)}
                aria-label="From statement date"
                className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
              />

              <input
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(event) => setToDate(event.target.value)}
                aria-label="To statement date"
                className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
              />
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-violet-700 hover:text-violet-900"
              >
                <X size={14} />
                Clear Filters
              </button>
            )}
          </div>

          {filteredStatements.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
                <FileSpreadsheet size={26} />
              </div>
              <h3 className="mt-4 font-semibold text-slate-900">
                {statements.length === 0
                  ? "No statements imported yet"
                  : "No matching statements found"}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                {statements.length === 0
                  ? "Select a bank account and import your first CSV statement."
                  : "Try changing your search or filters."}
              </p>
              {statements.length > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[800px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                      <th className="px-5 py-4 font-semibold">Statement</th>
                      <th className="px-5 py-4 font-semibold">Account</th>
                      <th className="px-5 py-4 font-semibold">Statement Date</th>
                      <th className="px-5 py-4 font-semibold">Transactions</th>
                      <th className="px-5 py-4 font-semibold">Status</th>
                      <th className="px-5 py-4 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredStatements.map((statement) => (
                      <tr key={statement.id} className="transition hover:bg-slate-50/80">
                        <td className="max-w-[240px] px-5 py-4">
                          <p className="truncate font-semibold text-slate-900">
                            {statement.fileName}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {statement.period || "Period unavailable"}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {statement.accountName || "Bank account"}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                          {formatDate(statement.statementDate)}
                        </td>
                        <td className="px-5 py-4 font-semibold text-slate-800">
                          {statement.transactionCount || 0}
                        </td>
                        <td className="px-5 py-4">
                          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                            {statement.status || "Imported"}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setPreviewStatement(statement)}
                              title="Preview statement"
                              aria-label={`Preview ${statement.fileName}`}
                              className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100"
                            >
                              <Eye size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadCSV(statement)}
                              title="Export statement"
                              aria-label={`Export ${statement.fileName}`}
                              className="rounded-lg border border-slate-200 p-2 text-violet-700 transition hover:bg-violet-50"
                            >
                              <Download size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeStatementHistory(statement.id)}
                              disabled={removingId === statement.id}
                              title="Remove history entry"
                              aria-label={`Remove ${statement.fileName} history`}
                              className="rounded-lg border border-slate-200 p-2 text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-slate-100 md:hidden">
                {filteredStatements.map((statement) => (
                  <article key={statement.id} className="space-y-4 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
                          <FileSpreadsheet size={20} />
                        </div>
                        <div className="min-w-0">
                          <p className="break-words text-sm font-semibold text-slate-900">
                            {statement.fileName}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {statement.accountName}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                        {statement.status || "Imported"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3">
                      <div>
                        <p className="text-xs text-slate-500">Statement date</p>
                        <p className="mt-1 text-sm font-semibold text-slate-800">
                          {formatDate(statement.statementDate)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Transactions</p>
                        <p className="mt-1 text-sm font-semibold text-slate-800">
                          {statement.transactionCount || 0}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewStatement(statement)}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
                      >
                        <Eye size={15} /> Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadCSV(statement)}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-violet-700"
                      >
                        <Download size={15} /> Export
                      </button>
                      <button
                        type="button"
                        onClick={() => removeStatementHistory(statement.id)}
                        className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-3 py-2 text-rose-600"
                        aria-label="Remove statement history"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4">
            <p className="text-xs text-slate-500">
              Showing {filteredStatements.length} of {statements.length} statements
            </p>
            <Link
              to="/bank-transactions"
              className="text-xs font-semibold text-violet-700 hover:text-violet-900"
            >
              Open Bank Transactions →
            </Link>
          </div>
        </section>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs leading-5 text-slate-500">
            Imported transactions are sent to your Finora banking transaction
            service. Statement history metadata is currently stored in this
            browser. Removing a history entry does not delete the associated
            bank transactions. Always import only statements you are authorised
            to access.
          </p>
        </div>
      </div>

      {previewStatement && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setPreviewStatement(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="statement-preview-title"
            className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-5">
              <div className="min-w-0">
                <h2
                  id="statement-preview-title"
                  className="text-lg font-bold text-slate-900"
                >
                  Statement Preview
                </h2>
                <p className="mt-1 break-words text-sm text-slate-500">
                  {previewStatement.fileName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewStatement(null)}
                aria-label="Close preview"
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 border-b border-slate-100 bg-slate-50 p-4 sm:grid-cols-3 sm:p-5">
              <PreviewStat
                label="Account"
                value={previewStatement.accountName || "Bank account"}
              />
              <PreviewStat
                label="Transactions"
                value={previewStatement.transactionCount || 0}
              />
              <PreviewStat
                label="Period"
                value={previewStatement.period || "Not available"}
              />
            </div>

            <div className="min-h-0 flex-1 overflow-auto">
              <table className="w-full min-w-[580px] text-left text-sm">
                <thead className="sticky top-0 bg-white shadow-sm">
                  <tr className="text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Description</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(previewStatement.transactions || []).map((transaction) => (
                    <tr key={transaction.id}>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                        {formatDate(transaction.date)}
                      </td>
                      <td className="px-5 py-3 font-medium text-slate-800">
                        {transaction.description || "Transaction"}
                      </td>
                      <td className="px-5 py-3 capitalize text-slate-500">
                        {transaction.type || "Other"}
                      </td>
                      <td
                        className={`whitespace-nowrap px-5 py-3 text-right font-semibold ${
                          transaction.type === "credit"
                            ? "text-emerald-700"
                            : transaction.type === "debit"
                              ? "text-rose-600"
                              : "text-slate-800"
                        }`}
                      >
                        {transaction.type === "debit" ? "−" : "+"}
                        {formatMoney(
                          transaction.amount,
                          transaction.currency || "INR"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end border-t border-slate-100 p-4">
              <button
                type="button"
                onClick={() => setPreviewStatement(null)}
                className="rounded-xl bg-violet-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-800"
              >
                Close Preview
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
