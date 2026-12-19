"use strict";

// Live API check for statement + reconciliation endpoints.
// Run the server on PORT 5000 first, then: node tests/live_check.js
// The script removes its own test data at the end.

const BASE = process.env.API_BASE || "http://127.0.0.1:5000/api";

let passed = 0;
let failed = 0;

const check = (name, condition, detail = "") => {
  if (condition) {
    passed += 1;
    console.log(`PASS ${name}`);
  } else {
    failed += 1;
    console.log(`FAIL ${name} ${detail}`);
  }
};

const request = async (method, path, { token, body } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  return { status: response.status, data, headers: response.headers };
};

const main = async () => {
  const suffix = Date.now();
  const userA = { name: "Check User A", email: `check.a.${suffix}@example.com`, password: "StrongPass1!" };
  const userB = { name: "Check User B", email: `check.b.${suffix}@example.com`, password: "StrongPass1!" };

  const regA = await request("POST", "/auth/register", { body: userA });
  const regB = await request("POST", "/auth/register", { body: userB });

  const tokenA = regA.data?.token;
  const tokenB = regB.data?.token;
  const userAId = regA.data?.user?._id || regA.data?.user?.id;
  const userBId = regB.data?.user?._id || regB.data?.user?.id;

  check("register user A", Boolean(tokenA), JSON.stringify(regA.data));
  check("register user B", Boolean(tokenB), JSON.stringify(regB.data));

  if (!tokenA || !tokenB) {
    console.log(`\n${passed} passed, ${failed} failed`);
    process.exit(1);
  }

  // Create an account for A
  const acct = await request("POST", "/bank-accounts", {
    token: tokenA,
    body: {
      accountName: "Primary Savings",
      bankName: "Finora Bank",
      accountType: "Savings",
      openingBalance: 1000,
      currency: "INR",
    },
  });
  const accountId = acct.data?.account?._id || acct.data?.bankAccount?._id || acct.data?.data?._id;
  check("create bank account", acct.status === 201 && Boolean(accountId), JSON.stringify(acct.data));

  const csv = [
    "Date,Narration,Debit,Credit,Reference",
    "01/06/2026,Coffee Shop,250.00,,REF-COFFEE-1",
    "02/06/2026,Salary Credit,,5000.00,REF-SAL-1",
    "03/06/2026,Unknown Debit,999.00,,REF-UNK-1",
  ].join("\n");

  // Upload statement
  const upload = await request("POST", "/bank-statements/upload", {
    token: tokenA,
    body: { accountId, fileName: "june.csv", csvText: csv },
  });
  const statementId = upload.data?.statement?._id;
  check("upload statement parses 3 rows", upload.status === 201 && upload.data?.statement?.transactions?.length === 3, JSON.stringify(upload.data));

  // Duplicate filename blocked
  const dupUpload = await request("POST", "/bank-statements/upload", {
    token: tokenA,
    body: { accountId, fileName: "june.csv", csvText: csv },
  });
  check("duplicate statement filename blocked", dupUpload.status === 409);

  // Duplicate filename different case blocked
  const dupUpload2 = await request("POST", "/bank-statements/upload", {
    token: tokenA,
    body: { accountId, fileName: "JUNE.CSV", csvText: csv },
  });
  check("duplicate statement filename case-insensitive", dupUpload2.status === 409);

  // Invalid CSV rejected
  const badCsv = await request("POST", "/bank-statements/upload", {
    token: tokenA,
    body: { accountId, fileName: "bad.csv", csvText: "Foo,Bar\n1,2" },
  });
  check("invalid CSV rejected with 400", badCsv.status === 400);

  // User B cannot see A's statements
  const listB = await request("GET", "/bank-statements", { token: tokenB });
  check("user B statement list is empty", listB.status === 200 && (listB.data?.statements || []).length === 0);
  const getB = await request("GET", `/bank-statements/${statementId}`, { token: tokenB });
  check("user B cannot read user A statement", getB.status === 404);
  const delB = await request("DELETE", `/bank-statements/${statementId}`, { token: tokenB });
  check("user B cannot delete user A statement", delB.status === 404);

  // List A
  const listA = await request("GET", "/bank-statements", { token: tokenA });
  check("user A lists statement", listA.status === 200 && listA.data.statements.length === 1);

  // Upload a second copy of the same rows, then import its rows (3 new bank transactions)
  const stmt2 = await request("POST", "/bank-statements/upload", {
    token: tokenA,
    body: { accountId, fileName: "june-copy.csv", csvText: csv },
  });
  const stmt2Id = stmt2.data?.statement?._id;
  const stmt2Rows = (stmt2.data?.statement?.transactions || []).map((row) => ({
    date: row.date,
    description: row.description,
    amount: row.amount,
    type: row.type,
    reference: row.reference,
  }));
  const importedFromStmt = await request("POST", "/bank-statements/import", {
    token: tokenA,
    body: { accountId, statementId: stmt2Id, transactions: stmt2Rows },
  });
  check("import from statement creates 3 bank transactions", importedFromStmt.status === 201 && importedFromStmt.data.importedCount === 3, JSON.stringify(importedFromStmt.data));

  // Upload a third copy and import the same rows again: import keys block duplicates
  const stmt3 = await request("POST", "/bank-statements/upload", {
    token: tokenA,
    body: { accountId, fileName: "june-copy-2.csv", csvText: csv },
  });
  const stmt3Id = stmt3.data?.statement?._id;
  const importedAgain = await request("POST", "/bank-statements/import", {
    token: tokenA,
    body: { accountId, statementId: stmt3Id, transactions: stmt2Rows },
  });
  check("re-import skips duplicate rows", importedAgain.status === 201 && importedAgain.data.importedCount === 0 && importedAgain.data.skippedDuplicates === 3, JSON.stringify(importedAgain.data));

  // Check account balance after import (opening 1000 - 250 + 5000 - 999 = 4751)
  const acctAfter = await request("GET", `/bank-accounts/${accountId}`, { token: tokenA });
  const balance = acctAfter.data?.bankAccount?.currentBalance ?? acctAfter.data?.account?.currentBalance;
  check("balance updated atomically after import (4751)", Number(balance) === 4751, `balance=${balance}`);

  // Add app transactions to match
  const appTx1 = await request("POST", "/transactions", {
    token: tokenA,
    body: { title: "Coffee Shop", amount: 250, type: "expense", category: "Food", date: "2026-06-01" },
  });
  const appTx2 = await request("POST", "/transactions", {
    token: tokenA,
    body: { title: "Salary Credit", amount: 5000, type: "income", category: "Salary", date: "2026-06-02" },
  });
  check("create app transactions", appTx1.status === 201 && appTx2.status === 201, JSON.stringify(appTx1.data));

  // Reconcile by statement (statement "june.csv" has 3 rows: coffee, salary, unknown debit)
  const reconcile = await request("POST", `/bank-statements/${statementId}/reconcile`, { token: tokenA, body: {} });
  const rec = reconcile.data?.reconciliation;
  check(
    "statement reconcile: 2 matched, 1 unmatched",
    reconcile.status === 201 && rec?.matchedCount === 2 && rec?.unmatchedCount === 1 && rec?.missingCount === 0,
    JSON.stringify({ m: rec?.matchedCount, u: rec?.unmatchedCount, miss: rec?.missingCount })
  );
  check("statement reconcile status Needs Review", rec?.status === "Needs Review");

  const stmtRec = await request("GET", `/bank-statements/${statementId}/reconciliation`, { token: tokenA });
  check("get statement reconciliation", stmtRec.status === 200 && stmtRec.data?.reconciliation?._id === rec?._id);

  // Start reconciliation from account transactions
  const start = await request("POST", "/reconciliation/start", { token: tokenA, body: { accountId } });
  const startRec = start.data?.reconciliation;
  check("start reconciliation", start.status === 201 && Boolean(startRec?._id), JSON.stringify(start.data));

  const recListA = await request("GET", "/reconciliation", { token: tokenA });
  check("list reconciliations", recListA.status === 200 && recListA.data.reconciliations.length >= 2);

  const recB = await request("GET", `/reconciliation/${rec._id}`, { token: tokenB });
  check("user B cannot read user A reconciliation", recB.status === 404);

  const summary = await request("GET", "/reconciliation/summary", { token: tokenA });
  check("reconciliation summary", summary.status === 200 && summary.data?.summary?.totalReports >= 2);

  const unmatched = await request("GET", `/reconciliation/unmatched?accountId=${accountId}`, { token: tokenA });
  check("unmatched bank transactions endpoint", unmatched.status === 200 && Array.isArray(unmatched.data.transactions));

  // Matches endpoint
  const matches = await request("GET", `/reconciliation/${rec._id}/matches`, { token: tokenA });
  check("matches endpoint returns matched rows", matches.status === 200 && matches.data.matches.length === 2);

  // Complete blocked while unmatched rows remain
  const completeBlocked = await request("POST", `/reconciliation/${rec._id}/complete`, { token: tokenA, body: {} });
  check("complete blocked when rows need review", completeBlocked.status === 400);

  // Manual match: find unmatched bank tx and an unmatched app tx
  const unmatchedBank = (unmatched.data.transactions || []).find((tx) => String(tx.description).includes("Unknown"));
  const appTx3 = await request("POST", "/transactions", {
    token: tokenA,
    body: { title: "Unknown Debit", amount: 999, type: "expense", category: "Other", date: "2026-06-03" },
  });
  const appTx3Id = appTx3.data?.transaction?._id || appTx3.data?._id;
  check("create app tx for manual match", Boolean(unmatchedBank && appTx3Id), JSON.stringify(appTx3.data));

  let matchResponse;
  if (unmatchedBank && appTx3Id) {
    // This reconciliation was started from account transactions, which include the unknown debit row.
    const startRecId = startRec?._id;
    const startDetail = await request("GET", `/reconciliation/${startRecId}`, { token: tokenA });
    const rows = startDetail.data?.reconciliation?.rows || [];
    const unmatchedRow = rows.find((row) => row.status === "Unmatched" && row.bankTransaction);
    const missingRow = rows.find((row) => row.status === "Missing in Bank Statement" && row.appTransaction);
    const bankTxId = unmatchedRow?.bankTransaction?._id;
    const appId = appTx3Id;

    if (bankTxId && appId) {
      matchResponse = await request("POST", "/reconciliation/match", {
        token: tokenA,
        body: { reconciliationId: startRecId, bankTransactionId: bankTxId, appTransactionId: appId },
      });
      check("manual match succeeds", matchResponse.status === 200 && Boolean(matchResponse.data?.reconciliation), JSON.stringify(matchResponse.data));
    } else {
      check("manual match succeeds", false, `bankTxId=${bankTxId} appId=${appId}`);
    }
  }

  // Unmatch using reconciliationId:bankTransactionId and complete when clean
  if (matchResponse?.data?.reconciliation) {
    const mRec = matchResponse.data.reconciliation;
    const matchedRow = (mRec.rows || []).find((row) => row.status === "Matched" && row.bankTransaction && String(row.bankTransaction.description || "").includes("Unknown"));
    const bankId = matchedRow?.bankTransaction?._id;

    if (bankId) {
      const unmatch = await request(
        "PATCH",
        `/reconciliation/matches/${encodeURIComponent(`${mRec._id}:${bankId}`)}/unmatch`,
        { token: tokenA }
      );
      check("unmatch succeeds", unmatch.status === 200 && unmatch.data?.reconciliation, JSON.stringify(unmatch.data));
    } else {
      check("unmatch succeeds", false, `matched row not found in ${JSON.stringify((mRec.rows || []).map((row) => ({ status: row.status, desc: row.bankTransaction?.description })))}`);
    }
  }

  // Delete reconciliation
  const delRec = await request("DELETE", `/reconciliation/${rec._id}`, { token: tokenA });
  check("delete reconciliation", delRec.status === 200);

  // Statement transactions endpoint
  const stmtTx = await request("GET", `/bank-statements/${statementId}/transactions`, { token: tokenA });
  check("statement transactions endpoint", stmtTx.status === 200 && stmtTx.data.transactions.length === 3);

  // Reports and exports
  const report = await request("GET", "/report", { token: tokenA });
  check("report summary returns income/expense", report.status === 200 && report.data?.report?.totalIncome === 5000 && report.data?.report?.totalExpense === 1249, JSON.stringify(report.data));

  const csvExport = await request("GET", "/report/export/csv", { token: tokenA });
  check("CSV export returns CSV", csvExport.status === 200 && String(csvExport.headers.get("content-type")).includes("text/csv") && String(csvExport.data).includes("Coffee Shop"));

  const pdfExport = await request("GET", "/report/export/pdf", { token: tokenA });
  check("PDF export returns PDF", pdfExport.status === 200 && String(pdfExport.headers.get("content-type")).includes("application/pdf"));

  // Rate limit headers present
  check("rate limit headers present", csvExport.headers.get("ratelimit-limit") !== null);

  // Delete statement (transactions kept)
  const beforeDeleteCount = (await request("GET", `/bank-transactions?accountId=${accountId}`, { token: tokenA })).data?.transactions?.length || 0;
  const delStmt = await request("DELETE", `/bank-statements/${statementId}`, { token: tokenA });
  const afterDeleteCount = (await request("GET", `/bank-transactions?accountId=${accountId}`, { token: tokenA })).data?.transactions?.length || 0;
  check("delete statement keeps bank transactions", delStmt.status === 200 && beforeDeleteCount === afterDeleteCount && afterDeleteCount === 3, `${beforeDeleteCount} vs ${afterDeleteCount}`);

  // Cleanup: delete created entities + test users directly in DB
  const mongoose = require("mongoose");
  require("dotenv").config();
  await mongoose.connect(process.env.MONGO_URL);
  const db = mongoose.connection.db;
  const users = [userAId, userBId].filter(Boolean).map((id) => new mongoose.Types.ObjectId(id));
  const collections = ["bankaccounts", "banktransactions", "bankstatements", "reconciliations", "transactions", "categories", "budgets", "savinggoals", "notifications", "recurringtransactions"];
  for (const name of collections) {
    try {
      await db.collection(name).deleteMany({ user: { $in: users } });
    } catch {
      // Collection may not exist.
    }
  }
  await db.collection("users").deleteMany({ _id: { $in: users } });
  await mongoose.disconnect();

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
};

main().catch((error) => {
  console.error("Live check crashed:", error);
  process.exit(1);
});
