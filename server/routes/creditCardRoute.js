const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/auth");
const {
  getCreditCards,
  getCreditCardById,
  createCreditCard,
  updateCreditCard,
  deleteCreditCard,
  makePayment,
  getPayments,
  getCardTransactions,
  getSummary,
} = require("../controllers/creditCardController");

router.use(authMiddleware);

router.get("/", getCreditCards);
router.get("/summary", getSummary);
router.post("/", createCreditCard);
router.get("/:id/payments", getPayments);
router.post("/:id/payments", makePayment);
router.get("/:id/transactions", getCardTransactions);
router.get("/:id", getCreditCardById);
router.put("/:id", updateCreditCard);
router.delete("/:id", deleteCreditCard);

module.exports = router;
