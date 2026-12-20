import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Target,
  Plus,
  Trash2,
  Wallet,
  CheckCircle2,
  TrendingUp,
  Loader2,
  Pencil,
  X,
  CalendarDays,
  History,
  Coins,
  AlertCircle,
  Clock,
  RefreshCw,
  Flag,
  BadgeCheck,
} from "lucide-react";

import {
  getSavingGoals,
  createSavingGoal,
  updateSavingGoal,
  deleteSavingGoal,
  addSavingContribution,
} from "../services/savingService";
import formatCurrency from "../utils/formatCurrency";
import ConfirmDialog from "../components/common/ConfirmDialog";

const toPaise = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number * 100) : 0;
};

const fromPaise = (value) => (Number(value) || 0) / 100;

const localDateString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const deadlineInputValue = (value) => {
  if (!value) return "";
  const text = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : localDateString(date);
};

const formatDate = (value) => {
  if (!value) return "";
  const text = String(value);
  let date;
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) {
    const [year, month, day] = text.slice(0, 10).split("-").map(Number);
    date = new Date(year, month - 1, day);
  } else {
    date = new Date(value);
  }
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

const daysUntilDeadline = (value) => {
  const dateValue = deadlineInputValue(value);
  if (!dateValue) return null;
  const [year, month, day] = dateValue.split("-").map(Number);
  const deadline = new Date(year, month - 1, day);
  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (Number.isNaN(deadline.getTime())) return null;
  return Math.round((deadline - todayStart) / 86400000);
};

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

const sortContributions = (contributions) =>
  [...(Array.isArray(contributions) ? contributions : [])].sort(
    (a, b) => new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0)
  );

function GoalProgress({ percentage, completed }) {
  return (
    <div
      className="h-2 overflow-hidden rounded-full bg-slate-100"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percentage)}
    >
      <div
        className={`h-full rounded-full transition-all duration-500 ${
          completed ? "bg-emerald-500" : percentage >= 60 ? "bg-emerald-600" : "bg-sky-500"
        }`}
        style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
      />
    </div>
  );
}

