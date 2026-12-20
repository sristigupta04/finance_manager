const mongoose = require("mongoose");

const bankAccountSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    accountName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    bankName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    accountType: {
      type: String,
      enum: ["Savings", "Current", "Salary", "Business", "Cash", "Cash Wallet", "Fixed Deposit", "Other"],
      default: "Savings",
    },
    // Only the last four digits are stored. Full account numbers are never saved.
    lastFour: {
      type: String,
      default: "",
      validate: {
        validator(value) {
          return !value || /^\d{4}$/.test(value);
        },
        message: "Last four digits must be exactly 4 digits.",
      },
    },
    openingBalance: {
      type: Number,
      default: 0,
      min: 0,
    },
    currentBalance: {
      type: Number,
      default: 0,
    },
    currency: {
      type: String,
      enum: ["INR", "USD", "EUR", "GBP"],
      default: "INR",
    },
    status: {
      type: String,
      enum: ["Active", "Inactive", "Archived"],
      default: "Active",
    },
    notes: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000,
    },
  },
  { timestamps: true }
);

bankAccountSchema.index({ user: 1, status: 1, createdAt: -1 });
bankAccountSchema.index({ user: 1, bankName: 1, lastFour: 1, accountType: 1 });

module.exports =
  mongoose.models.BankAccount || mongoose.model("BankAccount", bankAccountSchema);
