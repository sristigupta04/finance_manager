"use strict";

const Transfer = require("../models/Transfer");
const BankAccount = require("../models/BankAccount");
const {
  roundMoney,
  isPositiveMoney,
  getUserId,
  isValidObjectId,
} = require("../utlils/money");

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

const getTransfers = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    const filter = { user: userId };

    if (req.query.accountId) {
      if (!isValidObjectId(String(req.query.accountId))) {
        return res.status(400).json({ success: false, message: "Invalid account ID." });
      }
      filter.$or = [
        { fromAccountId: String(req.query.accountId) },
        { toAccountId: String(req.query.accountId) },
      ];
    }

    const transfers = await Transfer.find(filter).sort({ date: -1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: transfers.length,
      transfers,
    });
  } catch (error) {
    next(error);
  }
};

const getTransferById = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid transfer ID." });
    }

    const transfer = await Transfer.findOne({ _id: req.params.id, user: userId });
    if (!transfer) {
      return res.status(404).json({ success: false, message: "Transfer not found." });
    }

    return res.status(200).json({ success: true, transfer });
  } catch (error) {
    next(error);
  }
};

const createTransfer = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    const {
      fromAccountId,
      toAccountId,
      fromAccountName,
      toAccountName,
      amount,
      currency,
      date,
      reference,
      notes,
    } = req.body;

    if (!isValidObjectId(String(fromAccountId || "")) || !isValidObjectId(String(toAccountId || ""))) {
      return res.status(400).json({
        success: false,
        message: "Valid source and destination account IDs are required.",
      });
    }

    if (String(fromAccountId) === String(toAccountId)) {
      return res.status(400).json({
        success: false,
        message: "Source and destination accounts must be different.",
      });
    }

    if (!isPositiveMoney(amount)) {
      return res.status(400).json({
        success: false,
        message: "Transfer amount must be greater than zero with at most two decimal places.",
      });
    }

    const value = roundMoney(amount);

    if (reference !== undefined && typeof reference !== "string") {
      return res.status(400).json({ success: false, message: "Reference must be text." });
    }
    if (notes !== undefined && typeof notes !== "string") {
      return res.status(400).json({ success: false, message: "Notes must be text." });
    }

    const transferDate = date ? new Date(date) : new Date();
    if (Number.isNaN(transferDate.getTime())) {
      return res.status(400).json({ success: false, message: "Invalid transfer date." });
    }

    // Ownership validation: both accounts must belong to the logged-in user.
    const [fromAccount, toAccount] = await Promise.all([
      BankAccount.findOne({ _id: fromAccountId, user: userId }),
      BankAccount.findOne({ _id: toAccountId, user: userId }),
    ]);

    if (!fromAccount || !toAccount) {
      return res.status(404).json({
        success: false,
        message: "Source or destination account not found.",
      });
    }

    if (fromAccount.status !== "Active" || toAccount.status !== "Active") {
      return res.status(400).json({
        success: false,
        message: "Both accounts must be active to make a transfer.",
      });
    }

    if (fromAccount.currency !== toAccount.currency) {
      return res.status(400).json({
        success: false,
        message: "Both accounts must use the same currency.",
      });
    }

    const requestedCurrency = currency ? String(currency).toUpperCase() : fromAccount.currency;
    if (requestedCurrency !== fromAccount.currency) {
      return res.status(400).json({
        success: false,
        message: "Transfer currency must match the source account currency.",
      });
    }

    const headerKey = req.headers["idempotency-key"];
    const idempotencyKey =
      typeof headerKey === "string" && headerKey.trim()
        ? headerKey.trim().slice(0, 120)
        : typeof req.body.idempotencyKey === "string" && req.body.idempotencyKey.trim()
          ? req.body.idempotencyKey.trim().slice(0, 120)
          : undefined;

    if (idempotencyKey) {
      const existing = await Transfer.findOne({ user: userId, idempotencyKey });
      if (existing) {
        return res.status(200).json({
          success: true,
          duplicate: true,
          message: "This transfer was already processed.",
          transfer: existing,
        });
      }
    }

    // Reserve the transfer first. The unique idempotency index blocks duplicates.
    let transfer;
    try {
      transfer = await Transfer.create({
        user: userId,
        fromAccountId: fromAccount._id,
        toAccountId: toAccount._id,
        fromAccountName: String(fromAccountName || fromAccount.accountName || "").trim().slice(0, 150),
        toAccountName: String(toAccountName || toAccount.accountName || "").trim().slice(0, 150),
        amount: value,
        currency: fromAccount.currency,
        date: transferDate,
        reference: typeof reference === "string" ? reference.trim().slice(0, 150) : "",
        notes: typeof notes === "string" ? notes.trim().slice(0, 1000) : "",
        status: "Pending",
        idempotencyKey,
      });
    } catch (error) {
      if (error.code === 11000 && idempotencyKey) {
        const existing = await Transfer.findOne({ user: userId, idempotencyKey });
        return res.status(200).json({
          success: true,
          duplicate: true,
          message: "This transfer was already processed.",
          transfer: existing,
        });
      }
      throw error;
    }

    // Atomic debit: only succeeds when the source balance is sufficient.
    const debited = await BankAccount.findOneAndUpdate(
      {
        _id: fromAccount._id,
        user: userId,
        status: "Active",
        currentBalance: { $gte: value },
      },
      { $inc: { currentBalance: -value } },
      { new: true }
    );

    if (!debited) {
      await Transfer.deleteOne({ _id: transfer._id, user: userId, status: "Pending" });
      return res.status(400).json({
        success: false,
        message: "Insufficient balance in the source account.",
      });
    }

    try {
      await BankAccount.updateOne(
        { _id: toAccount._id, user: userId },
        { $inc: { currentBalance: value } }
      );
    } catch (creditError) {
      // Compensate the debit if the credit fails.
      await BankAccount.updateOne(
        { _id: fromAccount._id, user: userId },
        { $inc: { currentBalance: value } }
      );
      await Transfer.updateOne(
        { _id: transfer._id, user: userId },
        { $set: { status: "Failed" } }
      );
      throw creditError;
    }

    const completed = await Transfer.findOneAndUpdate(
      { _id: transfer._id, user: userId, status: "Pending" },
      { $set: { status: "Completed" } },
      { new: true }
    );

    return res.status(201).json({
      success: true,
      message: "Transfer completed successfully.",
      transfer: completed || transfer,
    });
  } catch (error) {
    next(error);
  }
};

const cancelTransfer = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid transfer ID." });
    }

    // Only pending transfers can be cancelled. Completed transfers have already settled.
    const cancelled = await Transfer.findOneAndUpdate(
      { _id: req.params.id, user: userId, status: "Pending" },
      { $set: { status: "Cancelled" } },
      { new: true }
    );

    if (!cancelled) {
      const exists = await Transfer.exists({ _id: req.params.id, user: userId });
      if (!exists) {
        return res.status(404).json({ success: false, message: "Transfer not found." });
      }
      return res.status(400).json({
        success: false,
        message: "Only pending transfers can be cancelled.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Transfer cancelled successfully.",
      transfer: cancelled,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTransfers,
  getTransferById,
  createTransfer,
  cancelTransfer,
};
