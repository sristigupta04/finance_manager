"use strict";

const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/auth");
const {
  getReconciliations,
  getReconciliationSummary,
  getUnmatchedBankTransactions,
  startReconciliation,
  getReconciliationById,
  getReconciliationMatches,
  matchTransactions,
  unmatchTransaction,
  completeReconciliation,
  deleteReconciliation,
} = require("../controllers/reconciliationController");

router.use(authMiddleware);

router.get("/", getReconciliations);
router.get("/summary", getReconciliationSummary);
router.get("/unmatched", getUnmatchedBankTransactions);
router.post("/start", startReconciliation);
router.post("/match", matchTransactions);
router.patch("/matches/:matchId/unmatch", unmatchTransaction);
router.get("/:id/matches", getReconciliationMatches);
router.post("/:id/complete", completeReconciliation);
router.get("/:id", getReconciliationById);
router.delete("/:id", deleteReconciliation);

module.exports = router;
