"use strict";

const mongoose = require("mongoose");

const reconciliationRowSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    status: {
      type: String,
      enum: ["Matched", "Unmatched", "Missing in Bank Statement"],
      required: true,
    },
    bankTransaction: { type: mongoose.Schema.Types.Mixed, default: null },
    appTransaction: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { _id: false }
);

const reconciliationSchema = new mongoose.Schema(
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
    statementId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BankStatement",
      default: null,
    },
    accountName: { type: String, default: "", trim: true, maxlength: 150 },
    currency: { type: String, default: "INR" },
    status: {
      type: String,
      enum: ["Reconciled", "Needs Review"],
      default: "Needs Review",
    },
    matchedCount: { type: Number, default: 0, min: 0 },
    unmatchedCount: { type: Number, default: 0, min: 0 },
    missingCount: { type: Number, default: 0, min: 0 },
    rows: { type: [reconciliationRowSchema], default: [] },
    notes: { type: String, default: "", trim: true, maxlength: 1000 },
    completedAt: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now },
    savedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

reconciliationSchema.index({ user: 1, createdAt: -1 });
reconciliationSchema.index({ user: 1, accountId: 1, statementId: 1 });

module.exports =
  mongoose.models.Reconciliation ||
  mongoose.model("Reconciliation", reconciliationSchema);
