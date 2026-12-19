const mongoose = require("mongoose");

const bankTransactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BankAccount",
      required: true,
      index: true,
    },
    accountName: {
      type: String,
      default: "",
      trim: true,
      maxlength: 150,
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    type: {
      type: String,
      enum: ["credit", "debit"],
      required: true,
    },
    category: {
      type: String,
      default: "Bank Statement",
      trim: true,
      maxlength: 80,
    },
    currency: {
      type: String,
      enum: ["INR", "USD", "EUR", "GBP"],
      default: "INR",
    },
    reference: {
      type: String,
      default: "",
      trim: true,
      maxlength: 150,
    },
    source: {
      type: String,
      default: "manual",
      trim: true,
      maxlength: 60,
    },
    statementId: {
      type: String,
      default: "",
      trim: true,
      maxlength: 100,
    },
    status: {
      type: String,
      enum: ["Completed", "Pending", "Failed"],
      default: "Completed",
    },
    matchStatus: {
      type: String,
      enum: ["unmatched", "matched"],
      default: "unmatched",
    },
    matchedTransactionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Transaction",
      default: null,
    },
    // Deterministic key used to block duplicate imports.
    importKey: {
      type: String,
      default: undefined,
    },
  },
  { timestamps: true }
);

bankTransactionSchema.index({ user: 1, accountId: 1, date: -1, createdAt: -1 });
bankTransactionSchema.index(
  { user: 1, importKey: 1 },
  {
    unique: true,
    partialFilterExpression: { importKey: { $type: "string" } },
  }
);

module.exports =
  mongoose.models.BankTransaction ||
  mongoose.model("BankTransaction", bankTransactionSchema);
