import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bell,
  Check,
  CheckCheck,
  CircleAlert,
  Inbox,
  Loader2,
  PiggyBank,
  ReceiptText,
  RefreshCw,
  Search,
  Trash2,
  TriangleAlert,
  Wallet,
} from "lucide-react";

import {
  deleteNotification,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/Notification";
import ConfirmDialog from "../components/common/ConfirmDialog";

const TYPE_META = {
  budget: { icon: Wallet, label: "Budget", className: "bg-amber-50 text-amber-700" },
  warning: { icon: TriangleAlert, label: "Alert", className: "bg-rose-50 text-rose-600" },
  transaction: { icon: ReceiptText, label: "Transaction", className: "bg-sky-50 text-sky-700" },
  saving: { icon: PiggyBank, label: "Savings", className: "bg-emerald-50 text-emerald-700" },
  success: { icon: CheckCheck, label: "Update", className: "bg-emerald-50 text-emerald-700" },
  info: { icon: Bell, label: "Info", className: "bg-slate-100 text-slate-600" },
  general: { icon: Bell, label: "Info", className: "bg-slate-100 text-slate-600" },
  system: { icon: Bell, label: "System", className: "bg-slate-100 text-slate-600" },
  security: { icon: CircleAlert, label: "Security", className: "bg-rose-50 text-rose-600" },
};

const FILTERS = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "read", label: "Read" },
];

const getId = (item) => item?._id ?? item?.id ?? "";
const getType = (item) => String(item?.type || "info").toLowerCase();
const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

function getSafeLink(link) {
  if (typeof link !== "string" || !link.startsWith("/") || link.startsWith("//") || link.includes("\\")) {
    return null;
  }
  return link;
}

function relativeTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function fullDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function SummaryCard({ label, value, description, tone = "slate", icon: Icon }) {
  const tones = {
    slate: "bg-slate-100 text-slate-600",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
  };
  return (
    <article className="finora-card flex items-center justify-between gap-3 p-4 sm:p-5">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">{label}</p>
        <p className="mt-1.5 text-2xl font-extrabold tracking-tight tabular-nums text-slate-900">{value}</p>
        <p className="mt-0.5 text-xs text-slate-500">{description}</p>
      </div>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
        <Icon size={19} strokeWidth={1.9} />
      </span>
    </article>
  );
}

