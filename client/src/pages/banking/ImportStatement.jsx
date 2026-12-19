
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Download,
  X,
  RefreshCw,
  Landmark,
  ShieldCheck,
  Info,
} from "lucide-react";

import useBankAccount from "../../hooks/useBankAccount";
import useBankTransaction from "../../hooks/useBankTransaction";
import bankStatementService from "../../services/bankStatementService";

const STATEMENTS_KEY = "expenseTrackerBankStatements";
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_ROWS = 10000;

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100 disabled:cursor-not-allowed disabled:bg-slate-50";

const readStorage = (key) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};

const getAccountId = (account) =>
  account?._id ?? account?.id ?? "";

const normalizeHeader = (value) =>
  String(value || "")
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "");

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.message ||
  fallback;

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

const parseCSVRows = (text) => {
  const rows = [];
  let row = [];
  let current = "";
  let insideQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];

    if (char === '"' && insideQuotes && text[index + 1] === '"') {
      current += '"';
      index += 1;
    } else if (char === '"') {
      insideQuotes = !insideQuotes;
    } else if (char === "," && !insideQuotes) {
      row.push(current.trim());
      current = "";
    } else if ((char === "\n" || char === "\r") && !insideQuotes) {
      if (char === "\r" && text[index + 1] === "\n") {
        index += 1;
      }

      row.push(current.trim());

      if (row.some((value) => value !== "")) {
        rows.push(row);
      }

      row = [];
      current = "";
    } else {
      current += char;
    }
  }

  if (insideQuotes) {
    throw new Error("CSV file mein quotation marks properly closed nahi hain.");
  }

  row.push(current.trim());

  if (row.some((value) => value !== "")) {
    rows.push(row);
  }

  return rows;
};

const parseAmount = (value) => {
  const raw = String(value ?? "").trim();

  if (!raw) return 0;

  const isNegative = /^\(.*\)$/.test(raw);

  const cleaned = raw
    .replace(/[₹$€£,\s]/g, "")
    .replace(/[()]/g, "")
    .replace(/[^\d.+-]/g, "");

  if (!cleaned || cleaned === "-" || cleaned === ".") {
    return NaN;
  }

  const amount = Number(cleaned);

  if (!Number.isFinite(amount)) return NaN;

  return isNegative ? -Math.abs(amount) : amount;
};

const normalizeDate = (value) => {
  const input = String(value || "").trim();

  if (!input) return null;

  const isoMatch = input.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);

  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    const date = new Date(
      Number(year),
      Number(month) - 1,
      Number(day)
    );

    if (
      date.getFullYear() !== Number(year) ||
      date.getMonth() !== Number(month) - 1 ||
      date.getDate() !== Number(day)
    ) {
      return null;
    }

    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }

  const indianMatch = input.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);

  if (indianMatch) {
    const [, day, month, year] = indianMatch;
    const date = new Date(
      Number(year),
      Number(month) - 1,
      Number(day)
    );

    if (
      date.getFullYear() !== Number(year) ||
      date.getMonth() !== Number(month) - 1 ||
      date.getDate() !== Number(day)
    ) {
      return null;
    }

    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }

  // Avoid timezone shifts for date-only values.
  const parsed = new Date(input);

  if (Number.isNaN(parsed.getTime())) return null;

  return [
    parsed.getFullYear(),
    String(parsed.getMonth() + 1).padStart(2, "0"),
    String(parsed.getDate()).padStart(2, "0"),
  ].join("-");
};

