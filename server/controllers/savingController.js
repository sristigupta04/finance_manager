
const mongoose = require("mongoose");
const Saving = require("../models/saving");
const { createNotification } = require("../utlils/notificationService");

// GET /api/saving-goals
const getSavingGoals = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const goals = await Saving.find({ user: userId }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: goals.length,
      goals,
    });
  } catch (error) {
    console.error("Get saving goals error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch saving goals",
    });
  }
};

// POST /api/saving-goals
const createSavingGoal = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { name, target, saved = 0, deadline } = req.body;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    if (!name?.trim() || target === undefined) {
      return res.status(400).json({
        success: false,
        message: "Goal name and target amount are required",
      });
    }

    const targetAmount = Number(target);
    const savedAmount = Number(saved);

    if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Target must be greater than zero",
      });
    }

    if (
      !Number.isFinite(savedAmount) ||
      savedAmount < 0 ||
      savedAmount > targetAmount
    ) {
      return res.status(400).json({
        success: false,
        message: "Saved amount must be between zero and target",
      });
    }

    let parsedDeadline = null;

    if (deadline) {
      parsedDeadline = new Date(deadline);

      if (Number.isNaN(parsedDeadline.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid deadline",
        });
      }
    }

    const goal = await Saving.create({
      user: userId,
      name: name.trim(),
      target: targetAmount,
      saved: savedAmount,
      deadline: parsedDeadline,
    });

    return res.status(201).json({
      success: true,
      message: "Saving goal created successfully",
      goal,
    });
  } catch (error) {
    console.error("Create saving goal error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create saving goal",
    });
  }
};

// PUT /api/saving-goals/:id
const updateSavingGoal = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    const { name, target, saved, deadline } = req.body;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid saving goal ID",
      });
    }

    const goal = await Saving.findOne({ _id: id, user: userId });

    if (!goal) {
      return res.status(404).json({
        success: false,
        message: "Saving goal not found",
      });
    }

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Goal name cannot be empty",
        });
      }
      goal.name = name.trim();
    }

    if (target !== undefined) {
      const amount = Number(target);

      if (!Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({
          success: false,
          message: "Target must be greater than zero",
        });
      }
      goal.target = amount;
    }

    if (saved !== undefined) {
      const amount = Number(saved);

      if (!Number.isFinite(amount) || amount < 0) {
        return res.status(400).json({
          success: false,
          message: "Saved amount cannot be negative",
        });
      }
      goal.saved = amount;
    }

    if (goal.saved > goal.target) {
      return res.status(400).json({
        success: false,
        message: "Saved amount cannot exceed the target",
      });
    }

    if (deadline !== undefined) {
      if (deadline === null || deadline === "") {
        goal.deadline = null;
      } else {
        const parsedDeadline = new Date(deadline);

        if (Number.isNaN(parsedDeadline.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid deadline",
          });
        }

        goal.deadline = parsedDeadline;
      }
    }

    await goal.save();

    return res.status(200).json({
      success: true,
      message: "Saving goal updated successfully",
      goal,
    });
  } catch (error) {
    console.error("Update saving goal error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update saving goal",
    });
  }
};

// DELETE /api/saving-goals/:id
const deleteSavingGoal = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid saving goal ID",
      });
    }

    const goal = await Saving.findOneAndDelete({
      _id: id,
      user: userId,
    });

    if (!goal) {
      return res.status(404).json({
        success: false,
        message: "Saving goal not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Saving goal deleted successfully",
    });
  } catch (error) {
    console.error("Delete saving goal error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete saving goal",
    });
  }
};

// POST /api/saving-goals/:id/contributions
// Atomically adds a contribution and keeps a persistent history entry.
const addContribution = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid saving goal ID",
      });
    }

    const numericAmount = Number(req.body.amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Contribution amount must be greater than zero",
      });
    }

    const amount = Math.round((numericAmount + Number.EPSILON) * 100) / 100;

    if (Math.abs(amount - numericAmount) > 1e-9) {
      return res.status(400).json({
        success: false,
        message: "Contribution amount can have at most two decimal places",
      });
    }

    const contribution = {
      _id: new mongoose.Types.ObjectId(),
      amount,
      date: new Date(),
      note:
        typeof req.body.note === "string"
          ? req.body.note.trim().slice(0, 500)
          : "",
    };

    const goal = await Saving.findOneAndUpdate(
      {
        _id: id,
        user: userId,
        $expr: { $lte: [{ $add: ["$saved", amount] }, "$target"] },
      },
      {
        $inc: { saved: amount },
        $push: { contributions: contribution },
      },
      { new: true, runValidators: true }
    );

    if (!goal) {
      const existing = await Saving.findOne({ _id: id, user: userId });

      if (!existing) {
        return res.status(404).json({
          success: false,
          message: "Saving goal not found",
        });
      }

      return res.status(400).json({
        success: false,
        message: `Contribution cannot exceed the remaining ${Math.max(
          0,
          Number(existing.target || 0) - Number(existing.saved || 0)
        ).toFixed(2)} on this goal`,
      });
    }

    const completed = Number(goal.saved) >= Number(goal.target);

    await createNotification({
      userId,
      title: completed ? "Savings goal completed" : "Savings contribution added",
      message: completed
        ? `You reached your goal "${goal.name}" and saved ${formatCurrency(goal.saved)}.`
        : `${formatCurrency(amount)} was added to "${goal.name}". ${formatCurrency(
            Math.max(0, Number(goal.target) - Number(goal.saved))
          )} remains.`,
      type: "saving",
      link: "/saving-goals",
      dedupeKey: completed ? `saving-complete:${goal._id}` : undefined,
    });

    return res.status(201).json({
      success: true,
      message: completed
        ? "Goal completed! Contribution added successfully"
        : "Contribution added successfully",
      goal,
      contribution,
    });
  } catch (error) {
    console.error("Add saving contribution error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to add contribution",
    });
  }
};

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

module.exports = {
  getSavingGoals,
  createSavingGoal,
  updateSavingGoal,
  deleteSavingGoal,
  addContribution,
};
