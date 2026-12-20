"use strict";

const mongoose = require("mongoose");

const statementTransactionSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true },
    description: { type: String, required: true, trim: true, maxlength: 500 },
    amount: { type: Number, required: true, min: 0.01 },
    type: { type: String, enum: ["credit", "debit"], required: true },
    reference: { type: String, default: "", trim: true, maxlength: 150 },
    balance: { type: Number, default: null },
    currency: { type: String, default: "INR" },
  },
  { _id: true }
);

const bankStatementSchema = new mongoose.Schema(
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
    accountName: { type: String, default: "", trim: true, maxlength: 150 },
    fileName: { type: String, required: true, trim: true, maxlength: 200 },
    fileNameKey: { type: String, trim: true, maxlength: 200, lowercase: true },
    fileSize: { type: Number, default: 0, min: 0 },
    statementDate: { type: Date, default: Date.now },
    periodStart: { type: Date, default: null },
    periodEnd: { type: Date, default: null },
    currency: { type: String, default: "INR" },
    status: {
      type: String,
      enum: ["Imported", "Partially Imported", "Reconciled"],
      default: "Imported",
    },
    transactionCount: { type: Number, default: 0, min: 0 },
    importedTransactions: { type: Number, default: 0, min: 0 },
    skippedDuplicates: { type: Number, default: 0, min: 0 },
    notes: { type: String, default: "", trim: true, maxlength: 1000 },
    transactions: { type: [statementTransactionSchema], default: [] },
    uploadedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// One statement file per account per user, to block duplicate imports.
// fileNameKey is the lower-case file name, so "June.csv" and "june.csv" collide.
bankStatementSchema.index(
  { user: 1, accountId: 1, fileNameKey: 1 },
  { unique: true, partialFilterExpression: { fileNameKey: { $type: "string" } } }
);
bankStatementSchema.index({ user: 1, uploadedAt: -1 });

module.exports =
  mongoose.models.BankStatement ||
  mongoose.model("BankStatement", bankStatementSchema);
