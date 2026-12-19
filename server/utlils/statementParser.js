"use strict";

// Bank statement CSV parser.
// Accepts common Indian and international bank CSV layouts and returns clean rows.

const MAX_ROWS = 10000;
const MAX_TEXT_LENGTH = 5 * 1024 * 1024;

const normalizeHeader = (value) =>
  String(value || "")
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/[\s_.-]+/g, "");

const HEADER_ALIASES = {
  date: [
    "date",
    "transactiondate",
    "txndate",
    "valuedate",
    "postingdate",
    "bookingdate",
    "txdate",
  ],
  description: [
    "description",
    "narration",
    "details",
    "particulars",
    "remarks",
    "merchant",
    "transactiondetails",
    "payee",
    "transactionremarks",
  ],
  debit: ["debit", "withdrawal", "withdrawals", "debitamount", "withdrawalamount", "withdrawalamt", "dr"],
  credit: ["credit", "deposit", "deposits", "creditamount", "depositamount", "depositamt", "cr"],
  amount: ["amount", "transactionamount", "amt", "value"],
  type: ["type", "transactiontype", "drcr"],
  reference: [
    "reference",
    "refno",
    "referenceno",
    "referencenumber",
    "chequeno",
    "utr",
    "utrno",
    "transactionid",
    "ref",
  ],
  balance: ["balance", "closingbalance", "runningbalance"],
};

const parseCSV = (text) => {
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
    const error = new Error("CSV contains an unclosed quotation mark.");
    error.status = 400;
    throw error;
  }

  row.push(field.trim());
  if (row.some((value) => value !== "")) rows.push(row);

  return rows;
};

const parseAmount = (raw) => {
  if (raw === null || raw === undefined) return NaN;
  let text = String(raw).trim();
  if (!text) return NaN;

  let negative = false;
  if (/^\(.*\)$/.test(text)) {
    negative = true;
    text = text.slice(1, -1);
  }

  text = text.replace(/[₹$€£,\s]/g, "").replace(/^(rs\.?|inr|usd|eur|gbp)/i, "");

  if (text.endsWith("-")) {
    negative = true;
    text = text.slice(0, -1);
  }

  if (text.startsWith("-")) {
    negative = true;
    text = text.slice(1);
  } else if (text.startsWith("+")) {
    text = text.slice(1);
  }

  if (!/^\d+(\.\d{1,2})?$/.test(text)) return NaN;
  const value = Number(text);
  if (!Number.isFinite(value)) return NaN;

  return negative ? -value : value;
};

const MONTHS = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

const makeUtcDate = (year, monthIndex, day) => {
  const date = new Date(Date.UTC(year, monthIndex, day, 12, 0, 0));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== monthIndex ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
};

const expandYear = (value) => {
  const year = Number(value);
  if (year >= 100) return year;
  return year >= 70 ? 1900 + year : 2000 + year;
};

