"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { parseStatementCSV, parseDate, parseAmount } = require("../utlils/statementParser");

test("parseDate supports common bank date formats", () => {
  assert.equal(parseDate("2026-01-15").toISOString().slice(0, 10), "2026-01-15");
  assert.equal(parseDate("15/01/2026").toISOString().slice(0, 10), "2026-01-15");
  assert.equal(parseDate("15-01-26").toISOString().slice(0, 10), "2026-01-15");
  assert.equal(parseDate("15-Jan-2026").toISOString().slice(0, 10), "2026-01-15");
  assert.equal(parseDate("not a date"), null);
  assert.equal(parseDate("31/02/2026"), null);
});

test("parseAmount handles symbols, commas, brackets and trailing minus", () => {
  assert.equal(parseAmount("1,234.50"), 1234.5);
  assert.equal(parseAmount("₹ 2,000"), 2000);
  assert.equal(parseAmount("(500.25)"), -500.25);
  assert.equal(parseAmount("750-"), -750);
  assert.ok(Number.isNaN(parseAmount("abc")));
  assert.ok(Number.isNaN(parseAmount("12.345")));
});

test("parseStatementCSV parses debit and credit columns", () => {
  const csv = [
    "Date,Narration,Debit,Credit,Reference",
    "01/04/2026,Salary Credit,,50000.00,SAL001",
    "02/04/2026,Grocery Store,1200.50,,TXN002",
  ].join("\n");

  const result = parseStatementCSV(csv);

  assert.equal(result.transactions.length, 2);
  assert.equal(result.transactions[0].type, "credit");
  assert.equal(result.transactions[0].amount, 50000);
  assert.equal(result.transactions[0].description, "Salary Credit");
  assert.equal(result.transactions[1].type, "debit");
  assert.equal(result.transactions[1].amount, 1200.5);
  assert.equal(result.periodStart.toISOString().slice(0, 10), "2026-04-01");
  assert.equal(result.periodEnd.toISOString().slice(0, 10), "2026-04-02");
});

test("parseStatementCSV parses signed amount column and quoted commas", () => {
  const csv = [
    "Transaction Date,Details,Amount,Type,Ref No",
    "2026-05-01,\"Payment, UPI\",-250.75,,\"A,B\"",
    "2026-05-02,Refund,100,,R2",
  ].join("\n");

  const result = parseStatementCSV(csv);

  assert.equal(result.transactions.length, 2);
  assert.equal(result.transactions[0].type, "debit");
  assert.equal(result.transactions[0].amount, 250.75);
  assert.equal(result.transactions[0].description, "Payment, UPI");
  assert.equal(result.transactions[0].reference, "A,B");
  assert.equal(result.transactions[1].type, "credit");
  assert.equal(result.transactions[1].amount, 100);
});

test("parseStatementCSV rejects unusable files", () => {
  assert.throws(() => parseStatementCSV(""), /empty/i);
  assert.throws(() => parseStatementCSV("Foo,Bar\n1,2"), /Date/i);
  assert.throws(
    () => parseStatementCSV("Date,Description,Amount\nnot-a-date,Test,100"),
    /No valid rows/i
  );
});
