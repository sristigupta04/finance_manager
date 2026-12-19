"use strict";

const mongoose = require("mongoose");
const BankAccount = require("../models/BankAccount");
const BankTransaction = require("../models/BankTransaction");
const BankStatement = require("../models/BankStatement");
const Reconciliation = require("../models/Reconciliation");
const Transaction = require("../models/Transaction");
const { roundMoney, getUserId, isValidObjectId } = require("../utlils/money");
const { parseStatementCSV, MAX_ROWS } = require("../utlils/statementParser");
const { buildReconciliation } = require("../utlils/reconciliationEngine");

const requireUser = (req, res) => {
  const userId = getUserId(req);
  if (!userId) {
    res.status(401).json({
      success: false,
      message: "Invalid user session. Please log in again.",
    });
    return null;
  }
  return userId;
};

const dateKey = (date) => {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
};

const buildImportKey = ({ accountId, date, type, amount, reference }) => {
  if (!reference || !String(reference).trim()) return undefined;
  return [
    String(accountId),
    dateKey(date),
    type,
    roundMoney(amount).toFixed(2),
    String(reference).trim().toLowerCase(),
  ].join("|");
};

// GET /api/bank-statements
const getBankStatements = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    const filter = { user: userId };
    if (req.query.accountId) {
      if (!isValidObjectId(String(req.query.accountId))) {
        return res.status(400).json({ success: false, message: "Invalid account ID." });
      }
      filter.accountId = String(req.query.accountId);
    }

    const statements = await BankStatement.find(filter)
      .sort({ uploadedAt: -1, createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: statements.length,
      statements,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/bank-statements/:id
const getBankStatementById = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid statement ID." });
    }

    const statement = await BankStatement.findOne({ _id: req.params.id, user: userId }).lean();
    if (!statement) {
      return res.status(404).json({ success: false, message: "Statement not found." });
    }

    return res.status(200).json({ success: true, statement });
  } catch (error) {
    next(error);
  }
};

// POST /api/bank-statements/upload
// Parses a CSV statement and stores its rows. It does not create bank transactions.
const uploadBankStatement = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    const { accountId, fileName, csvText, statementDate, notes } = req.body || {};

    if (!isValidObjectId(String(accountId || ""))) {
      return res.status(400).json({ success: false, message: "Valid account ID is required." });
    }

    const account = await BankAccount.findOne({ _id: accountId, user: userId });
    if (!account) {
      return res.status(404).json({ success: false, message: "Bank account not found." });
    }

    const cleanFileName = String(fileName || "").trim().slice(0, 200);
    if (!cleanFileName) {
      return res.status(400).json({ success: false, message: "File name is required." });
    }
    const cleanFileNameKey = cleanFileName.toLowerCase();

    const parsed = parseStatementCSV(csvText);
    const currency = account.currency || "INR";

    let parsedDate = new Date();
    if (statementDate) {
      const candidate = new Date(statementDate);
      if (Number.isNaN(candidate.getTime())) {
        return res.status(400).json({ success: false, message: "Invalid statement date." });
      }
      parsedDate = candidate;
    }

    const transactions = parsed.transactions.map((row) => ({
      ...row,
      currency,
    }));

    let statement;
    try {
      statement = await BankStatement.create({
        user: userId,
        accountId: account._id,
        accountName: account.accountName || account.bankName || "Bank account",
        fileName: cleanFileName,
        fileNameKey: cleanFileNameKey,
        fileSize: Buffer.byteLength(String(csvText), "utf8"),
        statementDate: parsedDate,
        periodStart: parsed.periodStart,
        periodEnd: parsed.periodEnd,
        currency,
        status: "Imported",
        transactionCount: transactions.length,
        importedTransactions: 0,
        skippedDuplicates: parsed.skippedRows || 0,
        notes: String(notes || "").trim().slice(0, 1000),
        transactions,
        uploadedAt: new Date(),
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          success: false,
          message: "A statement with this filename has already been imported for this account.",
        });
      }
      throw error;
    }

    return res.status(201).json({
      success: true,
      message: `Statement parsed. ${transactions.length} rows found.`,
      statement,
    });
  } catch (error) {
    if (error.status === 400) {
      return res.status(400).json({ success: false, message: error.message });
    }
    next(error);
  }
};

