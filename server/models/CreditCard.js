const mongoose = require("mongoose");

const cardPaymentSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 0.01 },
    paymentDate: { type: Date, default: Date.now },
    paymentMethod: { type: String, default: "Bank Transfer", trim: true, maxlength: 60 },
    referenceNumber: { type: String, default: "", trim: true, maxlength: 150 },
    notes: { type: String, default: "", trim: true, maxlength: 1000 },
    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BankAccount",
      default: null,
    },
    idempotencyKey: { type: String, default: undefined },
  },
  { timestamps: true }
);

const creditCardSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    cardName: { type: String, required: true, trim: true, maxlength: 100 },
    bankName: { type: String, required: true, trim: true, maxlength: 100 },
    // Only the last four digits are stored. Full card numbers and CVV are never saved.
    lastFourDigits: {
      type: String,
      required: true,
      validate: {
        validator(value) {
          return /^\d{4}$/.test(String(value));
        },
        message: "Last four digits must be exactly 4 digits.",
      },
    },
    cardType: { type: String, default: "Credit", trim: true, maxlength: 40 },
    creditLimit: { type: Number, required: true, min: 0.01 },
    outstandingAmount: { type: Number, default: 0, min: 0 },
    minimumDue: { type: Number, default: 0, min: 0 },
    statementDate: { type: String, default: "" },
    dueDate: { type: String, default: "" },
    currency: {
      type: String,
      enum: ["INR", "USD", "EUR", "GBP"],
      default: "INR",
    },
    status: {
      type: String,
      enum: ["Active", "Blocked", "Archived"],
      default: "Active",
    },
    payments: { type: [cardPaymentSchema], default: [] },
  },
  { timestamps: true }
);

creditCardSchema.index({ user: 1, status: 1, createdAt: -1 });

module.exports =
  mongoose.models.CreditCard || mongoose.model("CreditCard", creditCardSchema);
