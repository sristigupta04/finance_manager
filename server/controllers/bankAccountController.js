"use strict";

const mongoose = require("mongoose");
const BankAccount = require("../models/BankAccount");
const BankTransaction = require("../models/BankTransaction");
const Transfer = require("../models/Transfer");
const {
  roundMoney,
  isValidMoney,
  getUserId,
  isValidObjectId,
} = require("../utlils/money");

const ACCOUNT_TYPES = BankAccount.schema.path("accountType").enumValues;
const CURRENCIES = BankAccount.schema.path("currency").enumValues;
const STATUSES = BankAccount.schema.path("status").enumValues;

const serialize = (doc) => {
  const data = doc.toObject ? doc.toObject() : doc;
  const lastFour = data.lastFour || "";
  return {
    ...data,
    lastFour,
    accountNumber: lastFour,
  };
};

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

// Only the last four digits are kept. Reject full account numbers.
const extractLastFour = (body) => {
  const raw =
    body.lastFour !== undefined
      ? body.lastFour
      : body.lastFourDigits !== undefined
        ? body.lastFourDigits
        : body.accountNumber;

  if (raw === undefined || raw === null) return { value: "" };

  const digits = String(raw).replace(/\D/g, "");

  if (!digits) return { value: "" };

  if (digits.length > 4) {
    return { error: "Enter only the last 4 digits. Never enter your full account number." };
  }

  return { value: digits.padStart(4, "0").slice(-4) };
};

const getBankAccounts = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    const filter = { user: userId };
    if (req.query.status) filter.status = String(req.query.status);

    const accounts = await BankAccount.find(filter).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      count: accounts.length,
      accounts: accounts.map(serialize),
    });
  } catch (error) {
    next(error);
  }
};

const getBankAccountById = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid bank account ID." });
    }

    const account = await BankAccount.findOne({ _id: req.params.id, user: userId });
    if (!account) {
      return res.status(404).json({ success: false, message: "Bank account not found." });
    }

    return res.status(200).json({ success: true, account: serialize(account) });
  } catch (error) {
    next(error);
  }
};

