const mongoose = require("mongoose");

const transferSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    fromAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BankAccount",
      required: true,
    },
    toAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BankAccount",
      required: true,
    },
    fromAccountName: { type: String, default: "", trim: true, maxlength: 150 },
    toAccountName: { type: String, default: "", trim: true, maxlength: 150 },
    amount: { type: Number, required: true, min: 0.01 },
    currency: {
      type: String,
      enum: ["INR", "USD", "EUR", "GBP"],
      default: "INR",
    },
    date: { type: Date, required: true, default: Date.now },
    reference: { type: String, default: "", trim: true, maxlength: 150 },
    notes: { type: String, default: "", trim: true, maxlength: 1000 },
    status: {
      type: String,
      enum: ["Pending", "Completed", "Failed", "Cancelled"],
      default: "Pending",
    },
    idempotencyKey: { type: String, default: undefined },
  },
  { timestamps: true }
);

transferSchema.index({ user: 1, date: -1, createdAt: -1 });
transferSchema.index(
  { user: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: "string" } },
  }
);

module.exports =
  mongoose.models.Transfer || mongoose.model("Transfer", transferSchema);
