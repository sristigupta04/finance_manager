const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/auth");
const {
  getBankAccounts,
  getBankAccountById,
  createBankAccount,
  updateBankAccount,
  deleteBankAccount,
  getBankAccountTransactions,
  getBankAccountBalance,
} = require("../controllers/bankAccountController");

router.use(authMiddleware);

router.get("/", getBankAccounts);
router.post("/", createBankAccount);
router.get("/:id/transactions", getBankAccountTransactions);
router.get("/:id/balance", getBankAccountBalance);
router.get("/:id", getBankAccountById);
router.put("/:id", updateBankAccount);
router.delete("/:id", deleteBankAccount);

module.exports = router;
