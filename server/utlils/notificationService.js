"use strict";

const mongoose = require("mongoose");
const Notification = require("../models/notification");
const Budget = require("../models/Budget");
const Transaction = require("../models/Transaction");
const RecurringTransaction = require("../models/RecurringTransaction");
const Saving = require("../models/saving");

const IST_OFFSET_MS = 330 * 60 * 1000;

const formatMoney = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const roundMoney = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;

function getIstParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);

  const values = {};
  for (const part of parts) {
    if (part.type !== "literal") values[part.type] = Number(part.value);
  }

  return { year: values.year, month: values.month, day: values.day };
}

// UTC bounds for a calendar month in India Standard Time.
function getIstMonthRange(year, month) {
  return {
    start: new Date(Date.UTC(year, month - 1, 1) - IST_OFFSET_MS),
    end: new Date(Date.UTC(year, month, 1) - IST_OFFSET_MS),
  };
}

async function createNotification({
  userId,
  title,
  message,
  type = "info",
  link = "",
  dedupeKey,
}) {
  try {
    if (!userId || !title || !message) return null;

    const payload = {
      user: userId,
      title: String(title).slice(0, 150),
      message: String(message).slice(0, 1000),
      type,
      link,
    };

    if (dedupeKey) {
      return await Notification.findOneAndUpdate(
        { user: userId, dedupeKey },
        { $setOnInsert: { ...payload, dedupeKey, isRead: false } },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      );
    }

    return await Notification.create(payload);
  } catch (error) {
    // Notifications are helpful side effects. They must never fail a money action.
    if (error?.code !== 11000) {
      console.error("Create notification failed:", error.message);
    }
    return null;
  }
}

async function removeNotification(userId, dedupeKey) {
  try {
    await Notification.deleteOne({ user: userId, dedupeKey });
  } catch (error) {
    console.error("Remove notification failed:", error.message);
  }
}

async function notifyTransactionCreated(userId, transaction) {
  if (!transaction) return;

  const isIncome = transaction.type === "income";

  await createNotification({
    userId,
    title: isIncome ? "Income recorded" : "Expense recorded",
    message: `${formatMoney(transaction.amount)} for ${transaction.category} was added as "${transaction.title}".`,
    type: "transaction",
    link: "/transactions",
    dedupeKey: `transaction:${transaction._id}`,
  });
}

async function checkBudgetAlertsForMonth(userId, year, month) {
  if (!userId) return;

  const budgets = await Budget.find({ user: userId, year, month });
  if (budgets.length === 0) return;

  const { start, end } = getIstMonthRange(year, month);
  const expenses = await Transaction.find({
    user: userId,
    type: "expense",
    date: { $gte: start, $lt: end },
  })
    .select("category amount")
    .lean();

  const spentByCategory = new Map();
  for (const item of expenses) {
    const key = String(item.category || "").trim().toLowerCase();
    spentByCategory.set(key, roundMoney((spentByCategory.get(key) || 0) + Number(item.amount || 0)));
  }

  for (const budget of budgets) {
    const limit = roundMoney(budget.limit || 0);
    if (limit <= 0) continue;

    const spent = spentByCategory.get(String(budget.category || "").trim().toLowerCase()) || 0;
    const usage = (spent / limit) * 100;
    const warningKey = `budget:${budget._id}:${year}-${month}:warning`;
    const overKey = `budget:${budget._id}:${year}-${month}:over`;

    if (usage >= 100) {
      await removeNotification(userId, warningKey);
      await createNotification({
        userId,
        title: `${budget.category} budget exceeded`,
        message: `You spent ${formatMoney(spent)} against a ${formatMoney(limit)} budget for ${budget.category}. You are over by ${formatMoney(spent - limit)}.`,
        type: "warning",
        link: "/budgets",
        dedupeKey: overKey,
      });
    } else if (usage >= 80) {
      await removeNotification(userId, overKey);
      await createNotification({
        userId,
        title: `${budget.category} budget is nearly full`,
        message: `You used ${usage.toFixed(0)}% of your ${formatMoney(limit)} ${budget.category} budget. ${formatMoney(limit - spent)} remains.`,
        type: "budget",
        link: "/budgets",
        dedupeKey: warningKey,
      });
    } else {
      await Promise.all([
        removeNotification(userId, warningKey),
        removeNotification(userId, overKey),
      ]);
    }
  }
}

