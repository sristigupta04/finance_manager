const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/auth");
const {
  getTransfers,
  getTransferById,
  createTransfer,
  cancelTransfer,
} = require("../controllers/transferController");

router.use(authMiddleware);

router.get("/", getTransfers);
router.post("/", createTransfer);
router.get("/:id", getTransferById);
router.post("/:id/cancel", cancelTransfer);
router.patch("/:id/cancel", cancelTransfer);

module.exports = router;
