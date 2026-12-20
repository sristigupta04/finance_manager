import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Tag,
  Plus,
  Pencil,
  Trash2,
  TrendingUp,
  TrendingDown,
  Layers,
  X,
  Loader2,
  AlertCircle,
  RefreshCw,
  ReceiptText,
  Check,
} from "lucide-react";

import useExpense from "../hooks/useExpense";
import formatCurrency from "../utils/formatCurrency";
import ConfirmDialog from "../components/common/ConfirmDialog";
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../services/categoryService";

const COLOR_OPTIONS = [
  "#0d7a5f",
  "#2f6fde",
  "#5ed4b0",
  "#d99a2b",
  "#8b6fd6",
  "#e15b64",
  "#0ea5e9",
  "#64748b",
];

const TYPE_OPTIONS = [
  { value: "expense", label: "Expense", description: "Money going out" },
  { value: "income", label: "Income", description: "Money coming in" },
  { value: "both", label: "Both", description: "Income and expenses" },
];

const SUGGESTIONS = [
  { name: "Food", type: "expense", color: "#0d7a5f" },
  { name: "Groceries", type: "expense", color: "#2f6fde" },
  { name: "Rent", type: "expense", color: "#d99a2b" },
  { name: "Travel", type: "expense", color: "#8b6fd6" },
  { name: "Salary", type: "income", color: "#5ed4b0" },
  { name: "Freelance", type: "income", color: "#0ea5e9" },
  { name: "Investment", type: "income", color: "#0d7a5f" },
];

const EMPTY_FORM = { name: "", type: "expense", color: COLOR_OPTIONS[0] };

const getTypeLabel = (type) => {
  if (type === "income") return "Income";
  if (type === "both") return "Both";
  return "Expense";
};

const getTypeTone = (type) => {
  if (type === "income") return "bg-emerald-50 text-emerald-700";
  if (type === "both") return "bg-sky-50 text-sky-700";
  return "bg-rose-50 text-rose-600";
};

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