async function checkMonthlyOverspend(userId, year, month) {
  const { start, end } = getIstMonthRange(year, month);

  const [result] = await Transaction.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(userId),
        date: { $gte: start, $lt: end },
      },
    },
    {
      $group: {
        _id: null,
        income: {
          $sum: { $cond: [{ $eq: ["$type", "income"] }, "$amount", 0] },
        },
        expense: {
          $sum: { $cond: [{ $eq: ["$type", "expense"] }, "$amount", 0] },
        },
      },
    },
  ]);

  const income = roundMoney(result?.income || 0);
  const expense = roundMoney(result?.expense || 0);
  const key = `overspend:${year}-${month}`;

  if (income > 0 && expense > income) {
    await createNotification({
      userId,
      title: "Monthly spending is above income",
      message: `Expenses are ${formatMoney(expense - income)} higher than recorded income this month. Review flexible spending and recurring payments.`,
      type: "warning",
      link: "/reports",
      dedupeKey: key,
    });
  } else {
    await removeNotification(userId, key);
  }
}

async function checkRecurringReminders(userId) {
  const now = new Date();
  const horizon = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

  const records = await RecurringTransaction.find({
    user: userId,
    isActive: true,
    nextDueDate: { $lte: horizon },
  }).lean();

  for (const record of records) {
    const due = new Date(record.nextDueDate);
    if (Number.isNaN(due.getTime())) continue;

    const dueKey = due.toISOString().slice(0, 10);
    const dedupeKey = `recurring-reminder:${record._id}:${dueKey}`;
    const msPerDay = 24 * 60 * 60 * 1000;
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dueStart = new Date(due.getFullYear(), due.getMonth(), due.getDate());
    const dayDiff = Math.round((dueStart - todayStart) / msPerDay);

    let timing = `due on ${due.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`;
    if (dayDiff < 0) timing = "overdue";
    else if (dayDiff === 0) timing = "due today";
    else if (dayDiff === 1) timing = "due tomorrow";
    else if (dayDiff > 1) timing = `due in ${dayDiff} days`;

    const isIncome = record.type === "income";

    await createNotification({
      userId,
      title: `${isIncome ? "Recurring income" : "Recurring payment"} ${timing}`,
      message: `${record.title} (${formatMoney(record.amount)}) is ${timing}. Review it in Recurring Transactions.`,
      type: "budget",
      link: "/recurring",
      dedupeKey,
    });
  }
}

async function checkCompletedGoals(userId) {
  const goals = await Saving.find({ user: userId }).lean();

  for (const goal of goals) {
    if (Number(goal.saved || 0) >= Number(goal.target || 0) && Number(goal.target || 0) > 0) {
      await createNotification({
        userId,
        title: "Savings goal completed",
        message: `You reached your goal "${goal.name}" and saved ${formatMoney(goal.saved)}.`,
        type: "success",
        link: "/saving-goals",
        dedupeKey: `saving-complete:${goal._id}`,
      });
    }
  }
}

async function syncNotifications(userId) {
  if (!userId) return;

  const { year, month } = getIstParts();

  const tasks = [
    checkBudgetAlertsForMonth(userId, year, month),
    checkMonthlyOverspend(userId, year, month),
    checkRecurringReminders(userId),
    checkCompletedGoals(userId),
  ];

  const results = await Promise.allSettled(tasks);
  for (const result of results) {
    if (result.status === "rejected") {
      console.error("Notification sync failed:", result.reason?.message || result.reason);
    }
  }
}

module.exports = {
  createNotification,
  notifyTransactionCreated,
  checkBudgetAlertsForMonth,
  syncNotifications,
  getIstParts,
  getIstMonthRange,
};
