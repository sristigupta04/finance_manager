"use strict";

// Reconciliation engine: matches imported bank rows against Finora transactions.
// Matching rules mirror the client page:
//   same date, same currency, same signed amount, and similar description.

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const getSignedAmount = (transaction) => {
  const amount = Math.abs(toNumber(transaction?.amount));
  const type = String(
    transaction?.type || transaction?.transactionType || ""
  ).toLowerCase();

  if (["debit", "expense", "withdrawal"].includes(type)) return -amount;
  if (["credit", "income", "deposit"].includes(type)) return amount;
  return toNumber(transaction?.amount);
};

const getCurrency = (transaction, fallback = "INR") =>
  String(transaction?.currency || fallback || "INR").toUpperCase();

const getDateKey = (transaction) => {
  const value =
    transaction?.date || transaction?.transactionDate || transaction?.createdAt;
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 10);

  return date.toISOString().slice(0, 10);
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

const descriptionsMatch = (first, second) => {
  const a = getDescription(first);
  const b = getDescription(second);
  if (!a || !b) return false;
  return a === b || a.includes(b) || b.includes(a);
};

const amountsMatch = (first, second) =>
  Math.abs(getSignedAmount(first) - getSignedAmount(second)) < 0.01;

const toPlain = (value) =>
  typeof value?.toObject === "function" ? value.toObject() : value;

const getKey = (transaction, index, prefix) => {
  const id = transaction?._id ?? transaction?.id;
  return id != null ? String(id) : `${prefix}-${index}`;
};

/**
 * @param {Object} params
 * @param {Array} params.bankTransactions
 * @param {Array} params.appTransactions
 * @param {string} params.currency
 * @param {number} [params.dateWindowDays]
 */
const buildReconciliation = ({
  bankTransactions = [],
  appTransactions = [],
  currency = "INR",
  dateWindowDays = 0,
}) => {
  const bankList = bankTransactions.map(toPlain);
  const appList = appTransactions.map(toPlain);

  const usedKeys = new Set();
  const rows = [];

  const windowMs = Math.max(0, Number(dateWindowDays) || 0) * 24 * 60 * 60 * 1000;
  const dateOf = (transaction) => {
    const key = getDateKey(transaction);
    if (!key) return NaN;
    const time = new Date(`${key}T00:00:00.000Z`).getTime();
    return Number.isNaN(time) ? NaN : time;
  };

  bankList.forEach((bankTransaction, bankIndex) => {
    const bankTime = dateOf(bankTransaction);
    const bankCurrency = getCurrency(bankTransaction, currency);

    let matchIndex = -1;
    let match = null;

    if (!Number.isNaN(bankTime)) {
      for (let index = 0; index < appList.length; index += 1) {
        const appTransaction = appList[index];
        const key = getKey(appTransaction, index, "app");
        if (usedKeys.has(key)) continue;

        if (getCurrency(appTransaction, currency) !== bankCurrency) continue;

        const appTime = dateOf(appTransaction);
        if (Number.isNaN(appTime)) continue;
        if (Math.abs(appTime - bankTime) > windowMs) continue;

        if (!amountsMatch(bankTransaction, appTransaction)) continue;
        if (!descriptionsMatch(bankTransaction, appTransaction)) continue;

        match = appTransaction;
        matchIndex = index;
        break;
      }
    }

    if (match) {
      usedKeys.add(getKey(match, matchIndex, "app"));
    }

    rows.push({
      id: `bank-${getKey(bankTransaction, bankIndex, "bank")}-${bankIndex}`,
      status: match ? "Matched" : "Unmatched",
      bankTransaction: { ...bankTransaction },
      appTransaction: match ? { ...match } : null,
    });
  });

  appList.forEach((appTransaction, index) => {
    const key = getKey(appTransaction, index, "app");
    if (usedKeys.has(key)) return;

    rows.push({
      id: `app-${key}-${index}`,
      status: "Missing in Bank Statement",
      bankTransaction: null,
      appTransaction: { ...appTransaction },
    });
  });

  const matchedCount = rows.filter((row) => row.status === "Matched").length;
  const unmatchedCount = rows.filter((row) => row.status === "Unmatched").length;
  const missingCount = rows.filter(
    (row) => row.status === "Missing in Bank Statement"
  ).length;

  const isClean = unmatchedCount === 0 && missingCount === 0;

  return {
    rows,
    matchedCount,
    unmatchedCount,
    missingCount,
    status: isClean ? "Reconciled" : "Needs Review",
  };
};

const summarizeRows = (rows = []) => {
  const matchedCount = rows.filter((row) => row.status === "Matched").length;
  const unmatchedCount = rows.filter((row) => row.status === "Unmatched").length;
  const missingCount = rows.filter(
    (row) => row.status === "Missing in Bank Statement"
  ).length;

  return {
    matchedCount,
    unmatchedCount,
    missingCount,
    status:
      unmatchedCount === 0 && missingCount === 0 ? "Reconciled" : "Needs Review",
  };
};

module.exports = {
  buildReconciliation,
  summarizeRows,
  getSignedAmount,
  getDateKey,
  getDescription,
};