const createBankAccount = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    const accountName = String(req.body.accountName ?? req.body.name ?? "").trim();
    const bankName = String(req.body.bankName ?? "").trim();
    const accountType = String(req.body.accountType ?? req.body.type ?? "Savings");
    const currency = String(req.body.currency ?? "INR").toUpperCase();
    const status = String(req.body.status ?? "Active");
    const notes = typeof req.body.notes === "string" ? req.body.notes.trim() : "";

    if (!accountName || accountName.length > 100) {
      return res.status(400).json({ success: false, message: "Account name is required." });
    }
    if (!bankName || bankName.length > 100) {
      return res.status(400).json({ success: false, message: "Bank or provider name is required." });
    }
    if (!ACCOUNT_TYPES.includes(accountType)) {
      return res.status(400).json({ success: false, message: "Invalid account type." });
    }
    if (!CURRENCIES.includes(currency)) {
      return res.status(400).json({ success: false, message: "Invalid currency." });
    }
    if (!STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid account status." });
    }

    const openingRaw = req.body.openingBalance ?? 0;
    if (!isValidMoney(openingRaw) || Number(openingRaw) < 0) {
      return res.status(400).json({
        success: false,
        message: "Opening balance must be a valid non-negative amount.",
      });
    }
    const openingBalance = roundMoney(openingRaw);

    const lastFourResult = extractLastFour(req.body);
    if (lastFourResult.error) {
      return res.status(400).json({ success: false, message: lastFourResult.error });
    }
    const lastFour = accountType === "Cash" ? "" : lastFourResult.value;

    if (lastFour) {
      const duplicate = await BankAccount.findOne({
        user: userId,
        bankName: new RegExp(`^${bankName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
        lastFour,
        accountType,
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "An account with this bank, type and last four digits already exists.",
        });
      }
    }

    const account = await BankAccount.create({
      user: userId,
      accountName,
      bankName,
      accountType,
      lastFour,
      openingBalance,
      currentBalance: openingBalance,
      currency,
      status,
      notes,
    });

    return res.status(201).json({
      success: true,
      message: "Bank account added successfully.",
      account: serialize(account),
    });
  } catch (error) {
    next(error);
  }
};

const updateBankAccount = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid bank account ID." });
    }

    const account = await BankAccount.findOne({ _id: req.params.id, user: userId });
    if (!account) {
      return res.status(404).json({ success: false, message: "Bank account not found." });
    }

    const updates = {};

    if (req.body.accountName !== undefined || req.body.name !== undefined) {
      const value = String(req.body.accountName ?? req.body.name).trim();
      if (!value || value.length > 100) {
        return res.status(400).json({ success: false, message: "Account name is required." });
      }
      updates.accountName = value;
    }

    if (req.body.bankName !== undefined) {
      const value = String(req.body.bankName).trim();
      if (!value || value.length > 100) {
        return res.status(400).json({ success: false, message: "Bank or provider name is required." });
      }
      updates.bankName = value;
    }

    if (req.body.accountType !== undefined || req.body.type !== undefined) {
      const value = String(req.body.accountType ?? req.body.type);
      if (!ACCOUNT_TYPES.includes(value)) {
        return res.status(400).json({ success: false, message: "Invalid account type." });
      }
      updates.accountType = value;
    }

    if (req.body.currency !== undefined) {
      const value = String(req.body.currency).toUpperCase();
      if (!CURRENCIES.includes(value)) {
        return res.status(400).json({ success: false, message: "Invalid currency." });
      }
      updates.currency = value;
    }

    if (req.body.status !== undefined) {
      const value = String(req.body.status);
      if (!STATUSES.includes(value)) {
        return res.status(400).json({ success: false, message: "Invalid account status." });
      }
      updates.status = value;
    }

    if (req.body.notes !== undefined) {
      if (typeof req.body.notes !== "string") {
        return res.status(400).json({ success: false, message: "Notes must be text." });
      }
      updates.notes = req.body.notes.trim();
    }

    if (
      req.body.lastFour !== undefined ||
      req.body.lastFourDigits !== undefined ||
      req.body.accountNumber !== undefined
    ) {
      const lastFourResult = extractLastFour(req.body);
      if (lastFourResult.error) {
        return res.status(400).json({ success: false, message: lastFourResult.error });
      }
      updates.lastFour = lastFourResult.value;
    }

    // currentBalance and openingBalance are ledger values and are never accepted from the client.
    const updated = await BankAccount.findOneAndUpdate(
      { _id: req.params.id, user: userId },
      { $set: updates },
      { new: true, runValidators: true }
    );

    return res.status(200).json({
      success: true,
      message: "Bank account updated successfully.",
      account: serialize(updated),
    });
  } catch (error) {
    next(error);
  }
};

const deleteBankAccount = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid bank account ID." });
    }

    const account = await BankAccount.findOne({ _id: req.params.id, user: userId });
    if (!account) {
      return res.status(404).json({ success: false, message: "Bank account not found." });
    }

    const [transactionCount, transferCount] = await Promise.all([
      BankTransaction.countDocuments({ user: userId, accountId: account._id }),
      Transfer.countDocuments({
        user: userId,
        $or: [{ fromAccountId: account._id }, { toAccountId: account._id }],
      }),
    ]);

    if (transactionCount > 0 || transferCount > 0) {
      return res.status(409).json({
        success: false,
        message:
          "This account has transactions or transfers. Archive it instead of deleting it to keep your records.",
      });
    }

    await BankAccount.deleteOne({ _id: account._id, user: userId });

    return res.status(200).json({
      success: true,
      message: "Bank account deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

const getBankAccountTransactions = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid bank account ID." });
    }

    const account = await BankAccount.findOne({ _id: req.params.id, user: userId }).select("_id");
    if (!account) {
      return res.status(404).json({ success: false, message: "Bank account not found." });
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));

    const [transactions, total] = await Promise.all([
      BankTransaction.find({ user: userId, accountId: account._id })
        .sort({ date: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      BankTransaction.countDocuments({ user: userId, accountId: account._id }),
    ]);

    return res.status(200).json({
      success: true,
      transactions,
      total,
      page,
      pages: Math.ceil(total / limit) || 1,
    });
  } catch (error) {
    next(error);
  }
};

const getBankAccountBalance = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid bank account ID." });
    }

    const account = await BankAccount.findOne({ _id: req.params.id, user: userId });
    if (!account) {
      return res.status(404).json({ success: false, message: "Bank account not found." });
    }

    return res.status(200).json({
      success: true,
      account: serialize(account),
      balance: account.currentBalance,
      currentBalance: account.currentBalance,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getBankAccounts,
  getBankAccountById,
  createBankAccount,
  updateBankAccount,
  deleteBankAccount,
  getBankAccountTransactions,
  getBankAccountBalance,
};
