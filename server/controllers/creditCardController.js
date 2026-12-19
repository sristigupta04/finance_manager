"use strict";

const CreditCard = require("../models/CreditCard");
const BankAccount = require("../models/BankAccount");
const BankTransaction = require("../models/BankTransaction");
const {
  roundMoney,
  isValidMoney,
  isPositiveMoney,
  getUserId,
  isValidObjectId,
} = require("../utlils/money");

const CURRENCIES = CreditCard.schema.path("currency").enumValues;
const CARD_STATUSES = CreditCard.schema.path("status").enumValues;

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

const serialize = (doc) => {
  const data = doc.toObject ? doc.toObject() : doc;
  const creditLimit = roundMoney(data.creditLimit || 0);
  const outstandingAmount = roundMoney(data.outstandingAmount || 0);
  return {
    ...data,
    creditLimit,
    outstandingAmount,
    availableLimit: Math.max(0, roundMoney(creditLimit - outstandingAmount)),
  };
};

const isValidDateString = (value) =>
  value === "" || /^\d{4}-\d{2}-\d{2}$/.test(String(value));

const getCreditCards = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    const filter = { user: userId };
    if (req.query.status) filter.status = String(req.query.status);

    const cards = await CreditCard.find(filter).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: cards.length,
      cards: cards.map(serialize),
    });
  } catch (error) {
    next(error);
  }
};

const getCreditCardById = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid credit card ID." });
    }

    const card = await CreditCard.findOne({ _id: req.params.id, user: userId });
    if (!card) {
      return res.status(404).json({ success: false, message: "Credit card not found." });
    }

    return res.status(200).json({ success: true, card: serialize(card) });
  } catch (error) {
    next(error);
  }
};