const parseDate = (raw) => {
  if (raw === null || raw === undefined) return null;
  const text = String(raw).trim();
  if (!text) return null;

  // ISO: YYYY-MM-DD or YYYY/MM/DD
  let match = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (match) {
    return makeUtcDate(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }

  // DD/MM/YYYY, DD-MM-YYYY, DD.MM.YY
  match = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (match) {
    return makeUtcDate(expandYear(match[3]), Number(match[2]) - 1, Number(match[1]));
  }

  // DD-MMM-YYYY or DD MMM YYYY
  match = text.match(/^(\d{1,2})[-\s]([A-Za-z]{3,})[-\s](\d{2,4})$/);
  if (match) {
    const month = MONTHS[match[2].slice(0, 3).toLowerCase()];
    if (month !== undefined) {
      return makeUtcDate(expandYear(match[3]), month, Number(match[1]));
    }
  }

  // Month name first: MMM DD, YYYY
  match = text.match(/^([A-Za-z]{3,})\s+(\d{1,2}),?\s+(\d{2,4})$/);
  if (match) {
    const month = MONTHS[match[1].slice(0, 3).toLowerCase()];
    if (month !== undefined) {
      return makeUtcDate(expandYear(match[3]), month, Number(match[2]));
    }
  }

  return null;
};

const findColumn = (headers, aliases) => {
  for (const alias of aliases) {
    const index = headers.indexOf(alias);
    if (index !== -1) return index;
  }
  return -1;
};

const detectColumns = (headerRow) => {
  const headers = headerRow.map(normalizeHeader);
  return {
    headers,
    date: findColumn(headers, HEADER_ALIASES.date),
    description: findColumn(headers, HEADER_ALIASES.description),
    debit: findColumn(headers, HEADER_ALIASES.debit),
    credit: findColumn(headers, HEADER_ALIASES.credit),
    amount: findColumn(headers, HEADER_ALIASES.amount),
    type: findColumn(headers, HEADER_ALIASES.type),
    reference: findColumn(headers, HEADER_ALIASES.reference),
    balance: findColumn(headers, HEADER_ALIASES.balance),
  };
};

const normalizeTypeText = (value) => {
  const text = String(value || "").trim().toLowerCase();
  if (["credit", "cr", "deposit", "income", "in", "creditamount"].includes(text)) return "credit";
  if (["debit", "dr", "withdrawal", "expense", "out", "debitamount"].includes(text)) return "debit";
  return "";
};

/**
 * Parse statement CSV text into clean transaction rows.
 * Throws an Error with status = 400 when the file is not usable.
 */
const parseStatementCSV = (text) => {
  if (typeof text !== "string" || !text.trim()) {
    const error = new Error("Statement file is empty.");
    error.status = 400;
    throw error;
  }

  if (text.length > MAX_TEXT_LENGTH) {
    const error = new Error("Statement file must be 5 MB or smaller.");
    error.status = 400;
    throw error;
  }

  const rows = parseCSV(text);

  if (rows.length < 2) {
    const error = new Error("Statement must contain a header row and at least one transaction.");
    error.status = 400;
    throw error;
  }

  const columns = detectColumns(rows[0]);

  if (columns.date === -1) {
    const error = new Error("Statement CSV must contain a Date column.");
    error.status = 400;
    throw error;
  }

  if (columns.description === -1) {
    const error = new Error("Statement CSV must contain a Description or Narration column.");
    error.status = 400;
    throw error;
  }

  const hasSplitAmount = columns.debit !== -1 || columns.credit !== -1;
  if (!hasSplitAmount && columns.amount === -1) {
    const error = new Error("Statement CSV must contain an Amount column, or Debit and Credit columns.");
    error.status = 400;
    throw error;
  }

  if (rows.length - 1 > MAX_ROWS) {
    const error = new Error(`A statement can contain at most ${MAX_ROWS} rows.`);
    error.status = 400;
    throw error;
  }

  const transactions = [];
  const rowErrors = [];

  rows.slice(1).forEach((row, index) => {
    const rowNumber = index + 2;

    const date = parseDate(row[columns.date]);
    if (!date) {
      rowErrors.push(`Row ${rowNumber}: invalid date "${row[columns.date] ?? ""}".`);
      return;
    }

    const description = String(row[columns.description] ?? "").trim().slice(0, 500);
    if (!description) {
      rowErrors.push(`Row ${rowNumber}: missing description.`);
      return;
    }

    let signedAmount = NaN;

    if (hasSplitAmount) {
      const debit = columns.debit !== -1 ? parseAmount(row[columns.debit]) : NaN;
      const credit = columns.credit !== -1 ? parseAmount(row[columns.credit]) : NaN;

      if (Number.isFinite(credit) && Math.abs(credit) > 0) {
        signedAmount = Math.abs(credit);
      } else if (Number.isFinite(debit) && Math.abs(debit) > 0) {
        signedAmount = -Math.abs(debit);
      }
    } else {
      const amount = columns.amount !== -1 ? parseAmount(row[columns.amount]) : NaN;
      if (Number.isFinite(amount) && amount !== 0) {
        const typeText = columns.type !== -1 ? normalizeTypeText(row[columns.type]) : "";
        if (typeText === "credit") signedAmount = -Math.abs(amount);
        else if (typeText === "debit") signedAmount = Math.abs(amount);
        else signedAmount = amount;
      }
    }

    if (!Number.isFinite(signedAmount) || signedAmount === 0) {
      rowErrors.push(`Row ${rowNumber}: invalid or zero amount.`);
      return;
    }

    const rounded = Math.round(Math.abs(signedAmount) * 100) / 100;

    transactions.push({
      date,
      description,
      amount: rounded,
      type: signedAmount > 0 ? "credit" : "debit",
      reference:
        columns.reference !== -1
          ? String(row[columns.reference] ?? "").trim().slice(0, 150)
          : "",
      balance:
        columns.balance !== -1 && Number.isFinite(parseAmount(row[columns.balance]))
          ? parseAmount(row[columns.balance])
          : null,
    });
  });

  if (transactions.length === 0) {
    const error = new Error(
      rowErrors.length
        ? `No valid rows found. ${rowErrors.slice(0, 3).join(" ")}`
        : "No valid transaction rows found."
    );
    error.status = 400;
    throw error;
  }

  const times = transactions.map((item) => item.date.getTime());
  const periodStart = new Date(Math.min(...times));
  const periodEnd = new Date(Math.max(...times));

  return {
    transactions,
    periodStart,
    periodEnd,
    skippedRows: rowErrors.length,
    rowErrors: rowErrors.slice(0, 20),
  };
};

module.exports = {
  parseCSV,
  parseDate,
  parseAmount,
  parseStatementCSV,
  MAX_ROWS,
};
