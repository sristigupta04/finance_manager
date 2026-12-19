"use strict";

const BankAccount = require("../models/BankAccount");
const BankTransaction = require("../models/BankTransaction");
const BankStatement = require("../models/BankStatement");
const Reconciliation = require("../models/Reconciliation");
const Transaction = require("../models/Transaction");
const { getUserId, isValidObjectId } = require("../utlils/money");
const { buildReconciliation, summarizeRows } = require("../utlils/reconciliationEngine");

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

const formatReconciliation = (doc) => {
  const item = typeof doc?.toObject === "function" ? doc.toObject() : doc;
  if (!item) return item;
  return {
    ...item,
    id: String(item._id),
  };
};

// GET /api/reconciliation
const getReconciliations = async (req, res, next) => {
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

    if (req.query.statementId) {
      if (!isValidObjectId(String(req.query.statementId))) {
        return res.status(400).json({ success: false, message: "Invalid statement ID." });
      }
      filter.statementId = String(req.query.statementId);
    }

    if (req.query.status) filter.status = String(req.query.status);

    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));

    const reconciliations = await Reconciliation.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return res.status(200).json({
      success: true,
      count: reconciliations.length,
      reconciliations: reconciliations.map(formatReconciliation),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/reconciliation/summary
const getReconciliationSummary = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    const match = { user: new (require("mongoose").Types.ObjectId)(userId) };

    if (req.query.accountId) {
      if (!isValidObjectId(String(req.query.accountId))) {
        return res.status(400).json({ success: false, message: "Invalid account ID." });
      }
      match.accountId = new (require("mongoose").Types.ObjectId)(String(req.query.accountId));
    }

    const [result] = await Reconciliation.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalReports: { $sum: 1 },
          matched: { $sum: "$matchedCount" },
          unmatched: { $sum: "$unmatchedCount" },
          missing: { $sum: "$missingCount" },
          reconciledReports: {
            $sum: { $cond: [{ $eq: ["$status", "Reconciled"] }, 1, 0] },
          },
          reviewReports: {
            $sum: { $cond: [{ $eq: ["$status", "Needs Review"] }, 1, 0] },
          },
        },
      },
    ]);

    return res.status(200).json({
      success: true,
      summary: {
        totalReports: result?.totalReports || 0,
        reconciledReports: result?.reconciledReports || 0,
        reviewReports: result?.reviewReports || 0,
        matched: result?.matched || 0,
        unmatched: result?.unmatched || 0,
        missing: result?.missing || 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/reconciliation/unmatched
const getUnmatchedBankTransactions = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    const filter = {
      user: userId,
      matchStatus: { $ne: "matched" },
    };

    if (req.query.accountId) {
      if (!isValidObjectId(String(req.query.accountId))) {
        return res.status(400).json({ success: false, message: "Invalid account ID." });
      }
      filter.accountId = String(req.query.accountId);
    }

    const transactions = await BankTransaction.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .limit(500)
      .lean();

    return res.status(200).json({
      success: true,
      count: transactions.length,
      transactions,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/reconciliation/start
const startReconciliation = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    const { accountId, statementId, dateWindowDays } = req.body || {};

    if (!isValidObjectId(String(accountId || ""))) {
      return res.status(400).json({ success: false, message: "Valid account ID is required." });
    }

    const account = await BankAccount.findOne({ _id: accountId, user: userId }).lean();
    if (!account) {
      return res.status(404).json({ success: false, message: "Bank account not found." });
    }

    const currency = account.currency || "INR";
    let statement = null;
    let bankRows = [];

    if (statementId) {
      if (!isValidObjectId(String(statementId))) {
        return res.status(400).json({ success: false, message: "Invalid statement ID." });
      }

      statement = await BankStatement.findOne({ _id: statementId, user: userId }).lean();

      if (!statement) {
        return res.status(404).json({ success: false, message: "Statement not found." });
      }

      if (String(statement.accountId) !== String(account._id)) {
        return res.status(400).json({
          success: false,
          message: "Selected statement does not belong to this account.",
        });
      }

      bankRows = (statement.transactions || []).map((row, index) => ({
        id: `statement-row-${index}`,
        date: row.date,
        description: row.description,
        amount: row.amount,
        type: row.type,
        reference: row.reference,
        currency: row.currency || statement.currency || currency,
      }));
    } else {
      bankRows = await BankTransaction.find({ user: userId, accountId: account._id })
        .sort({ date: 1 })
        .lean();
    }

    if (bankRows.length === 0) {
      return res.status(400).json({
        success: false,
        message:
          "No bank transactions found. Import a statement or select another account.",
      });
    }

    const appTransactions = await Transaction.find({
      user: userId,
      $or: [{ accountId: account._id }, { accountId: null }],
    })
      .sort({ date: 1 })
      .lean();

    if (appTransactions.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No app transactions are available to compare for this account.",
      });
    }

    const result = buildReconciliation({
      bankTransactions: bankRows,
      appTransactions,
      currency,
      dateWindowDays: Number(dateWindowDays) || 0,
    });

    const reconciliation = await Reconciliation.create({
      user: userId,
      accountId: account._id,
      statementId: statement ? statement._id : null,
      accountName: account.accountName || account.bankName || "Bank account",
      currency,
      status: result.status,
      matchedCount: result.matchedCount,
      unmatchedCount: result.unmatchedCount,
      missingCount: result.missingCount,
      rows: result.rows,
      createdAt: new Date(),
      savedAt: new Date(),
    });

    if (statement && result.status === "Reconciled") {
      await BankStatement.updateOne(
        { _id: statement._id, user: userId },
        { $set: { status: "Reconciled" } }
      );
    }

    return res.status(201).json({
      success: true,
      message:
        result.status === "Reconciled"
          ? "Reconciliation complete. All rows matched."
          : `Reconciliation saved. ${result.unmatchedCount} unmatched and ${result.missingCount} missing rows need review.`,
      reconciliation: formatReconciliation(reconciliation),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/reconciliation/:id
const getReconciliationById = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid reconciliation ID." });
    }

    const reconciliation = await Reconciliation.findOne({
      _id: req.params.id,
      user: userId,
    }).lean();

    if (!reconciliation) {
      return res.status(404).json({ success: false, message: "Reconciliation not found." });
    }

    return res.status(200).json({
      success: true,
      reconciliation: formatReconciliation(reconciliation),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/reconciliation/:id/matches
const getReconciliationMatches = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid reconciliation ID." });
    }

    const reconciliation = await Reconciliation.findOne({
      _id: req.params.id,
      user: userId,
    }).lean();

    if (!reconciliation) {
      return res.status(404).json({ success: false, message: "Reconciliation not found." });
    }

    const matches = (reconciliation.rows || []).filter((row) => row.status === "Matched");

    return res.status(200).json({
      success: true,
      count: matches.length,
      matches,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/reconciliation/match
const matchTransactions = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    const { reconciliationId, bankTransactionId, appTransactionId } = req.body || {};

    if (!isValidObjectId(String(bankTransactionId || ""))) {
      return res.status(400).json({ success: false, message: "Valid bank transaction ID is required." });
    }
    if (!isValidObjectId(String(appTransactionId || ""))) {
      return res.status(400).json({ success: false, message: "Valid app transaction ID is required." });
    }

    const bankTransaction = await BankTransaction.findOne({
      _id: bankTransactionId,
      user: userId,
    });
    if (!bankTransaction) {
      return res.status(404).json({ success: false, message: "Bank transaction not found." });
    }

    const appTransaction = await Transaction.findOne({
      _id: appTransactionId,
      user: userId,
    }).lean();
    if (!appTransaction) {
      return res.status(404).json({ success: false, message: "App transaction not found." });
    }

    let reconciliation = null;
    if (reconciliationId) {
      if (!isValidObjectId(String(reconciliationId))) {
        return res.status(400).json({ success: false, message: "Invalid reconciliation ID." });
      }
      reconciliation = await Reconciliation.findOne({
        _id: reconciliationId,
        user: userId,
      });
      if (!reconciliation) {
        return res.status(404).json({ success: false, message: "Reconciliation not found." });
      }
    }

    bankTransaction.matchStatus = "matched";
    bankTransaction.matchedTransactionId = appTransaction._id;
    await bankTransaction.save();

    if (reconciliation) {
      const bankId = String(bankTransaction._id);
      let row = reconciliation.rows.find(
        (item) =>
          item.status === "Unmatched" &&
          item.bankTransaction &&
          String(item.bankTransaction._id ?? item.bankTransaction.id) === bankId
      );

      if (!row) {
        row = reconciliation.rows.find(
          (item) =>
            item.status === "Unmatched" && !item.bankTransaction
        );
      }

      if (row) {
        row.bankTransaction = bankTransaction.toObject();
        row.appTransaction = appTransaction;
        row.status = "Matched";

        // Remove the manual app row that is now used.
        const manualIndex = reconciliation.rows.findIndex(
          (item) =>
            item.status === "Missing in Bank Statement" &&
            item.appTransaction &&
            String(item.appTransaction._id ?? item.appTransaction.id) === String(appTransaction._id)
        );
        if (manualIndex !== -1) reconciliation.rows.splice(manualIndex, 1);
      } else {
        reconciliation.rows.push({
          id: `manual-${bankId}-${Date.now()}`,
          status: "Matched",
          bankTransaction: bankTransaction.toObject(),
          appTransaction,
        });
      }

      const summary = summarizeRows(reconciliation.rows.map((item) => ({ status: item.status })));
      reconciliation.matchedCount = summary.matchedCount;
      reconciliation.unmatchedCount = summary.unmatchedCount;
      reconciliation.missingCount = summary.missingCount;
      reconciliation.status = summary.status;
      await reconciliation.save();
    }

    return res.status(200).json({
      success: true,
      message: "Transactions matched.",
      reconciliation: reconciliation ? formatReconciliation(reconciliation) : null,
      bankTransaction: bankTransaction.toObject(),
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/reconciliation/matches/:matchId/unmatch
const unmatchTransaction = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    const raw = decodeURIComponent(String(req.params.matchId || ""));
    const [first, second] = raw.split(/[|:]/);
    let reconciliationId = null;
    let bankTransactionId = first;

    if (second) {
      reconciliationId = first;
      bankTransactionId = second;
    }

    if (!isValidObjectId(bankTransactionId)) {
      return res.status(400).json({ success: false, message: "Invalid match ID." });
    }

    const bankTransaction = await BankTransaction.findOneAndUpdate(
      { _id: bankTransactionId, user: userId },
      { $set: { matchStatus: "unmatched", matchedTransactionId: null } },
      { new: true }
    );

    if (!bankTransaction) {
      return res.status(404).json({ success: false, message: "Bank transaction not found." });
    }

    let reconciliation = null;

    if (reconciliationId) {
      if (!isValidObjectId(reconciliationId)) {
        return res.status(400).json({ success: false, message: "Invalid reconciliation ID." });
      }

      reconciliation = await Reconciliation.findOne({
        _id: reconciliationId,
        user: userId,
      });

      if (!reconciliation) {
        return res.status(404).json({ success: false, message: "Reconciliation not found." });
      }

      const bankId = String(bankTransaction._id);
      const row = reconciliation.rows.find(
        (item) =>
          item.status === "Matched" &&
          item.bankTransaction &&
          String(item.bankTransaction._id ?? item.bankTransaction.id) === bankId
      );

      if (row) {
        const appTransaction = row.appTransaction;
        row.appTransaction = null;
        row.status = "Unmatched";

        if (appTransaction) {
          reconciliation.rows.push({
            id: `app-unmatched-${String(appTransaction._id ?? Date.now())}`,
            status: "Missing in Bank Statement",
            bankTransaction: null,
            appTransaction,
          });
        }
      }

      const summary = summarizeRows(reconciliation.rows.map((item) => ({ status: item.status })));
      reconciliation.matchedCount = summary.matchedCount;
      reconciliation.unmatchedCount = summary.unmatchedCount;
      reconciliation.missingCount = summary.missingCount;
      reconciliation.status = summary.status;
      await reconciliation.save();
    }

    return res.status(200).json({
      success: true,
      message: "Match removed.",
      reconciliation: reconciliation ? formatReconciliation(reconciliation) : null,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/reconciliation/:id/complete
const completeReconciliation = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid reconciliation ID." });
    }

    const reconciliation = await Reconciliation.findOne({
      _id: req.params.id,
      user: userId,
    });

    if (!reconciliation) {
      return res.status(404).json({ success: false, message: "Reconciliation not found." });
    }

    if (reconciliation.unmatchedCount > 0 || reconciliation.missingCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot complete reconciliation: ${reconciliation.unmatchedCount} unmatched and ${reconciliation.missingCount} missing rows remain.`,
      });
    }

    reconciliation.status = "Reconciled";
    reconciliation.completedAt = new Date();
    if (req.body?.notes !== undefined) {
      reconciliation.notes = String(req.body.notes).trim().slice(0, 1000);
    }
    await reconciliation.save();

    return res.status(200).json({
      success: true,
      message: "Reconciliation completed.",
      reconciliation: formatReconciliation(reconciliation),
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/reconciliation/:id
const deleteReconciliation = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid reconciliation ID." });
    }

    const deleted = await Reconciliation.findOneAndDelete({
      _id: req.params.id,
      user: userId,
    });

    if (!deleted) {
      return res.status(404).json({ success: false, message: "Reconciliation not found." });
    }

    return res.status(200).json({ success: true, message: "Reconciliation deleted." });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getReconciliations,
  getReconciliationSummary,
  getUnmatchedBankTransactions,
  startReconciliation,
  getReconciliationById,
  getReconciliationMatches,
  matchTransactions,
  unmatchTransaction,
  completeReconciliation,
  deleteReconciliation,
};
