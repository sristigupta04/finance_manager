const express = require("express");
const router = express.Router();

const {
  createSavingGoal,
  getSavingGoals,
  updateSavingGoal,
  deleteSavingGoal,
} = require("../controllers/savingController");

const authMiddleware = require("../middleware/auth");

router.use(authMiddleware);

router.get("/", getSavingGoals);
router.post("/", createSavingGoal);
router.put("/:id", updateSavingGoal);
router.delete("/:id", deleteSavingGoal);

module.exports = router;