// POST /api/bank-statements/import
// Imports statement rows as bank transactions. Duplicates are skipped and balances
// are updated atomically after each transaction is written.
const importBankTransactions = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    const {
      accountId,
      fileName,
      statementId: providedStatementId,
      notes,
      statementDate,
      transactions,
    } = req.body || {};

    if (!isValidObjectId(String(accountId || ""))) {
      return res.status(400).json({ success: false, message: "Valid account ID is required." });
    }

    const account = await BankAccount.findOne({ _id: accountId, user: userId });
    if (!account) {
      return res.status(404).json({ success: false, message: "Bank account not found." });
    }

    if (account.status !== "Active") {
      return res.status(400).json({
        success: false,
        message: "Transactions can only be added to active accounts.",
      });
    }

    if (!Array.isArray(transactions) || transactions.length === 0) {
      return res.status(400).json({ success: false, message: "At least one transaction is required." });
    }

    if (transactions.length > MAX_ROWS) {
      return res.status(400).json({
        success: false,
        message: `A statement can contain at most ${MAX_ROWS} rows.`,
      });
    }

    let statement = null;

    if (providedStatementId) {
      if (!isValidObjectId(String(providedStatementId))) {
        return res.status(400).json({ success: false, message: "Invalid statement ID." });
      }
      statement = await BankStatement.findOne({ _id: providedStatementId, user: userId });
      if (!statement) {
        return res.status(404).json({ success: false, message: "Statement not found." });
      }
      if (String(statement.accountId) !== String(account._id)) {
        return res.status(400).json({ success: false, message: "Statement does not belong to this account." });
      }
      if (statement.status === "Reconciled") {
        return res.status(400).json({ success: false, message: "This statement is already reconciled." });
      }
    } else if (fileName) {
      const cleanFileName = String(fileName).trim().slice(0, 200);
      const cleanFileNameKey = cleanFileName.toLowerCase();
      const duplicate = await BankStatement.findOne({
        user: userId,
        accountId: account._id,
        fileNameKey: cleanFileNameKey,
      });
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "A statement with this filename has already been imported for this account.",
        });
      }

      const currency = account.currency || "INR";
      const rows = transactions
        .map((tx) => {
          const amount = roundMoney(tx.amount);
          const date = new Date(tx.date);
          if (
            !Number.isFinite(amount) || amount <= 0 ||
            Number.isNaN(date.getTime()) ||
            !["credit", "debit"].includes(tx.type) ||
            !String(tx.description || "").trim()
          ) {
            return null;
          }
          return {
            date,
            description: String(tx.description).trim().slice(0, 500),
            amount,
            type: tx.type,
            reference: String(tx.reference || "").trim().slice(0, 150),
            balance: null,
            currency,
          };
        })
        .filter(Boolean);

      if (rows.length === 0) {
        return res.status(400).json({ success: false, message: "No valid transaction rows found." });
      }

      const times = rows.map((row) => row.date.getTime());
      let parsedDate = new Date();
      if (statementDate && !Number.isNaN(new Date(statementDate).getTime())) {
        parsedDate = new Date(statementDate);
      }

      try {
        statement = await BankStatement.create({
          user: userId,
          accountId: account._id,
          accountName: account.accountName || account.bankName || "Bank account",
          fileName: cleanFileName,
          fileNameKey: cleanFileNameKey,
          statementDate: parsedDate,
          periodStart: new Date(Math.min(...times)),
          periodEnd: new Date(Math.max(...times)),
          currency,
          status: "Imported",
          transactionCount: rows.length,
          importedTransactions: 0,
          notes: String(notes || "").trim().slice(0, 1000),
          transactions: rows,
          uploadedAt: new Date(),
        });
      } catch (error) {
        if (error.code === 11000) {
          return res.status(409).json({
            success: false,
            message: "A statement with this filename has already been imported for this account.",
          });
        }
        throw error;
      }
    }

    let importedCount = 0;
    let skippedDuplicates = 0;
    let failedRow = null;
    let balanceDelta = 0;

    for (let index = 0; index < transactions.length; index += 1) {
      const tx = transactions[index] || {};
      const date = new Date(tx.date);
      const amount = roundMoney(tx.amount);
      const type = tx.type;
      const description = String(tx.description || "").trim().slice(0, 500);
      const reference = String(tx.reference || "").trim().slice(0, 150);

      if (
        Number.isNaN(date.getTime()) ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !["credit", "debit"].includes(type) ||
        !description
      ) {
        failedRow = { index, message: "Invalid row data." };
        break;
      }

      const importKey = buildImportKey({
        accountId: account._id,
        date,
        type,
        amount,
        reference,
      });

      if (importKey) {
        const existing = await BankTransaction.findOne({ user: userId, importKey }).select("_id");
        if (existing) {
          skippedDuplicates += 1;
          continue;
        }
      }

      try {
        await BankTransaction.create({
          user: userId,
          accountId: account._id,
          accountName: account.accountName || account.bankName || "",
          date,
          description,
          amount,
          type,
          category: String(tx.category || "Bank Statement").trim().slice(0, 80),
          currency: account.currency || "INR",
          reference,
          source: "statement_import",
          statementId: statement ? String(statement._id) : "",
          status: "Completed",
          importKey,
        });
      } catch (error) {
        if (error.code === 11000) {
          skippedDuplicates += 1;
          continue;
        }
        failedRow = { index, message: error.message };
        break;
      }

      importedCount += 1;
      balanceDelta += type === "credit" ? amount : -amount;
    }

    if (balanceDelta !== 0) {
      await BankAccount.updateOne(
        { _id: account._id, user: userId },
        { $inc: { currentBalance: roundMoney(balanceDelta) } }
      );
    }

    if (statement) {
      const updates = {
        importedTransactions: (statement.importedTransactions || 0) + importedCount,
        skippedDuplicates: (statement.skippedDuplicates || 0) + skippedDuplicates,
        status: failedRow ? "Partially Imported" : "Imported",
      };
      statement = await BankStatement.findOneAndUpdate(
        { _id: statement._id, user: userId },
        { $set: updates },
        { new: true }
      );
    }

    return res.status(failedRow ? 207 : 201).json({
      success: !failedRow,
      message: failedRow
        ? `${importedCount} transactions imported, stopped at row ${failedRow.index + 2}: ${failedRow.message}`
        : `${importedCount} transactions imported${skippedDuplicates ? `, ${skippedDuplicates} duplicates skipped` : ""}.`,
      importedCount,
      skippedDuplicates,
      failedRow,
      statement,
    });
  } catch (error) {
    if (error.status === 400) {
      return res.status(400).json({ success: false, message: error.message });
    }
    next(error);
  }
};