const parseCSV = (text) => {
  const rows = parseCSVRows(text);

  if (rows.length < 2) {
    throw new Error(
      "CSV file mein header aur kam se kam ek transaction hona chahiye."
    );
  }

  if (rows.length - 1 > MAX_ROWS) {
    throw new Error(`Ek file mein maximum ${MAX_ROWS} transactions import kar sakte hain.`);
  }

  const headers = rows[0].map(normalizeHeader);

  const findColumn = (...names) =>
    headers.findIndex((header) => names.includes(header));

  const dateIndex = findColumn(
    "date",
    "transactiondate",
    "valuedate",
    "postingdate"
  );

  const descriptionIndex = findColumn(
    "description",
    "narration",
    "details",
    "particulars",
    "merchant",
    "remarks"
  );

  const amountIndex = findColumn("amount", "transactionamount");

  const debitIndex = findColumn(
    "debit",
    "withdrawal",
    "withdrawals",
    "dr"
  );

  const creditIndex = findColumn(
    "credit",
    "deposit",
    "deposits",
    "cr"
  );

  const typeIndex = findColumn(
    "type",
    "transactiontype",
    "transactionmode"
  );

  if (dateIndex === -1) {
    throw new Error("CSV mein Date column required hai.");
  }

  if (
    amountIndex === -1 &&
    debitIndex === -1 &&
    creditIndex === -1
  ) {
    throw new Error(
      "CSV mein Amount ya Debit/Credit columns required hain."
    );
  }

  return rows.slice(1).map((values, index) => {
    const rowNumber = index + 2;
    const date = normalizeDate(values[dateIndex]);

    if (!date) {
      throw new Error(
        `Row ${rowNumber}: valid date required. Use YYYY-MM-DD or DD/MM/YYYY.`
      );
    }

    const description =
      (descriptionIndex >= 0
        ? values[descriptionIndex]
        : "") || "Bank transaction";

    let amount;
    let type;

    if (amountIndex >= 0) {
      const rawAmount = parseAmount(values[amountIndex]);

      if (!Number.isFinite(rawAmount) || rawAmount === 0) {
        throw new Error(`Row ${rowNumber}: valid non-zero amount required.`);
      }

      const transactionType = String(
        typeIndex >= 0 ? values[typeIndex] || "" : ""
      )
        .trim()
        .toLowerCase();

      const isDebit =
        rawAmount < 0 ||
        /debit|withdrawal|expense|\bdr\b/.test(transactionType);

      const isCredit =
        /credit|deposit|income|\bcr\b/.test(transactionType);

      if (isDebit && isCredit) {
        throw new Error(`Row ${rowNumber}: transaction type unclear hai.`);
      }

      amount = Math.abs(rawAmount);
      type = isDebit ? "debit" : "credit";
    } else {
      const debit = parseAmount(values[debitIndex]);
      const credit = parseAmount(values[creditIndex]);

      if (!Number.isFinite(debit) || !Number.isFinite(credit)) {
        throw new Error(`Row ${rowNumber}: invalid debit or credit amount.`);
      }

      if (debit < 0 || credit < 0) {
        throw new Error(
          `Row ${rowNumber}: debit/credit values negative nahi ho sakte.`
        );
      }

      if (debit > 0 && credit > 0) {
        throw new Error(
          `Row ${rowNumber}: debit aur credit dono filled hain.`
        );
      }

      if (debit === 0 && credit === 0) {
        throw new Error(`Row ${rowNumber}: transaction amount zero hai.`);
      }

      amount = debit > 0 ? debit : credit;
      type = debit > 0 ? "debit" : "credit";
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error(`Row ${rowNumber}: amount zero se greater hona chahiye.`);
    }

    return {
      date,
      description: description.slice(0, 500),
      amount,
      type,
    };
  });
};

