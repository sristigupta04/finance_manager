"use strict";

const cron = require("node-cron");
const RecurringTransaction = require("../models/RecurringTransaction");
const Transaction = require("../models/Transaction");
const { createNotification } = require("./notificationService");

// Creates the next transaction for every active recurring schedule that is due.
// Safe to run many times: each occurrence uses a unique occurrenceKey.

function getNextDueDate(date, frequency) {
  const next = new Date(date);

  if (frequency === "daily") {
    next.setDate(next.getDate() + 1);
  } else if (frequency === "weekly") {
    next.setDate(next.getDate() + 7);
  } else if (frequency === "monthly") {
    const originalDay = next.getDate();
    next.setDate(1);
    next.setMonth(next.getMonth() + 1);
    const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
    next.setDate(Math.min(originalDay, lastDay));
  } else if (frequency === "yearly") {
    const originalMonth = next.getMonth();
    const originalDay = next.getDate();
    next.setDate(1);
    next.setFullYear(next.getFullYear() + 1);
    next.setMonth(originalMonth);
    const lastDay = new Date(next.getFullYear(), originalMonth + 1, 0).getDate();
    next.setDate(Math.min(originalDay, lastDay));
  }

  return next;
}

const MAX_CATCH_UP_OCCURRENCES = 24;

async function processDueRecurring(now = new Date()) {
  const dueRecords = await RecurringTransaction.find({
    isActive: true,
    nextDueDate: { $lte: now },
  });

  let generated = 0;

  for (const record of dueRecords) {
    let dueDate = new Date(record.nextDueDate);

    if (Number.isNaN(dueDate.getTime())) continue;

    for (let step = 0; step < MAX_CATCH_UP_OCCURRENCES; step += 1) {
      if (!record.isActive) break;
      if (dueDate > now) break;
      if (record.endDate && dueDate > new Date(record.endDate)) {
        await RecurringTransaction.updateOne(
          { _id: record._id, nextDueDate: dueDate },
          { $set: { isActive: false } }
        );
        break;
      }

      const occurrenceKey = `${record._id}:${dueDate.toISOString().slice(0, 10)}`;

      try {
        const result = await Transaction.updateOne(
          { user: record.user, occurrenceKey },
          {
            $setOnInsert: {
              user: record.user,
              title: record.title,
              amount: record.amount,
              type: record.type,
              category: record.category,
              date: dueDate,
              note: record.note || "",
              recurringId: record._id,
              occurrenceKey,
            },
          },
          { upsert: true }
        );

        if (result.upsertedCount > 0) {
          generated += 1;

          createNotification({
            userId: record.user,
            title: record.type === "income" ? "Recurring income recorded" : "Recurring payment recorded",
            message: `${record.title} (${Number(record.amount).toFixed(2)}) was added from your ${record.frequency} schedule.`,
            type: "transaction",
            link: "/transactions",
            dedupeKey: `recurring-paid:${occurrenceKey}`,
          }).catch(() => {});
        }
      } catch (error) {
        // A duplicate key error means another worker created it already.
        if (error.code !== 11000) throw error;
      }

      const nextDueDate = getNextDueDate(dueDate, record.frequency);
      const updates = {
        lastGeneratedDate: dueDate,
        nextDueDate,
      };

      if (record.endDate && nextDueDate > new Date(record.endDate)) {
        updates.isActive = false;
      }

      const updated = await RecurringTransaction.findOneAndUpdate(
        { _id: record._id, nextDueDate: dueDate, isActive: true },
        { $set: updates },
        { new: true }
      );

      if (!updated) break;

      record.nextDueDate = updated.nextDueDate;
      record.isActive = updated.isActive;
      dueDate = nextDueDate;
    }
  }

  return { checked: dueRecords.length, generated };
}

function startRecurringScheduler() {
  if (process.env.ENABLE_SCHEDULER === "false") {
    return null;
  }

  const run = async () => {
    try {
      const result = await processDueRecurring(new Date());
      if (result.generated > 0) {
        console.log(
          `Recurring scheduler: generated ${result.generated} transaction(s).`
        );
      }
    } catch (error) {
      console.error("Recurring scheduler error:", error.message);
    }
  };

  // Hourly while the server runs, plus one catch-up run at startup.
  const task = cron.schedule("0 * * * *", run);
  setTimeout(run, 3000);

  return task;
}

module.exports = {
  processDueRecurring,
  startRecurringScheduler,
  getNextDueDate,
};