const createCreditCard = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    const {
      cardName,
      bankName,
      lastFourDigits,
      cardType,
      creditLimit,
      outstandingAmount,
      minimumDue,
      statementDate,
      dueDate,
      currency,
      status,
    } = req.body;

    if (!String(cardName || "").trim()) {
      return res.status(400).json({ success: false, message: "Card nickname is required." });
    }
    if (!String(bankName || "").trim()) {
      return res.status(400).json({ success: false, message: "Bank or issuer name is required." });
    }

    // Store only the last four digits. Reject full card numbers and CVV fields.
    if (req.body.cardNumber !== undefined || req.body.cvv !== undefined || req.body.pin !== undefined) {
      return res.status(400).json({
        success: false,
        message: "Never send full card numbers, CVV or PIN. Send only the last 4 digits.",
      });
    }

    if (!/^\d{4}$/.test(String(lastFourDigits || ""))) {
      return res.status(400).json({
        success: false,
        message: "Enter exactly the last 4 digits of the card.",
      });
    }

    if (!isPositiveMoney(creditLimit)) {
      return res.status(400).json({
        success: false,
        message: "Credit limit must be greater than zero.",
      });
    }

    const limit = roundMoney(creditLimit);
    const outstandingRaw = outstandingAmount ?? 0;
    if (!isValidMoney(outstandingRaw) || Number(outstandingRaw) < 0) {
      return res.status(400).json({ success: false, message: "Invalid outstanding amount." });
    }
    const outstanding = roundMoney(outstandingRaw);
    if (outstanding > limit) {
      return res.status(400).json({
        success: false,
        message: "Outstanding amount cannot exceed the credit limit.",
      });
    }

    const dueRaw = minimumDue ?? 0;
    if (!isValidMoney(dueRaw) || Number(dueRaw) < 0) {
      return res.status(400).json({ success: false, message: "Invalid minimum due amount." });
    }
    const minimum = roundMoney(dueRaw);
    if (minimum > outstanding) {
      return res.status(400).json({
        success: false,
        message: "Minimum due cannot exceed the outstanding amount.",
      });
    }

    const cardCurrency = String(currency || "INR").toUpperCase();
    if (!CURRENCIES.includes(cardCurrency)) {
      return res.status(400).json({ success: false, message: "Invalid currency." });
    }

    const cardStatus = String(status || "Active");
    if (!CARD_STATUSES.includes(cardStatus)) {
      return res.status(400).json({ success: false, message: "Invalid card status." });
    }

    if (!isValidDateString(statementDate ?? "") || !isValidDateString(dueDate ?? "")) {
      return res.status(400).json({
        success: false,
        message: "Dates must use the YYYY-MM-DD format.",
      });
    }

    if (statementDate && dueDate && String(dueDate) < String(statementDate)) {
      return res.status(400).json({
        success: false,
        message: "Payment due date must be on or after the statement date.",
      });
    }

    const duplicate = await CreditCard.findOne({
      user: userId,
      bankName: new RegExp(`^${String(bankName).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
      lastFourDigits: String(lastFourDigits),
    });

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: "A card with this bank and last four digits already exists.",
      });
    }

    const card = await CreditCard.create({
      user: userId,
      cardName: String(cardName).trim().slice(0, 100),
      bankName: String(bankName).trim().slice(0, 100),
      lastFourDigits: String(lastFourDigits),
      cardType: String(cardType || "Credit").trim().slice(0, 40),
      creditLimit: limit,
      outstandingAmount: outstanding,
      minimumDue: minimum,
      statementDate: String(statementDate || ""),
      dueDate: String(dueDate || ""),
      currency: cardCurrency,
      status: cardStatus,
    });

    return res.status(201).json({
      success: true,
      message: "Credit card added successfully.",
      card: serialize(card),
    });
  } catch (error) {
    next(error);
  }
};

const updateCreditCard = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid credit card ID." });
    }

    const card = await CreditCard.findOne({ _id: req.params.id, user: userId });
    if (!card) {
      return res.status(404).json({ success: false, message: "Credit card not found." });
    }

    const updates = {};
    const {
      cardName,
      bankName,
      lastFourDigits,
      cardType,
      creditLimit,
      minimumDue,
      statementDate,
      dueDate,
      currency,
      status,
    } = req.body;

    if (cardName !== undefined) {
      if (!String(cardName).trim()) {
        return res.status(400).json({ success: false, message: "Card nickname cannot be empty." });
      }
      updates.cardName = String(cardName).trim().slice(0, 100);
    }

    if (bankName !== undefined) {
      if (!String(bankName).trim()) {
        return res.status(400).json({ success: false, message: "Bank name cannot be empty." });
      }
      updates.bankName = String(bankName).trim().slice(0, 100);
    }

    if (lastFourDigits !== undefined) {
      if (!/^\d{4}$/.test(String(lastFourDigits))) {
        return res.status(400).json({ success: false, message: "Enter exactly the last 4 digits." });
      }
      updates.lastFourDigits = String(lastFourDigits);
    }

    if (cardType !== undefined) {
      updates.cardType = String(cardType).trim().slice(0, 40);
    }

    if (creditLimit !== undefined) {
      if (!isPositiveMoney(creditLimit)) {
        return res.status(400).json({ success: false, message: "Credit limit must be positive." });
      }
      const limit = roundMoney(creditLimit);
      if (limit < card.outstandingAmount) {
        return res.status(400).json({
          success: false,
          message: "Credit limit cannot be lower than the outstanding amount.",
        });
      }
      updates.creditLimit = limit;
    }

    if (minimumDue !== undefined) {
      if (!isValidMoney(minimumDue) || Number(minimumDue) < 0) {
        return res.status(400).json({ success: false, message: "Invalid minimum due." });
      }
      const minimum = roundMoney(minimumDue);
      const effectiveOutstanding =
        updates.outstandingAmount !== undefined ? updates.outstandingAmount : card.outstandingAmount;
      if (minimum > effectiveOutstanding) {
        return res.status(400).json({
          success: false,
          message: "Minimum due cannot exceed the outstanding amount.",
        });
      }
      updates.minimumDue = minimum;
    }

    if (statementDate !== undefined) {
      if (!isValidDateString(statementDate)) {
        return res.status(400).json({ success: false, message: "Invalid statement date." });
      }
      updates.statementDate = String(statementDate);
    }

    if (dueDate !== undefined) {
      if (!isValidDateString(dueDate)) {
        return res.status(400).json({ success: false, message: "Invalid due date." });
      }
      updates.dueDate = String(dueDate);
    }

    const effectiveStatement =
      updates.statementDate !== undefined ? updates.statementDate : card.statementDate;
    const effectiveDue = updates.dueDate !== undefined ? updates.dueDate : card.dueDate;
    if (effectiveStatement && effectiveDue && effectiveDue < effectiveStatement) {
      return res.status(400).json({
        success: false,
        message: "Payment due date must be on or after the statement date.",
      });
    }

    if (currency !== undefined) {
      const value = String(currency).toUpperCase();
      if (!CURRENCIES.includes(value)) {
        return res.status(400).json({ success: false, message: "Invalid currency." });
      }
      updates.currency = value;
    }

    if (status !== undefined) {
      const value = String(status);
      if (!CARD_STATUSES.includes(value)) {
        return res.status(400).json({ success: false, message: "Invalid card status." });
      }
      updates.status = value;
    }

    // outstandingAmount is changed only through recorded payments.
    // Any outstandingAmount/availableLimit sent by the client is intentionally ignored.

    const updated = await CreditCard.findOneAndUpdate(
      { _id: req.params.id, user: userId },
      { $set: updates },
      { new: true, runValidators: true }
    );

    return res.status(200).json({
      success: true,
      message: "Credit card updated successfully.",
      card: serialize(updated),
    });
  } catch (error) {
    next(error);
  }
};

const deleteCreditCard = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid credit card ID." });
    }

    const deleted = await CreditCard.findOneAndDelete({ _id: req.params.id, user: userId });
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Credit card not found." });
    }

    return res.status(200).json({
      success: true,
      message: "Credit card deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

const makePayment = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid credit card ID." });
    }

    const { amount, paymentDate, paymentMethod, referenceNumber, notes, accountId } = req.body;

    if (!isPositiveMoney(amount)) {
      return res.status(400).json({
        success: false,
        message: "Payment amount must be greater than zero with at most two decimal places.",
      });
    }

    const value = roundMoney(amount);

    const card = await CreditCard.findOne({ _id: req.params.id, user: userId });
    if (!card) {
      return res.status(404).json({ success: false, message: "Credit card not found." });
    }

    if (card.status !== "Active") {
      return res.status(400).json({
        success: false,
        message: "Payments can only be recorded for active cards.",
      });
    }

    if (value > card.outstandingAmount) {
      return res.status(400).json({
        success: false,
        message: "Payment amount cannot exceed the outstanding balance.",
      });
    }

    let paidDate = new Date();
    if (paymentDate) {
      paidDate = new Date(paymentDate);
      if (Number.isNaN(paidDate.getTime())) {
        return res.status(400).json({ success: false, message: "Invalid payment date." });
      }
    }

    const headerKey = req.headers["idempotency-key"];
    const idempotencyKey =
      typeof headerKey === "string" && headerKey.trim()
        ? headerKey.trim().slice(0, 120)
        : typeof req.body.idempotencyKey === "string" && req.body.idempotencyKey.trim()
          ? req.body.idempotencyKey.trim().slice(0, 120)
          : undefined;

    if (idempotencyKey) {
      const existingPayment = card.payments.find((p) => p.idempotencyKey === idempotencyKey);
      if (existingPayment) {
        return res.status(200).json({
          success: true,
          duplicate: true,
          message: "This payment was already recorded.",
          payment: existingPayment,
          card: serialize(card),
        });
      }
    }

    let paymentAccount = null;
    if (accountId !== undefined && accountId !== null && accountId !== "") {
      if (!isValidObjectId(String(accountId))) {
        return res.status(400).json({ success: false, message: "Invalid payment account ID." });
      }
      paymentAccount = await BankAccount.findOne({ _id: accountId, user: userId });
      if (!paymentAccount) {
        return res.status(404).json({ success: false, message: "Payment account not found." });
      }
      if (paymentAccount.status !== "Active") {
        return res.status(400).json({ success: false, message: "Payment account must be active." });
      }
    }

    // Atomic guarded update: outstanding can never go below zero.
    const updatedCard = await CreditCard.findOneAndUpdate(
      {
        _id: card._id,
        user: userId,
        outstandingAmount: { $gte: value },
      },
      {
        $inc: { outstandingAmount: -value },
        $push: {
          payments: {
            amount: value,
            paymentDate: paidDate,
            paymentMethod: String(paymentMethod || "Bank Transfer").trim().slice(0, 60),
            referenceNumber: String(referenceNumber || "").trim().slice(0, 150),
            notes: String(notes || "").trim().slice(0, 1000),
            accountId: paymentAccount ? paymentAccount._id : null,
            idempotencyKey,
          },
        },
      },
      { new: true, runValidators: true }
    );

    if (!updatedCard) {
      return res.status(400).json({
        success: false,
        message: "Payment could not be processed. Refresh and check the outstanding balance.",
      });
    }

    const payment = updatedCard.payments[updatedCard.payments.length - 1];

    // If a bank account was selected, debit it atomically and record the bank transaction.
    // This is a card repayment, so no expense transaction is created in the main ledger.
    if (paymentAccount) {
      const debited = await BankAccount.findOneAndUpdate(
        {
          _id: paymentAccount._id,
          user: userId,
          status: "Active",
          currentBalance: { $gte: value },
        },
        { $inc: { currentBalance: -value } },
        { new: true }
      );

      if (!debited) {
        // Roll back the card payment if the bank account has insufficient funds.
        await CreditCard.updateOne(
          { _id: updatedCard._id, user: userId },
          {
            $inc: { outstandingAmount: value },
            $pull: { payments: { _id: payment._id } },
          }
        );
        return res.status(400).json({
          success: false,
          message: "Insufficient balance in the selected payment account.",
        });
      }

      await BankTransaction.create({
        user: userId,
        accountId: paymentAccount._id,
        accountName: paymentAccount.accountName,
        date: paidDate,
        description: `Credit card payment - ${updatedCard.cardName}`,
        amount: value,
        type: "debit",
        category: "Credit Card Payment",
        currency: paymentAccount.currency,
        reference: payment.referenceNumber || `CC-${payment._id}`,
        source: "credit-card-payment",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Credit card payment recorded successfully.",
      payment,
      card: serialize(updatedCard),
    });
  } catch (error) {
    next(error);
  }
};

const getPayments = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid credit card ID." });
    }

    const card = await CreditCard.findOne({ _id: req.params.id, user: userId });
    if (!card) {
      return res.status(404).json({ success: false, message: "Credit card not found." });
    }

    const payments = [...card.payments].sort(
      (a, b) => new Date(b.paymentDate) - new Date(a.paymentDate)
    );

    return res.status(200).json({
      success: true,
      count: payments.length,
      payments,
    });
  } catch (error) {
    next(error);
  }
};

const getCardTransactions = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid credit card ID." });
    }

    const card = await CreditCard.findOne({ _id: req.params.id, user: userId }).select("_id");
    if (!card) {
      return res.status(404).json({ success: false, message: "Credit card not found." });
    }

    // Card purchase tracking is not part of the current ledger.
    return res.status(200).json({ success: true, transactions: [] });
  } catch (error) {
    next(error);
  }
};

const getSummary = async (req, res, next) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    const cards = await CreditCard.find({ user: userId }).select(
      "creditLimit outstandingAmount currency status"
    );

    const totalsByCurrency = {};

    for (const card of cards) {
      if (card.status !== "Active") continue;
      const currency = card.currency || "INR";
      if (!totalsByCurrency[currency]) {
        totalsByCurrency[currency] = {
          currency,
          creditLimit: 0,
          outstanding: 0,
          available: 0,
          cards: 0,
        };
      }
      totalsByCurrency[currency].creditLimit = roundMoney(
        totalsByCurrency[currency].creditLimit + card.creditLimit
      );
      totalsByCurrency[currency].outstanding = roundMoney(
        totalsByCurrency[currency].outstanding + card.outstandingAmount
      );
      totalsByCurrency[currency].available = roundMoney(
        totalsByCurrency[currency].available +
          Math.max(0, card.creditLimit - card.outstandingAmount)
      );
      totalsByCurrency[currency].cards += 1;
    }

    return res.status(200).json({
      success: true,
      summary: Object.values(totalsByCurrency),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCreditCards,
  getCreditCardById,
  createCreditCard,
  updateCreditCard,
  deleteCreditCard,
  makePayment,
  getPayments,
  getCardTransactions,
  getSummary,
};
