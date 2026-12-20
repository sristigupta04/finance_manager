"use strict";

const mongoose = require("mongoose");
const BankAccount = require("../models/BankAccount");
const BankTransaction = require("../models/BankTransaction");
const {
  roundMoney,
  isValidMoney,
  isPositiveMoney,
  getUserId,
  isValidObjectId,
} = require("../utlils/money");

const CURRENCIES = BankTransaction.schema.path("currency").enumValues;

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

// Credit adds to the balance, debit subtracts. Applied atomically with $inc.
const applyBalanceDelta = async (userId, accountId, delta) => {
  if (!delta) return;
  await BankAccount.updateOne(
    { _id: accountId, user: userId },
    { $inc: { currentBalance: roundMoney(delta) } }
  );
};

const signedDelta = (type, amount) => (type === "credit" ? roundMoney(amount) : -roundMoney(amount));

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

const getBankTransactions = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    const {
      accountId,
      type,
      status,
      startDate,
      endDate,
      minAmount,
      maxAmount,
      search,
      page = 1,
      limit = 500,
      sortBy = "date",
      sortOrder = "desc",
    } = req.query;

    const filter = { user: userId };

    if (accountId) {
      if (!isValidObjectId(String(accountId))) {
        return res.status(400).json({ success: false, message: "Invalid account ID." });
      }
      filter.accountId = String(accountId);
    }

    if (type && ["credit", "debit"].includes(String(type))) filter.type = String(type);
    if (status) filter.status = String(status);

    if (startDate || endDate) {
      filter.date = {};
      if (startDate) {
        const start = new Date(startDate);
        if (Number.isNaN(start.getTime())) {
          return res.status(400).json({ success: false, message: "Invalid start date." });
        }
        filter.date.$gte = start;
      }
      if (endDate) {
        const end = new Date(endDate);
        if (Number.isNaN(end.getTime())) {
          return res.status(400).json({ success: false, message: "Invalid end date." });
        }
        end.setHours(23, 59, 59, 999);
        filter.date.$lte = end;
      }
    }

    if (minAmount !== undefined && minAmount !== "" || maxAmount !== undefined && maxAmount !== "") {
      filter.amount = {};
      if (minAmount !== undefined && minAmount !== "" && Number.isFinite(Number(minAmount))) {
        filter.amount.$gte = roundMoney(minAmount);
      }
      if (maxAmount !== undefined && maxAmount !== "" && Number.isFinite(Number(maxAmount))) {
        filter.amount.$lte = roundMoney(maxAmount);
      }
      if (!Object.keys(filter.amount).length) delete filter.amount;
    }

    if (search && String(search).trim()) {
      const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      filter.$or = [{ description: regex }, { reference: regex }, { category: regex }];
    }

    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(1000, Math.max(1, parseInt(limit, 10) || 500));
    const allowedSort = ["date", "amount", "createdAt"];
    const sortField = allowedSort.includes(String(sortBy)) ? String(sortBy) : "date";
    const sortDir = String(sortOrder).toLowerCase() === "asc" ? 1 : -1;

    const [transactions, total] = await Promise.all([
      BankTransaction.find(filter)
        .sort({ [sortField]: sortDir, createdAt: -1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit),
      BankTransaction.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      transactions,
      total,
      page: safePage,
      pages: Math.ceil(total / safeLimit) || 1,
    });
  } catch (error) {
    next(error);
  }
};

const getBankTransactionById = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid bank transaction ID." });
    }

    const transaction = await BankTransaction.findOne({ _id: req.params.id, user: userId });
    if (!transaction) {
      return res.status(404).json({ success: false, message: "Bank transaction not found." });
    }

    return res.status(200).json({ success: true, transaction });
  } catch (error) {
    next(error);
  }
};