export default function Notifications() {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(15);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [busyId, setBusyId] = useState("");
  const [markingAll, setMarkingAll] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const requestRef = useRef(0);

  const loadNotifications = useCallback(async ({ silent = false } = {}) => {
    const requestId = ++requestRef.current;

    if (silent) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const items = await getNotifications();
      if (requestId !== requestRef.current) return;
      setNotifications(Array.isArray(items) ? items : []);
    } catch (err) {
      if (requestId !== requestRef.current) return;
      setError(getErrorMessage(err, "Unable to load notifications. Please try again."));
    } finally {
      if (requestId === requestRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    loadNotifications();

    const intervalId = window.setInterval(() => {
      if (!document.hidden) loadNotifications({ silent: true });
    }, 30000);

    const handleChanged = () => loadNotifications({ silent: true });
    window.addEventListener("finora:notifications-changed", handleChanged);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("finora:notifications-changed", handleChanged);
      requestRef.current += 1;
    };
  }, [loadNotifications]);

  useEffect(() => {
    setVisibleCount(15);
  }, [filter, search]);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.isRead).length,
    [notifications]
  );
  const readCount = notifications.length - unreadCount;

  const typeCounts = useMemo(() => {
    const counts = new Map();
    notifications.forEach((item) => {
      const type = getType(item);
      counts.set(type, (counts.get(type) || 0) + 1);
    });
    return [...counts.entries()]
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count);
  }, [notifications]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return notifications.filter((item) => {
      if (filter === "unread" && item.isRead) return false;
      if (filter === "read" && !item.isRead) return false;
      if (!query) return true;
      return (
        String(item.title || "").toLowerCase().includes(query) ||
        String(item.message || "").toLowerCase().includes(query) ||
        TYPE_META[getType(item)]?.label.toLowerCase().includes(query)
      );
    });
  }, [notifications, filter, search]);

  const visible = filtered.slice(0, visibleCount);

  const announceChange = () => {
    window.dispatchEvent(new CustomEvent("finora:notifications-changed"));
  };

  const handleMarkRead = async (item) => {
    const id = getId(item);
    if (!id || busyId || item.isRead) return;

    setBusyId(String(id));
    setError("");
    setNotice("");

    try {
      await markNotificationRead(id);
      setNotifications((items) =>
        items.map((entry) =>
          String(getId(entry)) === String(id) ? { ...entry, isRead: true } : entry
        )
      );
      announceChange();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to mark this notification as read."));
    } finally {
      setBusyId("");
    }
  };

  const handleOpen = async (item) => {
    const link = getSafeLink(item.link);
    if (!item.isRead) {
      try {
        await markNotificationRead(getId(item));
        setNotifications((items) =>
          items.map((entry) =>
            String(getId(entry)) === String(getId(item)) ? { ...entry, isRead: true } : entry
          )
        );
        announceChange();
      } catch {
        // Navigation is still useful even if marking as read fails.
      }
    }
    if (link) navigate(link);
  };

  const handleMarkAll = async () => {
    if (unreadCount === 0 || markingAll) return;
    setMarkingAll(true);
    setError("");
    setNotice("");

    try {
      await markAllNotificationsRead();
      setNotifications((items) => items.map((item) => ({ ...item, isRead: true })));
      setNotice("All notifications marked as read.");
      announceChange();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to mark all notifications as read."));
    } finally {
      setMarkingAll(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    const id = getId(deleteTarget);
    if (!id) return;

    setDeleting(true);
    setError("");
    setNotice("");

    try {
      await deleteNotification(id);
      setNotifications((items) => items.filter((item) => String(getId(item)) !== String(id)));
      setNotice("Notification removed.");
      setDeleteTarget(null);
      announceChange();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to delete this notification."));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="finora-fade-up min-w-0 space-y-5">
      <header className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="finora-eyebrow">Stay in the loop</p>
          <h1 className="mt-1.5 text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-slate-900 sm:text-[30px]">
            Notifications
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">
            Budget alerts, recurring reminders, savings updates and transaction activity in one feed.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => loadNotifications({ silent: true })}
            disabled={refreshing}
            className="finora-btn finora-btn-secondary"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleMarkAll}
            disabled={unreadCount === 0 || markingAll}
            className="finora-btn finora-btn-primary"
          >
            {markingAll ? <Loader2 size={16} className="animate-spin" /> : <CheckCheck size={16} />}
            Mark all read
          </button>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <CircleAlert size={17} className="mt-0.5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Something needs attention</p>
            <p className="mt-0.5 text-xs leading-5 text-rose-700/90">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => loadNotifications()}
            className="shrink-0 text-xs font-bold text-rose-700 underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      )}

      {notice && !error && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <Check size={16} />
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard
          label="All notifications"
          value={notifications.length}
          description="Every alert in your workspace"
          icon={Inbox}
        />
        <SummaryCard
          label="Unread"
          value={unreadCount}
          description="Waiting for your review"
          tone="amber"
          icon={Bell}
        />
        <SummaryCard
          label="Read"
          value={readCount}
          description="Already reviewed"
          tone="emerald"
          icon={CheckCheck}
        />
      </div>

      {typeCounts.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">Types:</span>
          {typeCounts.map(({ type, count }) => {
            const meta = TYPE_META[type] || TYPE_META.info;
            return (
              <span
                key={type}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${meta.className}`}
              >
                {meta.label}
                <span className="tabular-nums opacity-70">{count}</span>
              </span>
            );
          })}
        </div>
      )}

      <section className="finora-card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="inline-flex w-fit rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Filter notifications">
            {FILTERS.map((item) => {
              const count =
                item.value === "all"
                  ? notifications.length
                  : item.value === "unread"
                    ? unreadCount
                    : readCount;
              return (
                <button
                  key={item.value}
                  type="button"
                  role="tab"
                  aria-selected={filter === item.value}
                  onClick={() => setFilter(item.value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    filter === item.value
                      ? "bg-white text-emerald-800 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {item.label}
                  <span className="ml-1.5 tabular-nums opacity-60">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search notifications..."
              aria-label="Search notifications"
              className="finora-input !pl-9"
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 p-4 sm:p-5" aria-busy="true" aria-label="Loading notifications">
            {[0, 1, 2, 3, 4].map((index) => (
              <div key={index} className="flex items-start gap-3 rounded-xl border border-slate-100 p-3.5">
                <div className="finora-skeleton h-10 w-10 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <div className="finora-skeleton h-3.5 w-1/3" />
                  <div className="finora-skeleton h-3 w-4/5" />
                </div>
              </div>
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-500">
              <Inbox size={22} />
            </span>
            <p className="mt-3 text-sm font-semibold text-slate-800">
              {notifications.length === 0 ? "You're all caught up" : "No notifications match this view"}
            </p>
            <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">
              {notifications.length === 0
                ? "Budget alerts, recurring reminders and savings updates will appear here as your records change."
                : "Try a different filter or clear the search."}
            </p>
            {notifications.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setFilter("all");
                  setSearch("");
                }}
                className="finora-btn finora-btn-soft finora-btn-sm mt-4"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {visible.map((item) => {
              const type = getType(item);
              const meta = TYPE_META[type] || TYPE_META.info;
              const Icon = meta.icon;
              const id = getId(item);
              const link = getSafeLink(item.link);
              const busy = String(busyId) === String(id);

              return (
                <li
                  key={id}
                  className={`flex items-start gap-3 px-4 py-4 transition sm:px-5 ${
                    item.isRead ? "bg-white" : "bg-emerald-50/30"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.className}`}
                  >
                    <Icon size={18} strokeWidth={1.9} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      {!item.isRead && (
                        <span
                          className="h-2 w-2 shrink-0 rounded-full bg-emerald-500"
                          aria-label="Unread"
                        />
                      )}
                      <p
                        className={`text-sm text-slate-900 ${
                          item.isRead ? "font-semibold" : "font-bold"
                        }`}
                      >
                        {item.title || meta.label}
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${meta.className}`}
                      >
                        {meta.label}
                      </span>
                    </div>

                    {item.message && (
                      <p className="mt-1 break-words text-[13px] leading-5 text-slate-600">
                        {item.message}
                      </p>
                    )}

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                      <span title={fullDate(item.createdAt)}>{relativeTime(item.createdAt)}</span>
                      <span>{fullDate(item.createdAt)}</span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      {link && (
                        <button
                          type="button"
                          onClick={() => handleOpen(item)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 transition hover:bg-emerald-100"
                        >
                          Open
                        </button>
                      )}
                      {!item.isRead && (
                        <button
                          type="button"
                          onClick={() => handleMarkRead(item)}
                          disabled={busy}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
                        >
                          {busy ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                          Mark as read
                        </button>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Delete notification: ${item.title || "notification"}`}
                    title="Delete notification"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {!loading && visible.length < filtered.length && (
          <div className="border-t border-slate-100 p-4 text-center">
            <button
              type="button"
              onClick={() => setVisibleCount((count) => count + 15)}
              className="finora-btn finora-btn-soft finora-btn-sm"
            >
              Show more ({filtered.length - visible.length} remaining)
            </button>
          </div>
        )}
      </section>

      <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
        <Bell size={12} />
        This feed refreshes automatically every 30 seconds.
      </p>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this notification?"
        description={
          deleteTarget
            ? `"${deleteTarget.title || "Notification"}" will be removed from your feed.`
            : ""
        }
        confirmLabel="Delete notification"
        cancelLabel="Keep notification"
        onConfirm={handleDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        loading={deleting}
        variant="danger"
      />
    </div>
  );
}