export default function SavingGoals() {
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [goalForm, setGoalForm] = useState({ name: "", target: "", saved: "", deadline: "" });
  const [goalFormError, setGoalFormError] = useState("");
  const [savingGoal, setSavingGoal] = useState(false);

  const [contributionGoal, setContributionGoal] = useState(null);
  const [contributionForm, setContributionForm] = useState({ amount: "", note: "" });
  const [contributionError, setContributionError] = useState("");
  const [savingContribution, setSavingContribution] = useState(false);

  const [historyGoal, setHistoryGoal] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchGoals = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const list = await getSavingGoals();
      setGoals(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load saving goals from the server."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  // Keep the history drawer in sync when a contribution is added or edited.
  useEffect(() => {
    if (!historyGoal) return;
    const fresh = goals.find(
      (item) => String(item._id || item.id) === String(historyGoal._id || historyGoal.id)
    );
    if (fresh) setHistoryGoal(fresh);
  }, [goals, historyGoal]);

  useEffect(() => {
    if (!historyGoal) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleEscape = (event) => {
      if (event.key === "Escape" && !savingContribution) setHistoryGoal(null);
    };
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [historyGoal, savingContribution]);

  const summary = useMemo(() => {
    const totalTargetPaise = goals.reduce((sum, goal) => sum + toPaise(goal.target), 0);
    const totalSavedPaise = goals.reduce((sum, goal) => sum + toPaise(goal.saved), 0);
    const completed = goals.filter(
      (goal) => Number(goal.target) > 0 && Number(goal.saved) >= Number(goal.target)
    ).length;

    return {
      totalTargetPaise,
      totalSavedPaise,
      remainingPaise: Math.max(0, totalTargetPaise - totalSavedPaise),
      completed,
      progress:
        totalTargetPaise > 0 ? Math.min(100, (totalSavedPaise / totalTargetPaise) * 100) : 0,
    };
  }, [goals]);

  const openCreateGoal = () => {
    setEditingGoal(null);
    setGoalForm({ name: "", target: "", saved: "", deadline: "" });
    setGoalFormError("");
    setGoalModalOpen(true);
  };

  const openEditGoal = (goal) => {
    setEditingGoal(goal);
    setGoalForm({
      name: goal.name || "",
      target: goal.target != null ? String(goal.target) : "",
      saved: goal.saved != null ? String(goal.saved) : "0",
      deadline: deadlineInputValue(goal.deadline),
    });
    setGoalFormError("");
    setGoalModalOpen(true);
  };

  const closeGoalModal = () => {
    if (savingGoal) return;
    setGoalModalOpen(false);
    setEditingGoal(null);
    setGoalFormError("");
  };

  const handleGoalSubmit = async (event) => {
    event.preventDefault();
    if (savingGoal) return;

    setGoalFormError("");
    const name = goalForm.name.trim();
    const targetAmount = Number(goalForm.target);
    const savedAmount = Number(goalForm.saved || 0);

    if (!name) {
      setGoalFormError("Enter a name for this goal.");
      return;
    }

    if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
      setGoalFormError("Target amount must be greater than zero.");
      return;
    }

    if (!Number.isFinite(savedAmount) || savedAmount < 0) {
      setGoalFormError("Current saved amount cannot be negative.");
      return;
    }

    if (savedAmount > targetAmount) {
      setGoalFormError("Current saved amount cannot be more than the target.");
      return;
    }

    if (goalForm.deadline) {
      const deadlineDate = new Date(`${goalForm.deadline}T00:00:00`);
      if (Number.isNaN(deadlineDate.getTime())) {
        setGoalFormError("Choose a valid target date.");
        return;
      }
    }

    setSavingGoal(true);

    try {
      let result;

      if (editingGoal) {
        const id = editingGoal._id || editingGoal.id;
        result = await updateSavingGoal(id, {
          name,
          target: targetAmount,
          deadline: goalForm.deadline || null,
        });
      } else {
        result = await createSavingGoal({
          name,
          target: targetAmount,
          saved: savedAmount,
          deadline: goalForm.deadline || null,
        });
      }

      if (result) {
        setGoals((previous) => {
          const id = result._id || result.id;
          const exists = previous.some((item) => String(item._id || item.id) === String(id));
          if (exists) {
            return previous.map((item) =>
              String(item._id || item.id) === String(id) ? { ...item, ...result } : item
            );
          }
          return [result, ...previous];
        });
      } else {
        await fetchGoals();
      }

      setNotice(
        editingGoal
          ? `"${name}" was updated.`
          : `"${name}" was created. Add a contribution any time to track progress.`
      );
      setGoalModalOpen(false);
      setEditingGoal(null);
    } catch (err) {
      setGoalFormError(getErrorMessage(err, "Unable to save this saving goal."));
    } finally {
      setSavingGoal(false);
    }
  };

  const openContribution = (goal) => {
    setContributionGoal(goal);
    setContributionForm({ amount: "", note: "" });
    setContributionError("");
  };

  const closeContribution = () => {
    if (savingContribution) return;
    setContributionGoal(null);
    setContributionError("");
  };

  const remainingForContribution = useMemo(() => {
    if (!contributionGoal) return 0;
    return Math.max(
      0,
      (toPaise(contributionGoal.target) - toPaise(contributionGoal.saved)) / 100
    );
  }, [contributionGoal]);

  const handleContributionSubmit = async (event) => {
    event.preventDefault();
    if (!contributionGoal || savingContribution) return;

    setContributionError("");
    const amount = Number(contributionForm.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setContributionError("Enter a contribution amount greater than zero.");
      return;
    }

    if (Math.round(amount * 100) !== Math.round(amount * 10000) / 100) {
      setContributionError("Use at most two decimal places.");
      return;
    }

    const remainingPaise =
      toPaise(contributionGoal.target) - toPaise(contributionGoal.saved);
    if (toPaise(amount) > remainingPaise) {
      setContributionError(
        `Contribution cannot exceed the remaining ${formatCurrency(fromPaise(remainingPaise))}.`
      );
      return;
    }

    setSavingContribution(true);

    try {
      const id = contributionGoal._id || contributionGoal.id;
      const response = await addSavingContribution(id, {
        amount,
        note: contributionForm.note.trim(),
      });
      const updatedGoal = response?.goal;

      if (updatedGoal) {
        setGoals((previous) =>
          previous.map((item) =>
            String(item._id || item.id) === String(id) ? { ...item, ...updatedGoal } : item
          )
        );
      } else {
        await fetchGoals(true);
      }

      const completed = updatedGoal
        ? Number(updatedGoal.saved) >= Number(updatedGoal.target)
        : false;

      setNotice(
        completed
          ? `Goal completed! "${contributionGoal.name}" reached ${formatCurrency(
              updatedGoal?.saved ?? contributionGoal.target
            )}.`
          : `${formatCurrency(amount)} added to "${contributionGoal.name}".`
      );
      setContributionGoal(null);
      setContributionForm({ amount: "", note: "" });
      window.dispatchEvent(new CustomEvent("finora:notifications-changed"));
    } catch (err) {
      setContributionError(getErrorMessage(err, "Unable to add this contribution."));
    } finally {
      setSavingContribution(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    const id = deleteTarget._id || deleteTarget.id;

    setDeleting(true);
    setError("");

    try {
      await deleteSavingGoal(id);
      setGoals((previous) =>
        previous.filter((item) => String(item._id || item.id) !== String(id))
      );
      if (String(historyGoal?._id || historyGoal?.id) === String(id)) setHistoryGoal(null);
      setNotice(`"${deleteTarget.name}" was deleted.`);
      setDeleteTarget(null);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to delete this saving goal."));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const summaryCards = [
    {
      label: "Total saved",
      value: formatCurrency(fromPaise(summary.totalSavedPaise)),
      detail: `${goals.length} goal${goals.length === 1 ? "" : "s"} in progress`,
      icon: Wallet,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Total target",
      value: formatCurrency(fromPaise(summary.totalTargetPaise)),
      detail: "Combined target across all goals",
      icon: Target,
      tone: "bg-sky-50 text-sky-700",
    },
    {
      label: "Still to save",
      value: formatCurrency(fromPaise(summary.remainingPaise)),
      detail: "Remaining amount to reach every goal",
      icon: Coins,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "Goals completed",
      value: `${summary.completed} of ${goals.length}`,
      detail: `${summary.progress.toFixed(1)}% overall progress`,
      icon: BadgeCheck,
      tone: "bg-slate-100 text-slate-700",
    },
  ];

  const historyContributions = useMemo(
    () => (historyGoal ? sortContributions(historyGoal.contributions) : []),
    [historyGoal]
  );

  return (
    <div className="finora-fade-up min-w-0 space-y-5">
      <header className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="finora-eyebrow">Plan &amp; grow</p>
          <h1 className="mt-1.5 text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-slate-900 sm:text-[30px]">
            Savings goals
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">
            Set a target, add contributions as you save, and see every step recorded in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => fetchGoals(true)}
            disabled={refreshing || loading}
            className="finora-btn finora-btn-secondary finora-btn-sm"
          >
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
          <button type="button" onClick={openCreateGoal} className="finora-btn finora-btn-primary finora-btn-sm">
            <Plus size={16} />
            New goal
          </button>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="flex items-start gap-2.5">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            {error}
          </span>
          <button type="button" onClick={() => fetchGoals()} className="finora-btn finora-btn-secondary finora-btn-sm">
            Try again
          </button>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <span className="flex items-start gap-2.5">
            <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss message"
            className="rounded-lg p-0.5 text-emerald-700/60 transition hover:bg-emerald-100 hover:text-emerald-800"
          >
            <X size={15} />
          </button>
        </div>
      )}

      <section className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Savings summary">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <article key={card.label} className="finora-card finora-card-hover min-w-0 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-500">{card.label}</p>
                  {loading ? (
                    <div className="finora-skeleton mt-3 h-7 w-28" />
                  ) : (
                    <p className="mt-2.5 break-words text-[21px] font-extrabold leading-none tracking-[-0.03em] text-slate-900 tabular-nums">
                      {card.value}
                    </p>
                  )}
                  <p className="mt-2.5 text-[11px] text-slate-400">{card.detail}</p>
                </div>
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${card.tone}`}>
                  <Icon size={19} strokeWidth={1.9} />
                </span>
              </div>
            </article>
          );
        })}
      </section>

      {/* Overall progress */}
      {!loading && goals.length > 0 && (
        <section className="finora-card overflow-hidden p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                <Flag size={21} />
              </span>
              <div className="min-w-0">
                <h2 className="text-[15px] font-bold tracking-tight text-slate-900">Overall progress</h2>
                <p className="mt-0.5 text-xs leading-5 text-slate-500">
                  You saved <span className="font-semibold text-slate-700">{formatCurrency(fromPaise(summary.totalSavedPaise))}</span>{" "}
                  of <span className="font-semibold text-slate-700">{formatCurrency(fromPaise(summary.totalTargetPaise))}</span> across all goals.
                </p>
              </div>
            </div>

            <div className="min-w-0 lg:w-[360px]">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-600">Combined progress</span>
                <span className="font-bold text-emerald-700 tabular-nums">{summary.progress.toFixed(1)}%</span>
              </div>
              <GoalProgress percentage={summary.progress} completed={summary.progress >= 100} />
            </div>
          </div>
        </section>
      )}

      {loading ? (
        <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3" aria-label="Loading saving goals">
          {[0, 1, 2].map((item) => (
            <div key={item} className="finora-card space-y-4 p-5">
              <div className="flex items-center gap-3">
                <div className="finora-skeleton h-11 w-11 rounded-2xl" />
                <div className="flex-1 space-y-2">
                  <div className="finora-skeleton h-4 w-1/2" />
                  <div className="finora-skeleton h-3 w-1/3" />
                </div>
              </div>
              <div className="finora-skeleton h-8 w-2/3" />
              <div className="finora-skeleton h-2 w-full" />
              <div className="finora-skeleton h-10 w-full" />
            </div>
          ))}
        </section>
      ) : goals.length === 0 ? (
        <section className="finora-card flex min-h-[340px] flex-col items-center justify-center px-5 py-12 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
            <Target size={29} />
          </span>
          <h2 className="mt-4 text-lg font-extrabold tracking-tight text-slate-900">Create your first savings goal</h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
            Start with an emergency fund, a trip or a big purchase. Set the target and add contributions
            whenever you put money aside.
          </p>
          <button type="button" onClick={openCreateGoal} className="finora-btn finora-btn-primary finora-btn-sm mt-5">
            <Plus size={16} />
            Create a goal
          </button>
        </section>
      ) : (
        <section className="grid min-w-0 grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3" aria-label="Saving goals">
          {goals.map((goal) => {
            const id = goal._id || goal.id;
            const targetPaise = toPaise(goal.target);
            const savedPaise = toPaise(goal.saved);
            const remainingPaise = Math.max(0, targetPaise - savedPaise);
            const percentage = targetPaise > 0 ? Math.min(100, (savedPaise / targetPaise) * 100) : 0;
            const completed = targetPaise > 0 && savedPaise >= targetPaise;
            const days = daysUntilDeadline(goal.deadline);
            const contributions = sortContributions(goal.contributions);
            const lastContribution = contributions[0];

            let deadlineLabel = "No target date";
            let deadlineTone = "text-slate-500";
            if (goal.deadline) {
              deadlineLabel = `Target ${formatDate(goal.deadline)}`;
              if (completed) {
                deadlineTone = "text-emerald-700";
              } else if (days !== null && days < 0) {
                deadlineLabel = `Target date passed ${formatDate(goal.deadline)}`;
                deadlineTone = "text-rose-600";
              } else if (days === 0) {
                deadlineLabel = "Target date is today";
                deadlineTone = "text-amber-700";
              } else if (days !== null && days <= 30) {
                deadlineLabel = `${days} day${days === 1 ? "" : "s"} left · ${formatDate(goal.deadline)}`;
                deadlineTone = "text-amber-700";
              }
            }

            return (
              <article
                key={id}
                className="finora-card finora-card-hover flex min-w-0 flex-col p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                        completed ? "bg-emerald-600 text-white" : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {completed ? <CheckCircle2 size={21} /> : <Target size={21} />}
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-[15px] font-bold tracking-tight text-slate-900" title={goal.name}>
                        {goal.name}
                      </h3>
                      <p className={`mt-1 flex items-center gap-1.5 text-[11px] font-medium ${deadlineTone}`}>
                        <CalendarDays size={12} className="shrink-0" />
                        <span className="truncate">{deadlineLabel}</span>
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-bold ${
                      completed
                        ? "bg-emerald-50 text-emerald-700"
                        : days !== null && days < 0
                          ? "bg-rose-50 text-rose-600"
                          : "bg-sky-50 text-sky-700"
                    }`}
                  >
                    {completed ? "Completed" : days !== null && days < 0 ? "Past due" : "In progress"}
                  </span>
                </div>

                <div className="mt-5">
                  <div className="flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words text-[24px] font-extrabold leading-none tracking-[-0.03em] text-slate-900 tabular-nums">
                        {formatCurrency(fromPaise(savedPaise))}
                      </p>
                      <p className="mt-1.5 text-[11.5px] text-slate-500">
                        saved of {formatCurrency(fromPaise(targetPaise))}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-sm font-extrabold tabular-nums ${
                        completed ? "text-emerald-700" : "text-slate-700"
                      }`}
                    >
                      {percentage.toFixed(0)}%
                    </span>
                  </div>

                  <div className="mt-3">
                    <GoalProgress percentage={percentage} completed={completed} />
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-3 text-[11.5px]">
                    <span className={`font-semibold ${completed ? "text-emerald-700" : "text-slate-500"}`}>
                      {completed
                        ? "Goal completed — well done"
                        : `${formatCurrency(fromPaise(remainingPaise))} remaining`}
                    </span>
                    <span className="text-slate-400">
                      {contributions.length} contribution{contributions.length === 1 ? "" : "s"}
                    </span>
                  </div>
                </div>

                {lastContribution && (
                  <div className="mt-4 flex items-start gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5">
                    <TrendingUp size={14} className="mt-0.5 shrink-0 text-emerald-600" />
                    <p className="min-w-0 text-[11px] leading-5 text-slate-500">
                      Last contribution:{" "}
                      <span className="font-semibold text-slate-700">
                        {formatCurrency(lastContribution.amount)}
                      </span>{" "}
                      on {formatDate(lastContribution.date || lastContribution.createdAt || goal.updatedAt)}
                      {lastContribution.note ? ` · ${lastContribution.note}` : ""}
                    </p>
                  </div>
                )}

                <div className="mt-auto pt-5">
                  {completed ? (
                    <div className="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-4 text-[13px] font-semibold text-emerald-800">
                      <CheckCircle2 size={16} />
                      Goal completed
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openContribution(goal)}
                      className="finora-btn finora-btn-primary w-full"
                    >
                      <Plus size={16} />
                      Add contribution
                    </button>
                  )}

                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setHistoryGoal(goal)}
                      className="finora-btn finora-btn-soft finora-btn-sm flex-1"
                    >
                      <History size={14} />
                      History
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditGoal(goal)}
                      aria-label={`Edit ${goal.name}`}
                      title="Edit goal"
                      className="finora-icon-btn !h-9 !w-9 !rounded-[10px]"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(goal)}
                      aria-label={`Delete ${goal.name}`}
                      title="Delete goal"
                      className="finora-icon-btn !h-9 !w-9 !rounded-[10px] hover:!border-rose-200 hover:!bg-rose-50 hover:!text-rose-600"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Create / edit goal modal */}
      {goalModalOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !savingGoal) closeGoalModal();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="goal-modal-title"
            className="animate-in zoom-in-95 flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6 sm:py-5">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Target size={19} />
                </span>
                <div>
                  <p className="finora-eyebrow">Savings goal</p>
                  <h2 id="goal-modal-title" className="mt-1 text-lg font-extrabold tracking-tight text-slate-900">
                    {editingGoal ? "Edit savings goal" : "Create a savings goal"}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Set a clear target so every contribution has a purpose.
                  </p>
                </div>
              </div>
              <button type="button" onClick={closeGoalModal} disabled={savingGoal} aria-label="Close form" className="finora-icon-btn">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleGoalSubmit} noValidate className="min-h-0 flex-1 overflow-y-auto">
              <div className="space-y-4 p-5 sm:p-6">
                <div>
                  <label htmlFor="goal-name" className="finora-label">
                    Goal name
                  </label>
                  <input
                    id="goal-name"
                    value={goalForm.name}
                    onChange={(event) => {
                      setGoalForm((current) => ({ ...current, name: event.target.value }));
                      setGoalFormError("");
                    }}
                    maxLength={100}
                    placeholder="e.g. Emergency fund"
                    autoFocus
                    disabled={savingGoal}
                    className="finora-input"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="goal-target" className="finora-label">
                      Target amount (₹)
                    </label>
                    <input
                      id="goal-target"
                      type="number"
                      inputMode="decimal"
                      min="1"
                      step="0.01"
                      value={goalForm.target}
                      onChange={(event) => {
                        setGoalForm((current) => ({ ...current, target: event.target.value }));
                        setGoalFormError("");
                      }}
                      placeholder="100000"
                      disabled={savingGoal}
                      className="finora-input"
                    />
                  </div>

                  <div>
                    <label htmlFor="goal-saved" className="finora-label">
                      Already saved (₹)
                    </label>
                    <input
                      id="goal-saved"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      value={goalForm.saved}
                      onChange={(event) => {
                        setGoalForm((current) => ({ ...current, saved: event.target.value }));
                        setGoalFormError("");
                      }}
                      placeholder="0"
                      disabled={savingGoal || Boolean(editingGoal)}
                      className="finora-input disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
                    />
                    <p className="mt-1.5 text-[11px] leading-4 text-slate-400">
                      {editingGoal
                        ? "Use Add contribution to increase the saved amount."
                        : "Optional opening balance for this goal."}
                    </p>
                  </div>
                </div>

                <div>
                  <label htmlFor="goal-deadline" className="finora-label">
                    Target date <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    id="goal-deadline"
                    type="date"
                    value={goalForm.deadline}
                    min={!editingGoal ? localDateString(new Date()) : undefined}
                    onChange={(event) => {
                      setGoalForm((current) => ({ ...current, deadline: event.target.value }));
                      setGoalFormError("");
                    }}
                    disabled={savingGoal}
                    className="finora-input"
                  />
                  <p className="mt-1.5 text-[11px] leading-4 text-slate-400">
                    We use this date only to show time remaining. It does not move money automatically.
                  </p>
                </div>

                {goalFormError && (
                  <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    {goalFormError}
                  </div>
                )}
              </div>

              <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                <button type="button" onClick={closeGoalModal} disabled={savingGoal} className="finora-btn finora-btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={savingGoal} className="finora-btn finora-btn-primary">
                  {savingGoal ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Saving...
                    </>
                  ) : editingGoal ? (
                    "Save changes"
                  ) : (
                    <>
                      <Plus size={16} />
                      Create goal
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Add contribution modal */}
      {contributionGoal && (
        <div
          className="fixed inset-0 z-[90] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !savingContribution) closeContribution();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="contribution-modal-title"
            className="animate-in zoom-in-95 flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6 sm:py-5">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Coins size={19} />
                </span>
                <div className="min-w-0">
                  <p className="finora-eyebrow">Add contribution</p>
                  <h2
                    id="contribution-modal-title"
                    className="mt-1 break-words text-lg font-extrabold tracking-tight text-slate-900"
                  >
                    {contributionGoal.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {formatCurrency(remainingForContribution)} remains to reach the target.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeContribution}
                disabled={savingContribution}
                aria-label="Close contribution form"
                className="finora-icon-btn"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleContributionSubmit} noValidate className="min-h-0 flex-1 overflow-y-auto">
              <div className="space-y-4 p-5 sm:p-6">
                <div>
                  <label htmlFor="contribution-amount" className="finora-label">
                    Contribution amount (₹)
                  </label>
                  <input
                    id="contribution-amount"
                    type="number"
                    inputMode="decimal"
                    min="0.01"
                    max={remainingForContribution}
                    step="0.01"
                    value={contributionForm.amount}
                    onChange={(event) => {
                      setContributionForm((current) => ({ ...current, amount: event.target.value }));
                      setContributionError("");
                    }}
                    placeholder="0.00"
                    autoFocus
                    disabled={savingContribution}
                    className="finora-input"
                  />

                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {[0.25, 0.5, 1].map((share) => {
                      const value = Math.round(remainingForContribution * share * 100) / 100;
                      if (value <= 0) return null;
                      return (
                        <button
                          key={share}
                          type="button"
                          onClick={() => {
                            setContributionForm((current) => ({ ...current, amount: String(value) }));
                            setContributionError("");
                          }}
                          disabled={savingContribution}
                          className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800"
                        >
                          {share === 1 ? "Full remaining" : `${share * 100}%`} · {formatCurrency(value)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="contribution-note" className="finora-label">
                    Note <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    id="contribution-note"
                    value={contributionForm.note}
                    onChange={(event) =>
                      setContributionForm((current) => ({ ...current, note: event.target.value }))
                    }
                    maxLength={200}
                    placeholder="e.g. Monthly transfer from salary"
                    disabled={savingContribution}
                    className="finora-input"
                  />
                </div>

                {contributionError && (
                  <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    {contributionError}
                  </div>
                )}
              </div>

              <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                <button
                  type="button"
                  onClick={closeContribution}
                  disabled={savingContribution}
                  className="finora-btn finora-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={savingContribution} className="finora-btn finora-btn-primary">
                  {savingContribution ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Adding...
                    </>
                  ) : (
                    <>
                      <Plus size={16} />
                      Add contribution
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Contribution history drawer */}
      {historyGoal && (
        <div
          className="fixed inset-0 z-[70]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="history-drawer-title"
        >
          <button
            type="button"
            aria-label="Close contribution history"
            onClick={() => setHistoryGoal(null)}
            className="finora-glass-overlay absolute inset-0 h-full w-full"
          />

          <aside className="animate-in slide-in-from-right absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-[-24px_0_60px_-30px_rgba(8,27,31,0.45)]">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-6">
              <div className="min-w-0">
                <p className="finora-eyebrow">Contribution history</p>
                <h2
                  id="history-drawer-title"
                  className="mt-1.5 break-words text-lg font-extrabold tracking-tight text-slate-900"
                >
                  {historyGoal.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setHistoryGoal(null)}
                aria-label="Close history"
                className="finora-icon-btn"
              >
                <X size={18} />
              </button>
            </div>

            <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3.5">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-emerald-800/70">
                    Saved so far
                  </p>
                  <p className="mt-1.5 break-words text-base font-extrabold text-slate-900 tabular-nums">
                    {formatCurrency(historyGoal.saved || 0)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                    Target
                  </p>
                  <p className="mt-1.5 break-words text-base font-extrabold text-slate-900 tabular-nums">
                    {formatCurrency(historyGoal.target || 0)}
                  </p>
                </div>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
              {historyContributions.length === 0 ? (
                <div className="flex min-h-[240px] flex-col items-center justify-center text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                    <History size={22} />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-slate-800">No contributions yet</p>
                  <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
                    {Number(historyGoal.saved) > 0
                      ? "This goal started with an opening saved amount. New contributions will appear here."
                      : "Add your first contribution from the goal card to start the history."}
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {historyContributions.map((contribution, index) => (
                    <li
                      key={contribution._id || `${contribution.date}-${index}`}
                      className="flex items-start gap-3 py-3.5 first:pt-1"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                        <TrendingUp size={16} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-[13px] font-bold text-slate-900 tabular-nums">
                            +{formatCurrency(contribution.amount)}
                          </p>
                          <p className="shrink-0 text-[10.5px] font-medium text-slate-400">
                            {formatDate(contribution.date || contribution.createdAt)}
                          </p>
                        </div>
                        <p className="mt-1 break-words text-xs leading-5 text-slate-500">
                          {contribution.note || "No note added"}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border-t border-slate-100 px-5 py-4 sm:px-6">
              {Number(historyGoal.saved) < Number(historyGoal.target) ? (
                <button
                  type="button"
                  onClick={() => {
                    const goal = historyGoal;
                    setHistoryGoal(null);
                    openContribution(goal);
                  }}
                  className="finora-btn finora-btn-primary w-full"
                >
                  <Plus size={16} />
                  Add another contribution
                </button>
              ) : (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-2.5 text-[13px] font-semibold text-emerald-800">
                  <CheckCircle2 size={16} />
                  This goal is complete
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this savings goal?"
        description={
          deleteTarget
            ? `"${deleteTarget.name}" and its contribution history will be removed permanently. Your account balances and transactions are not affected.`
            : ""
        }
        confirmLabel="Delete goal"
        cancelLabel="Keep goal"
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        loading={deleting}
        variant="danger"
      />

      {deleting && (
        <div className="sr-only" role="status">
          <Loader2 className="animate-spin" />
          Deleting savings goal...
        </div>
      )}
    </div>
  );
}