const getTransactionsByAccount = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.accountId)) {
      return res.status(400).json({ success: false, message: "Invalid account ID." });
    }

    const account = await BankAccount.findOne({ _id: req.params.accountId, user: userId }).select("_id");
    if (!account) {
      return res.status(404).json({ success: false, message: "Bank account not found." });
    }

    const transactions = await BankTransaction.find({
      user: userId,
      accountId: account._id,
    }).sort({ date: -1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: transactions.length,
      transactions,
    });
  } catch (error) {
    next(error);
  }
};

const createBankTransaction = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    const {
      accountId,
      accountName,
      date,
      description,
      amount,
      type,
      category,
      currency,
      reference,
      source,
      statementId,
    } = req.body;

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

    if (!isPositiveMoney(amount)) {
      return res.status(400).json({
        success: false,
        message: "Amount must be greater than zero with at most two decimal places.",
      });
    }

    if (!["credit", "debit"].includes(type)) {
      return res.status(400).json({ success: false, message: "Type must be credit or debit." });
    }

    const transactionDate = date ? new Date(date) : new Date();
    if (Number.isNaN(transactionDate.getTime())) {
      return res.status(400).json({ success: false, message: "Invalid transaction date." });
    }

    const descriptionText = String(description ?? "").trim();
    if (!descriptionText || descriptionText.length > 500) {
      return res.status(400).json({ success: false, message: "Description is required." });
    }

    const referenceText = reference !== undefined && reference !== null ? String(reference).trim().slice(0, 150) : "";
    const roundedAmount = roundMoney(amount);
    const txCurrency =
      currency && CURRENCIES.includes(String(currency).toUpperCase())
        ? String(currency).toUpperCase()
        : account.currency;

    const importKey = buildImportKey({
      accountId: account._id,
      date: transactionDate,
      type,
      amount: roundedAmount,
      reference: referenceText,
    });

    // Idempotent import: an identical reference row returns the existing record.
    if (importKey) {
      const existing = await BankTransaction.findOne({ user: userId, importKey });
      if (existing) {
        return res.status(200).json({
          success: true,
          duplicate: true,
          message: "This transaction was already imported.",
          transaction: existing,
        });
      }
    }

    let transaction;
    try {
      transaction = await BankTransaction.create({
        user: userId,
        accountId: account._id,
        accountName: String(accountName || account.accountName || "").trim().slice(0, 150),
        date: transactionDate,
        description: descriptionText,
        amount: roundedAmount,
        type,
        category: String(category || "Bank Statement").trim().slice(0, 80),
        currency: txCurrency,
        reference: referenceText,
        source: String(source || "manual").trim().slice(0, 60),
        statementId: String(statementId || "").trim().slice(0, 100),
        status: "Completed",
        importKey,
      });
    } catch (error) {
      if (error.code === 11000) {
        const existing = await BankTransaction.findOne({ user: userId, importKey });
        return res.status(200).json({
          success: true,
          duplicate: true,
          message: "This transaction was already imported.",
          transaction: existing,
        });
      }
      throw error;
    }

    await applyBalanceDelta(userId, account._id, signedDelta(type, roundedAmount));

    return res.status(201).json({
      success: true,
      message: "Bank transaction created successfully.",
      transaction,
    });
  } catch (error) {
    next(error);
  }
};

