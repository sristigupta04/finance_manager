"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { buildReconciliation } = require("../utlils/reconciliationEngine");

const bank = (id, date, description, amount, type) => ({
  _id: id,
  date: new Date(`${date}T12:00:00.000Z`),
  description,
  amount,
  type,
  currency: "INR",
});

const app = (id, date, title, amount, type) => ({
  _id: id,
  date: new Date(`${date}T12:00:00.000Z`),
  title,
  amount,
  type,
  currency: "INR",
});

test("matches equal date, amount, type and description", () => {
  const result = buildReconciliation({
    bankTransactions: [bank("b1", "2026-06-01", "Coffee Shop", 250, "debit")],
    appTransactions: [app("a1", "2026-06-01", "Coffee Shop", 250, "expense")],
    currency: "INR",
  });

  assert.equal(result.matchedCount, 1);
  assert.equal(result.unmatchedCount, 0);
  assert.equal(result.missingCount, 0);
  assert.equal(result.status, "Reconciled");
});

test("does not match different amounts or opposite directions", () => {
  const result = buildReconciliation({
    bankTransactions: [
      bank("b1", "2026-06-01", "Coffee Shop", 250, "debit"),
      bank("b2", "2026-06-02", "Salary", 5000, "credit"),
    ],
    appTransactions: [
      app("a1", "2026-06-01", "Coffee Shop", 260, "expense"),
      app("a2", "2026-06-02", "Salary", 5000, "expense"),
      app("a3", "2026-06-03", "Rent", 1000, "expense"),
    ],
    currency: "INR",
  });

  assert.equal(result.matchedCount, 0);
  assert.equal(result.unmatchedCount, 2);
  assert.equal(result.missingCount, 3);
  assert.equal(result.status, "Needs Review");
});

test("does not reuse one app transaction for two bank rows", () => {
  const result = buildReconciliation({
    bankTransactions: [
      bank("b1", "2026-06-01", "Coffee Shop", 250, "debit"),
      bank("b2", "2026-06-01", "Coffee Shop", 250, "debit"),
    ],
    appTransactions: [app("a1", "2026-06-01", "Coffee Shop", 250, "expense")],
    currency: "INR",
  });

  assert.equal(result.matchedCount, 1);
  assert.equal(result.unmatchedCount, 1);
  assert.equal(result.missingCount, 0);
  assert.equal(result.rows.filter((row) => row.status === "Unmatched").length, 1);
});

test("requires description similarity and same currency", () => {
  const result = buildReconciliation({
    bankTransactions: [
      { ...bank("b1", "2026-06-01", "Electricity Bill", 900, "debit") },
    ],
    appTransactions: [
      { ...app("a1", "2026-06-01", "Movie Tickets", 900, "expense") },
      { ...app("a2", "2026-06-01", "Electricity Bill", 900, "expense"), currency: "USD" },
    ],
    currency: "INR",
  });

  assert.equal(result.matchedCount, 0);
  assert.equal(result.unmatchedCount, 1);
  assert.equal(result.missingCount, 2);
});