export default function ImportStatement() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const {
    accounts = [],
    loading: accountsLoading = false,
    error: accountError,
    fetchAccounts,
  } = useBankAccount({ autoFetch: true });

  const {
    createTransaction,
    loading: transactionLoading = false,
    error: transactionError,
    clearError: clearTransactionError,
  } = useBankTransaction({ autoFetch: false });

  const [serverStatements, setServerStatements] = useState([]);
  const [file, setFile] = useState(null);
  const [accountId, setAccountId] = useState("");

  // Load statement history from the backend for duplicate filename checks.
  useEffect(() => {
    let active = true;

    bankStatementService
      .getAll()
      .then((response) => {
        if (!active) return;
        if (Array.isArray(response?.statements)) {
          setServerStatements(response.statements);
        }
      })
      .catch(() => {
        // Backend unavailable: local history is used for the duplicate check.
      });

    return () => {
      active = false;
    };
  }, []);
  const [preview, setPreview] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [duplicateWarning, setDuplicateWarning] = useState("");
  const [loading, setLoading] = useState(false);
  const [importProgress, setImportProgress] = useState({
    completed: 0,
    total: 0,
  });

  const selectedAccount = useMemo(
    () =>
      accounts.find(
        (account) => String(getAccountId(account)) === String(accountId)
      ),
    [accounts, accountId]
  );

  const credits = useMemo(
    () =>
      preview.reduce(
        (total, transaction) =>
          transaction.type === "credit"
            ? total + transaction.amount
            : total,
        0
      ),
    [preview]
  );

  const debits = useMemo(
    () =>
      preview.reduce(
        (total, transaction) =>
          transaction.type === "debit"
            ? total + transaction.amount
            : total,
        0
      ),
    [preview]
  );

  const handleFileChange = async (event) => {
    const selectedFile = event.target.files?.[0];

    setError("");
    setSuccess("");
    setDuplicateWarning("");
    setPreview([]);
    setFile(null);

    if (!selectedFile) return;

    if (!selectedFile.name.toLowerCase().endsWith(".csv")) {
      setError("Abhi sirf CSV files supported hain.");
      event.target.value = "";
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("File size 5 MB se kam honi chahiye.");
      event.target.value = "";
      return;
    }

    if (selectedFile.size === 0) {
      setError("Selected CSV file empty hai.");
      event.target.value = "";
      return;
    }

    try {
      const content = await selectedFile.text();
      const parsedRows = parseCSV(content);

      setFile(selectedFile);
      setPreview(parsedRows);
    } catch (err) {
      setError(getErrorMessage(err, "CSV file read nahi ho payi."));
      event.target.value = "";
    }
  };

  const handleImport = async () => {
    setError("");
    setSuccess("");
    setDuplicateWarning("");

    if (!file || preview.length === 0) {
      setError("Pehle valid CSV file select karo.");
      return;
    }

    if (!accountId || !selectedAccount) {
      setError("Valid bank account select karna required hai.");
      return;
    }

    const accountIdentifier = getAccountId(selectedAccount);

    if (!accountIdentifier) {
      setError("Selected account ki valid ID nahi mili.");
      return;
    }

    // This check is browser-local metadata, not server-side duplicate protection.
    const savedStatements = readStorage(STATEMENTS_KEY);

    const duplicate = [...savedStatements, ...serverStatements].some(
      (statement) =>
        String(statement.accountId) === String(accountIdentifier) &&
        String(statement.fileName || "").toLowerCase() === file.name.toLowerCase()
    );

    if (duplicate) {
      setDuplicateWarning(
        "Is browser mein is account ke liye same filename pehle import hua hai. Duplicate import rokne ke liye process cancel kar diya."
      );
      return;
    }

    if (typeof createTransaction !== "function") {
      setError("Transaction service available nahi hai. Hook integration check karo.");
      return;
    }

    setLoading(true);
    setImportProgress({ completed: 0, total: preview.length });

    clearTransactionError?.();

    const statementId =
      globalThis.crypto?.randomUUID?.() ||
      `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

    const importedAt = new Date().toISOString();
    let completed = 0;
    let failedRow = null;

    try {
      // Sequential requests reduce load and make partial failures identifiable.
      for (let index = 0; index < preview.length; index += 1) {
        const row = preview[index];

        const payload = {
          accountId: accountIdentifier,
          accountName: selectedAccount.accountName || selectedAccount.bankName || "Bank Account",
          date: row.date,
          description: row.description,
          amount: row.amount,
          type: row.type,
          category: "Bank Statement",
          currency: selectedAccount.currency || "INR",
          reference: `${statementId}-${index + 1}`,
          source: "statement_import",
          statementId,
        };

        try {
          await createTransaction(payload);
          completed += 1;
          setImportProgress({
            completed,
            total: preview.length,
          });
        } catch (err) {
          failedRow = {
            rowNumber: index + 2,
            message: getErrorMessage(err, "Transaction save nahi hua."),
          };
          break;
        }
      }

      if (completed > 0) {
        let metadata = {
          id: statementId,
          accountId: accountIdentifier,
          accountName:
            selectedAccount.accountName || selectedAccount.bankName || "Bank Account",
          fileName: file.name,
          transactionCount: completed,
          importedAt,
          status: failedRow ? "Partially Imported" : "Imported",
        };

        // Store the statement record on the server.
        try {
          const saved = await bankStatementService.upload(file, accountIdentifier);
          if (saved?.statement?._id) {
            metadata = { ...metadata, id: String(saved.statement._id) };
          }
        } catch {
          // Keep local metadata if the server could not save the statement.
        }

        try {
          localStorage.setItem(
            STATEMENTS_KEY,
            JSON.stringify([...savedStatements, metadata])
          );
        } catch {
          // Transactions are already saved through the backend.
          // Metadata storage failure must not misreport transaction import.
        }
      }

      if (failedRow) {
        setError(
          `${completed} of ${preview.length} transactions saved. Import stopped at CSV row ${failedRow.rowNumber}: ${failedRow.message} Do not retry the full file until duplicates are checked.`
        );

        if (completed > 0) {
          setSuccess(
            `${completed} transactions successfully saved to your bank transactions.`
          );
        }

        return;
      }

      setSuccess(
        `${completed} transactions successfully imported into your bank account.`
      );

      setPreview([]);
      setFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      window.setTimeout(() => {
        navigate("/bank-transactions");
      }, 1200);
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Import process complete nahi ho paya. Transaction records verify karo."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const downloadTemplate = () => {
    const csv = [
      "Date,Description,Amount,Type",
      "2026-12-01,Salary,25000,credit",
      "2026-12-02,Groceries,1200,debit",
      "2026-12-03,Electricity Bill,1800,debit",
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "bank-statement-template.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const clearPreview = () => {
    if (loading) return;

    setFile(null);
    setPreview([]);
    setError("");
    setSuccess("");
    setDuplicateWarning("");
    setImportProgress({ completed: 0, total: 0 });

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const refreshAccounts = async () => {
    setError("");

    try {
      await fetchAccounts?.();
    } catch (err) {
      setError(getErrorMessage(err, "Bank accounts load nahi ho paaye."));
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header>
          <Link
            to="/bank-statements"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-violet-700"
          >
            <ArrowLeft size={17} />
            Back to Bank Statements
          </Link>

          <div className="mt-5">
            <p className="text-sm font-semibold text-violet-700">
              Banking / Statements
            </p>

            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Import Bank Statement
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              Upload a CSV statement, review the transactions and import them
              into your connected banking records.
            </p>
          </div>
        </header>

        {(error || accountError || transactionError) && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <span>
              {error ||
                accountError ||
                transactionError ||
                "Something went wrong."}
            </span>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
          >
            <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {duplicateWarning && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
          >
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <span>{duplicateWarning}</span>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-6">
            {/* Account selection */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <StepHeader
                number="1"
                title="Select Bank Account"
                description="Choose the account associated with this statement."
              />

              <div className="mt-5">
                <label
                  htmlFor="statement-account"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Bank account
                </label>

                <select
                  id="statement-account"
                  value={accountId}
                  onChange={(event) => {
                    setAccountId(event.target.value);
                    setError("");
                    setSuccess("");
                    setDuplicateWarning("");
                  }}
                  disabled={accountsLoading || loading}
                  className={inputClass}
                >
                  <option value="">
                    {accountsLoading ? "Loading accounts..." : "Choose an account"}
                  </option>

                  {accounts.map((account) => {
                    const id = getAccountId(account);

                    if (!id) return null;

                    return (
                      <option key={id} value={id}>
                        {account.accountName || "Bank Account"}
                        {account.bankName ? ` — ${account.bankName}` : ""}
                      </option>
                    );
                  })}
                </select>

                {selectedAccount && (
                  <div className="mt-3 flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
                    <Landmark size={17} className="text-violet-600" />
                    <span>
                      Selected currency:{" "}
                      <strong className="text-slate-900">
                        {selectedAccount.currency || "INR"}
                      </strong>
                    </span>
                  </div>
                )}

                {accounts.length === 0 && !accountsLoading && (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    No bank accounts found. Add a bank account before importing.
                    <Link
                      to="/bank-accounts/add"
                      className="ml-1 font-semibold underline"
                    >
                      Add account
                    </Link>
                  </div>
                )}

                {accountsLoading && (
                  <p className="mt-3 text-xs text-slate-500">
                    Fetching your connected bank accounts...
                  </p>
                )}

                {!accountsLoading && (
                  <button
                    type="button"
                    onClick={refreshAccounts}
                    className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-violet-700 hover:text-violet-900"
                  >
                    <RefreshCw size={13} />
                    Refresh accounts
                  </button>
                )}
              </div>
            </section>

            {/* File upload */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <StepHeader
                number="2"
                title="Upload CSV File"
                description="Upload your bank statement in CSV format."
              />

              <label className="mt-5 flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-slate-300 px-5 py-10 text-center transition hover:border-violet-400 hover:bg-violet-50/40">
                <span className="rounded-2xl bg-violet-50 p-4 text-violet-700">
                  <Upload size={27} />
                </span>

                <span className="mt-4 max-w-full break-all font-semibold text-slate-800">
                  {file ? file.name : "Choose a CSV file"}
                </span>

                <span className="mt-2 text-sm text-slate-500">
                  CSV format only · Maximum 5 MB
                </span>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileChange}
                  disabled={loading}
                  className="sr-only"
                />
              </label>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                  Required: Date and Amount, or Date and Debit/Credit.
                </p>

                <button
                  type="button"
                  onClick={downloadTemplate}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-violet-700 transition hover:text-violet-900"
                >
                  <Download size={16} />
                  Download CSV Template
                </button>
              </div>
            </section>

            {/* Preview */}
            {preview.length > 0 && (
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 p-5">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                        <FileSpreadsheet size={19} />
                      </span>

                      <div>
                        <h2 className="font-bold text-slate-900">
                          3. Preview Transactions
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                          {preview.length} transactions ready to import
                        </p>
                      </div>
                    </div>
                  </div>

                  <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
                    CSV Preview
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3">
                  <SummaryTile
                    label="Transactions"
                    value={preview.length.toLocaleString("en-IN")}
                  />
                  <SummaryTile
                    label="Total credits"
                    value={formatCurrency(
                      credits,
                      selectedAccount?.currency || "INR"
                    )}
                    positive
                  />
                  <SummaryTile
                    label="Total debits"
                    value={formatCurrency(
                      debits,
                      selectedAccount?.currency || "INR"
                    )}
                    negative
                  />
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[620px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Date</th>
                        <th className="px-5 py-3 font-semibold">Description</th>
                        <th className="px-5 py-3 font-semibold">Type</th>
                        <th className="px-5 py-3 text-right font-semibold">Amount</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {preview.slice(0, 100).map((row, index) => (
                        <tr key={`${row.date}-${index}`} className="hover:bg-slate-50">
                          <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                            {row.date}
                          </td>

                          <td className="max-w-xs break-words px-5 py-3 font-medium text-slate-800">
                            {row.description}
                          </td>

                          <td className="px-5 py-3">
                            <span
                              className={
                                row.type === "credit"
                                  ? "rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700"
                                  : "rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700"
                              }
                            >
                              {row.type}
                            </span>
                          </td>

                          <td className="whitespace-nowrap px-5 py-3 text-right font-semibold text-slate-800">
                            {formatCurrency(
                              row.amount,
                              selectedAccount?.currency || "INR"
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {preview.length > 100 && (
                  <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
                    Showing first 100 of {preview.length} transactions. All valid
                    rows will be imported.
                  </p>
                )}

                {loading && (
                  <div className="border-t border-slate-100 px-5 py-4">
                    <div className="mb-2 flex justify-between text-xs text-slate-500">
                      <span>Import progress</span>
                      <span>
                        {importProgress.completed} / {importProgress.total}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-violet-600 transition-all"
                        style={{
                          width: `${
                            importProgress.total
                              ? (importProgress.completed / importProgress.total) * 100
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-col-reverse justify-between gap-3 border-t border-slate-100 p-5 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={clearPreview}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    <X size={16} />
                    Clear Preview
                  </button>

                  <button
                    type="button"
                    disabled={loading || !accountId || accountsLoading}
                    onClick={handleImport}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loading ? (
                      <RefreshCw size={17} className="animate-spin" />
                    ) : (
                      <FileSpreadsheet size={17} />
                    )}
                    {loading ? "Importing..." : "Import Transactions"}
                  </button>
                </div>
              </section>
            )}
          </div>

          {/* Guide sidebar */}
          <aside className="h-fit space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <div>
              <h2 className="font-bold text-slate-900">CSV Format Guide</h2>
              <p className="mt-2 text-sm leading-5 text-slate-500">
                Your CSV should contain a header row with supported columns.
              </p>
            </div>

            <div className="space-y-3">
              <GuideItem title="Date" example="2026-12-01" />
              <GuideItem title="Description" example="Grocery shopping" />
              <GuideItem title="Amount + Type" example="1200, debit" />
              <GuideItem title="Debit / Credit" example="Debit: 1200, Credit: 0" />
            </div>

            <div className="rounded-xl border border-violet-100 bg-violet-50/60 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-violet-900">
                <ShieldCheck size={17} />
                Backend-connected import
              </div>
              <p className="mt-2 text-xs leading-5 text-violet-800">
                Transactions are submitted through your bank transaction service.
                This upload does not connect directly to your bank or verify
                transactions against bank records.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <Info size={16} />
                Duplicate protection
              </div>
              <p className="mt-2 text-xs leading-5 text-slate-600">
                The filename warning is stored in this browser only. Reliable
                duplicate prevention requires a backend idempotency check.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

function StepHeader({ number, title, description }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 font-bold text-violet-800">
        {number}
      </div>

      <div>
        <h2 className="font-bold text-slate-900">{title}</h2>
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      </div>
    </div>
  );
}

function SummaryTile({ label, value, positive, negative }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p
        className={`mt-1 break-words text-sm font-bold ${
          positive
            ? "text-emerald-700"
            : negative
              ? "text-rose-700"
              : "text-slate-900"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function GuideItem({ title, example }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <p className="text-sm font-semibold text-slate-800">{title}</p>
      <p className="mt-1 break-words text-xs text-slate-500">
        Example: {example}
      </p>
    </div>
  );
}