const updateBankTransaction = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid bank transaction ID." });
    }

    const existing = await BankTransaction.findOne({ _id: req.params.id, user: userId });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Bank transaction not found." });
    }

    const updates = {};
    const { description, category, reference, date } = req.body;

    if (description !== undefined) {
      if (typeof description !== "string" || !description.trim()) {
        return res.status(400).json({ success: false, message: "Description cannot be empty." });
      }
      updates.description = description.trim().slice(0, 500);
    }

    if (category !== undefined) {
      if (typeof category !== "string" || !category.trim()) {
        return res.status(400).json({ success: false, message: "Category cannot be empty." });
      }
      updates.category = category.trim().slice(0, 80);
    }

    if (reference !== undefined) {
      if (typeof reference !== "string") {
        return res.status(400).json({ success: false, message: "Reference must be text." });
      }
      updates.reference = reference.trim().slice(0, 150);
    }

    if (date !== undefined) {
      const parsed = new Date(date);
      if (Number.isNaN(parsed.getTime())) {
        return res.status(400).json({ success: false, message: "Invalid transaction date." });
      }
      updates.date = parsed;
    }

    // Amount and type changes adjust the account balance by the difference only.
    let newAmount = existing.amount;
    if (req.body.amount !== undefined) {
      if (!isPositiveMoney(req.body.amount)) {
        return res.status(400).json({ success: false, message: "Amount must be positive." });
      }
      newAmount = roundMoney(req.body.amount);
      updates.amount = newAmount;
    }

    let newType = existing.type;
    if (req.body.type !== undefined) {
      if (!["credit", "debit"].includes(req.body.type)) {
        return res.status(400).json({ success: false, message: "Invalid transaction type." });
      }
      newType = req.body.type;
      updates.type = newType;
    }

    const oldDelta = signedDelta(existing.type, existing.amount);
    const newDelta = signedDelta(newType, newAmount);
    const balanceChange = roundMoney(newDelta - oldDelta);

    const updated = await BankTransaction.findOneAndUpdate(
      { _id: req.params.id, user: userId },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (balanceChange !== 0) {
      await applyBalanceDelta(userId, existing.accountId, balanceChange);
    }

    return res.status(200).json({
      success: true,
      message: "Bank transaction updated successfully.",
      transaction: updated,
    });
  } catch (error) {
    next(error);
  }
};

const deleteBankTransaction = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid bank transaction ID." });
    }

    // Delete first so a repeated request cannot reverse the balance twice.
    const deleted = await BankTransaction.findOneAndDelete({
      _id: req.params.id,
      user: userId,
    });

    if (!deleted) {
      return res.status(404).json({ success: false, message: "Bank transaction not found." });
    }

    await applyBalanceDelta(userId, deleted.accountId, -signedDelta(deleted.type, deleted.amount));

    return res.status(200).json({
      success: true,
      message: "Bank transaction deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

const markBankTransactionMatched = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid bank transaction ID." });
    }

    const { appTransactionId, matchedTransactionId } = req.body;
    const targetId = appTransactionId ?? matchedTransactionId;

    if (targetId !== undefined && targetId !== null && targetId !== "" && !isValidObjectId(String(targetId))) {
      return res.status(400).json({ success: false, message: "Invalid app transaction ID." });
    }

    const updated = await BankTransaction.findOneAndUpdate(
      { _id: req.params.id, user: userId },
      {
        $set: {
          matchStatus: targetId ? "matched" : "unmatched",
          matchedTransactionId: targetId || null,
        },
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: "Bank transaction not found." });
    }

    return res.status(200).json({
      success: true,
      message: "Bank transaction match status updated.",
      transaction: updated,
    });
  } catch (error) {
    next(error);
  }
};

const getBankTransactionSummary = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    const match = { user: new mongoose.Types.ObjectId(userId) };
    if (req.query.accountId) {
      if (!isValidObjectId(String(req.query.accountId))) {
        return res.status(400).json({ success: false, message: "Invalid account ID." });
      }
      match.accountId = new mongoose.Types.ObjectId(String(req.query.accountId));
    }

    const grouped = await BankTransaction.aggregate([
      { $match: match },
      {
        $group: {
          _id: { type: "$type", currency: "$currency" },
          total: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
    ]);

    return res.status(200).json({
      success: true,
      summary: grouped.map((item) => ({
        type: item._id.type,
        currency: item._id.currency || "INR",
        total: roundMoney(item.total),
        count: item.count,
      })),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getBankTransactions,
  getBankTransactionById,
  getTransactionsByAccount,
  createBankTransaction,
  updateBankTransaction,
  deleteBankTransaction,
  markBankTransactionMatched,
  getBankTransactionSummary,
};
