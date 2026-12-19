const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/auth");
const {
  getBankTransactions,
  getBankTransactionById,
  getTransactionsByAccount,
  createBankTransaction,
  updateBankTransaction,
  deleteBankTransaction,
  markBankTransactionMatched,
  getBankTransactionSummary,
} = require("../controllers/bankTransactionController");

router.use(authMiddleware);

router.get("/", getBankTransactions);
router.get("/summary", getBankTransactionSummary);
router.get("/account/:accountId", getTransactionsByAccount);
router.post("/", createBankTransaction);
router.get("/:id", getBankTransactionById);
router.put("/:id", updateBankTransaction);
router.patch("/:id/match", markBankTransactionMatched);
router.delete("/:id", deleteBankTransaction);

module.exports = router;
