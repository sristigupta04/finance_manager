"use strict";

const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/auth");
const {
  getBankStatements,
  getBankStatementById,
  uploadBankStatement,
  importBankTransactions,
  getStatementTransactions,
  reconcileStatement,
  getStatementReconciliation,
  deleteBankStatement,
} = require("../controllers/bankStatementController");

router.use(authMiddleware);

router.get("/", getBankStatements);
router.post("/upload", uploadBankStatement);
router.post("/import", importBankTransactions);
router.get("/:id/transactions", getStatementTransactions);
router.post("/:id/reconcile", reconcileStatement);
router.get("/:id/reconciliation", getStatementReconciliation);
router.get("/:id", getBankStatementById);
router.delete("/:id", deleteBankStatement);

module.exports = router;