export default function Categories() {
  const { transactions = [] } = useExpense();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [quickAdding, setQuickAdding] = useState("");

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const list = await getCategories();
      setCategories(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load categories."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const usage = useMemo(() => {
    const map = new Map();

    (Array.isArray(transactions) ? transactions : []).forEach((transaction) => {
      const rawCategory = transaction?.category;
      const name =
        typeof rawCategory === "object"
          ? rawCategory?.name
          : typeof rawCategory === "string"
            ? rawCategory
            : "";
      const key = String(name || "").trim().toLowerCase();
      if (!key) return;

      const amount = Number(transaction?.amount);
      const type = String(transaction?.type || "").toLowerCase();
      const current = map.get(key) || { count: 0, expense: 0, income: 0 };

      current.count += 1;
      if (Number.isFinite(amount) && amount > 0) {
        if (type === "income") current.income += amount;
        else current.expense += amount;
      }

      map.set(key, current);
    });

    return map;
  }, [transactions]);

  const summary = useMemo(() => {
    const expenseCount = categories.filter((item) => item.type === "expense").length;
    const incomeCount = categories.filter((item) => item.type === "income").length;
    const bothCount = categories.filter((item) => item.type === "both").length;
    const usedCount = categories.filter(
      (item) => (usage.get(String(item.name || "").trim().toLowerCase())?.count || 0) > 0
    ).length;

    return { expenseCount, incomeCount, bothCount, usedCount };
  }, [categories, usage]);

  const availableSuggestions = useMemo(() => {
    const existing = new Set(
      categories.map((item) => `${String(item.name || "").trim().toLowerCase()}|${item.type}`)
    );

    return SUGGESTIONS.filter(
      (item) => !existing.has(`${item.name.toLowerCase()}|${item.type}`)
    );
  }, [categories]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setModalOpen(true);
  };

  const openEdit = (category) => {
    setEditing(category);
    setForm({
      name: category.name || "",
      type: category.type || "expense",
      color: category.color || COLOR_OPTIONS[0],
    });
    setFormError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditing(null);
    setFormError("");
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (saving) return;

    setFormError("");
    const name = form.name.trim();

    if (!name) {
      setFormError("Enter a category name.");
      return;
    }

    if (name.length > 50) {
      setFormError("Category name must be 50 characters or fewer.");
      return;
    }

    const duplicate = categories.some(
      (item) =>
        String(item.name || "").trim().toLowerCase() === name.toLowerCase() &&
        item.type === form.type &&
        String(item._id || item.id) !== String(editing?._id || editing?.id)
    );

    if (duplicate) {
      setFormError(`A ${getTypeLabel(form.type).toLowerCase()} category named "${name}" already exists.`);
      return;
    }

    setSaving(true);

    try {
      const payload = { name, type: form.type, color: form.color };

      if (editing) {
        const id = editing._id || editing.id;
        const updated = await updateCategory(id, payload);
        setCategories((previous) =>
          previous.map((item) =>
            String(item._id || item.id) === String(id) ? { ...item, ...updated } : item
          )
        );
        setNotice(`"${name}" was updated.`);
      } else {
        const created = await createCategory(payload);
        setCategories((previous) =>
          [...previous, created].sort((a, b) => String(a.name).localeCompare(String(b.name)))
        );
        setNotice(`"${name}" was added to your categories.`);
      }

      setModalOpen(false);
      setEditing(null);
    } catch (err) {
      setFormError(getErrorMessage(err, "Unable to save this category."));
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAdd = async (suggestion) => {
    if (quickAdding) return;
    setQuickAdding(suggestion.name);
    setError("");
    setNotice("");

    try {
      const created = await createCategory(suggestion);
      setCategories((previous) =>
        [...previous, created].sort((a, b) => String(a.name).localeCompare(String(b.name)))
      );
      setNotice(`"${suggestion.name}" was added.`);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to add this category."));
    } finally {
      setQuickAdding("");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    const id = deleteTarget._id || deleteTarget.id;
    if (!id) return;

    setDeleting(true);
    setError("");

    try {
      await deleteCategory(id);
      setCategories((previous) =>
        previous.filter((item) => String(item._id || item.id) !== String(id))
      );
      setNotice(`"${deleteTarget.name}" was deleted. Existing transactions keep their category text.`);
      setDeleteTarget(null);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to delete this category."));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const summaryCards = [
    {
      label: "Total categories",
      value: String(categories.length),
      detail: "Custom categories in your workspace",
      icon: Layers,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Expense categories",
      value: String(summary.expenseCount),
      detail: summary.bothCount ? `Plus ${summary.bothCount} shared with income` : "Used for spending",
      icon: TrendingDown,
      tone: "bg-rose-50 text-rose-600",
    },
    {
      label: "Income categories",
      value: String(summary.incomeCount),
      detail: "Used for money received",
      icon: TrendingUp,
      tone: "bg-sky-50 text-sky-700",
    },
    {
      label: "In use",
      value: String(summary.usedCount),
      detail: "Custom categories used by transactions",
      icon: ReceiptText,
      tone: "bg-slate-100 text-slate-700",
    },
  ];

  return (
    <div className="finora-fade-up min-w-0 space-y-5">
      <header className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="finora-eyebrow">Organize your money</p>
          <h1 className="mt-1.5 text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-slate-900 sm:text-[30px]">
            Categories
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">
            Create clear labels for income and expenses. Your categories appear in transaction forms,
            budgets and reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadCategories}
            disabled={loading}
            className="finora-btn finora-btn-secondary finora-btn-sm"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          <button type="button" onClick={openCreate} className="finora-btn finora-btn-primary finora-btn-sm">
            <Plus size={16} />
            Add category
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
          <button type="button" onClick={loadCategories} className="finora-btn finora-btn-secondary finora-btn-sm">
            Try again
          </button>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <Check size={17} className="mt-0.5 shrink-0" />
          {notice}
        </div>
      )}

      <section className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Category summary">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <article key={card.label} className="finora-card finora-card-hover min-w-0 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-500">{card.label}</p>
                  {loading ? (
                    <div className="finora-skeleton mt-3 h-7 w-16" />
                  ) : (
                    <p className="mt-2.5 text-[24px] font-extrabold leading-none tracking-[-0.03em] text-slate-900 tabular-nums">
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

      {availableSuggestions.length > 0 && !loading && (
        <section className="finora-card p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Quick add common categories</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Start with proven labels, then rename or customize them any time.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {availableSuggestions.map((suggestion) => (
                <button
                  key={`${suggestion.type}-${suggestion.name}`}
                  type="button"
                  onClick={() => handleQuickAdd(suggestion)}
                  disabled={Boolean(quickAdding)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11.5px] font-semibold text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: suggestion.color }} />
                  {suggestion.name}
                  {quickAdding === suggestion.name ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : (
                    <Plus size={12} />
                  )}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="finora-card min-w-0 overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Your categories</h2>
            <p className="mt-0.5 text-[11.5px] text-slate-500">
              Colours and usage are based on your recorded transactions.
            </p>
          </div>
          <span className="finora-chip">
            <Tag size={12} />
            {categories.length} total
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="rounded-2xl border border-slate-100 p-4">
                <div className="flex items-center gap-3">
                  <div className="finora-skeleton h-10 w-10 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <div className="finora-skeleton h-3.5 w-1/2" />
                    <div className="finora-skeleton h-3 w-1/3" />
                  </div>
                </div>
                <div className="finora-skeleton mt-4 h-3 w-2/3" />
              </div>
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center px-5 py-12 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <Tag size={25} />
            </span>
            <h3 className="mt-4 text-base font-bold text-slate-900">No custom categories yet</h3>
            <p className="mt-1.5 max-w-md text-sm leading-6 text-slate-500">
              Add your own categories for clearer reports, or use quick add above. Built-in categories
              in the transaction form keep working either way.
            </p>
            <button type="button" onClick={openCreate} className="finora-btn finora-btn-primary finora-btn-sm mt-5">
              <Plus size={16} />
              Add your first category
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
            {categories.map((category) => {
              const id = category._id || category.id;
              const name = category.name || "Untitled category";
              const color = category.color || "#64748b";
              const stat = usage.get(String(name).trim().toLowerCase()) || {
                count: 0,
                expense: 0,
                income: 0,
              };
              const total = stat.expense + stat.income;

              return (
                <article
                  key={id}
                  className="group relative min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_18px_34px_-24px_rgba(8,27,31,0.3)]"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 w-1"
                    style={{ background: color }}
                  />

                  <div className="flex items-start justify-between gap-3 pl-1.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                        style={{ background: color }}
                      >
                        <Tag size={17} />
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-slate-900">{name}</h3>
                        <span
                          className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${getTypeTone(
                            category.type
                          )}`}
                        >
                          {getTypeLabel(category.type)}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => openEdit(category)}
                        aria-label={`Edit ${name}`}
                        title="Edit category"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(category)}
                        aria-label={`Delete ${name}`}
                        title="Delete category"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5 pl-1.5 text-[11.5px]">
                    <span className="text-slate-500">
                      {stat.count} transaction{stat.count === 1 ? "" : "s"}
                    </span>
                    <span className="font-semibold text-slate-700 tabular-nums">
                      {formatCurrency(total)}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Create / edit modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) closeModal();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="category-modal-title"
            className="animate-in zoom-in-95 flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6 sm:py-5">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Tag size={19} />
                </span>
                <div>
                  <p className="finora-eyebrow">Category</p>
                  <h2 id="category-modal-title" className="mt-1 text-lg font-extrabold tracking-tight text-slate-900">
                    {editing ? "Edit category" : "Add category"}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Give it a clear name, type and colour.
                  </p>
                </div>
              </div>

              <button type="button" onClick={closeModal} disabled={saving} aria-label="Close form" className="finora-icon-btn">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="min-h-0 flex-1 overflow-y-auto" noValidate>
              <div className="space-y-5 p-5 sm:p-6">
                <div>
                  <label htmlFor="category-name" className="finora-label">
                    Category name
                  </label>
                  <input
                    id="category-name"
                    value={form.name}
                    onChange={(event) => {
                      setForm((current) => ({ ...current, name: event.target.value }));
                      setFormError("");
                    }}
                    maxLength={50}
                    placeholder="e.g. Subscriptions"
                    autoFocus
                    disabled={saving}
                    className="finora-input"
                  />
                </div>

                <div>
                  <span className="finora-label">Category type</span>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {TYPE_OPTIONS.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setForm((current) => ({ ...current, type: option.value }))}
                        aria-pressed={form.type === option.value}
                        disabled={saving}
                        className={`rounded-xl border px-3 py-3 text-left transition ${
                          form.type === option.value
                            ? "border-emerald-300 bg-emerald-50 ring-2 ring-emerald-500/10"
                            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <span
                          className={`block text-[13px] font-bold ${
                            form.type === option.value ? "text-emerald-800" : "text-slate-700"
                          }`}
                        >
                          {option.label}
                        </span>
                        <span className="mt-0.5 block text-[10.5px] text-slate-400">{option.description}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="finora-label">Colour</span>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {COLOR_OPTIONS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setForm((current) => ({ ...current, color }))}
                        aria-label={`Choose colour ${color}`}
                        aria-pressed={form.color === color}
                        disabled={saving}
                        className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                          form.color === color
                            ? "ring-2 ring-emerald-500 ring-offset-2"
                            : "hover:scale-105"
                        }`}
                        style={{ background: color }}
                      >
                        {form.color === color && <Check size={16} className="text-white" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
                    style={{ background: form.color }}
                  >
                    <Tag size={17} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">{form.name.trim() || "Category preview"}</p>
                    <p className="text-[11px] text-slate-500">{getTypeLabel(form.type)} category</p>
                  </div>
                </div>

                {formError && (
                  <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    {formError}
                  </div>
                )}
              </div>

              <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                <button type="button" onClick={closeModal} disabled={saving} className="finora-btn finora-btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="finora-btn finora-btn-primary">
                  {saving ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Saving...
                    </>
                  ) : editing ? (
                    "Save changes"
                  ) : (
                    <>
                      <Plus size={16} />
                      Add category
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this category?"
        description={
          deleteTarget
            ? `"${deleteTarget.name}" will be removed from your category list. Existing transactions and budgets keep their text, so no money totals change.`
            : ""
        }
        confirmLabel="Delete category"
        cancelLabel="Keep category"
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        loading={deleting}
        variant="danger"
      />
    </div>
  );
}