// GET /api/bank-statements/:id/transactions
const getStatementTransactions = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid statement ID." });
    }

    const statement = await BankStatement.findOne({ _id: req.params.id, user: userId }).lean();
    if (!statement) {
      return res.status(404).json({ success: false, message: "Statement not found." });
    }

    return res.status(200).json({
      success: true,
      count: (statement.transactions || []).length,
      transactions: statement.transactions || [],
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/bank-statements/:id/reconcile
const reconcileStatement = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid statement ID." });
    }

    const statement = await BankStatement.findOne({ _id: req.params.id, user: userId });
    if (!statement) {
      return res.status(404).json({ success: false, message: "Statement not found." });
    }

    if (!statement.transactions || statement.transactions.length === 0) {
      return res.status(400).json({ success: false, message: "This statement has no rows to reconcile." });
    }

    const account = await BankAccount.findOne({ _id: statement.accountId, user: userId }).lean();
    if (!account) {
      return res.status(404).json({ success: false, message: "Bank account not found." });
    }

    const appTransactions = await Transaction.find({
      user: userId,
      $or: [{ accountId: account._id }, { accountId: null }],
    })
      .sort({ date: 1 })
      .lean();

    const bankRows = statement.transactions.map((row, index) => ({
      id: `statement-row-${index}`,
      date: row.date,
      description: row.description,
      amount: row.amount,
      type: row.type,
      reference: row.reference,
      currency: row.currency || statement.currency || account.currency || "INR",
    }));

    const result = buildReconciliation({
      bankTransactions: bankRows,
      appTransactions,
      currency: statement.currency || account.currency || "INR",
      dateWindowDays: Number(req.body?.dateWindowDays) || 0,
    });

    const reconciliation = await Reconciliation.create({
      user: userId,
      accountId: account._id,
      statementId: statement._id,
      accountName: statement.accountName || account.accountName || "Bank account",
      currency: statement.currency || account.currency || "INR",
      status: result.status,
      matchedCount: result.matchedCount,
      unmatchedCount: result.unmatchedCount,
      missingCount: result.missingCount,
      rows: result.rows,
      createdAt: new Date(),
      savedAt: new Date(),
    });

    if (result.status === "Reconciled") {
      statement.status = "Reconciled";
      await statement.save();
    }

    return res.status(201).json({
      success: true,
      message:
        result.status === "Reconciled"
          ? "Statement reconciled. All rows matched."
          : `Reconciliation saved. ${result.unmatchedCount} unmatched and ${result.missingCount} missing rows need review.`,
      reconciliation,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/bank-statements/:id/reconciliation
const getStatementReconciliation = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid statement ID." });
    }

    const statement = await BankStatement.findOne({ _id: req.params.id, user: userId }).select("_id");
    if (!statement) {
      return res.status(404).json({ success: false, message: "Statement not found." });
    }

    const reconciliation = await Reconciliation.findOne({
      user: userId,
      statementId: statement._id,
    })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      reconciliation: reconciliation || null,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/bank-statements/:id
// Removes the statement record only. Imported bank transactions stay.
const deleteBankStatement = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid statement ID." });
    }

    const deleted = await BankStatement.findOneAndDelete({
      _id: req.params.id,
      user: userId,
    });

    if (!deleted) {
      return res.status(404).json({ success: false, message: "Statement not found." });
    }

    await Reconciliation.deleteMany({ user: userId, statementId: deleted._id });

    return res.status(200).json({
      success: true,
      message: "Statement removed. Imported bank transactions were kept.",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getBankStatements,
  getBankStatementById,
  uploadBankStatement,
  importBankTransactions,
  getStatementTransactions,
  reconcileStatement,
  getStatementReconciliation,
  deleteBankStatement,
};
