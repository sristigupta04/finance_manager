import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Menu,
  Bell,
  Search,
  UserRound,
  Settings,
  ChevronDown,
  Users,
  Wallet,
  X,
  CircleHelp,
  LogOut,
  CheckCheck,
  ArrowRight,
  ReceiptText,
  Target,
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
} from "lucide-react";

import { useAuth } from "../../context/Authcontext";
import {
  markNotificationRead,
  markAllNotificationsRead,
} from "../../services/Notification";

const pageTitles = {
  "/dashboard": "Overview",
  "/transactions": "Transactions",
  "/budgets": "Budgets",
  "/reports": "Reports",
  "/categories": "Categories",
  "/saving-goals": "Savings Goals",
  "/recurring": "Recurring Transactions",
  "/shared-expenses": "Shared Expenses",
  "/notifications": "Notifications",
  "/settings": "Settings",
  "/profile": "Profile",
  "/banking": "Banking",
  "/bank-accounts": "Banking",
  "/bank-transactions": "Banking",
  "/credit-cards": "Banking",
  "/bank-statements": "Banking",
  "/transfers": "Banking",
  "/money-transfers": "Banking",
  "/reconciliation": "Banking",
};

function getPageInfo(pathname) {
  if (pageTitles[pathname]) return { title: pageTitles[pathname] };

  const matchedRoute = Object.keys(pageTitles)
    .filter((path) => path !== "/dashboard")
    .sort((a, b) => b.length - a.length)
    .find((path) => pathname.startsWith(`${path}/`));

  return { title: matchedRoute ? pageTitles[matchedRoute] : "Finora" };
}

const emitSearch = (value) => {
  window.dispatchEvent(
    new CustomEvent("expense-tracker-search", { detail: value })
  );
};

const notificationIcons = {
  budget: Wallet,
  warning: AlertTriangle,
  transaction: ReceiptText,
  saving: Target,
  success: CheckCircle2,
  info: Info,
};

const notificationTone = {
  budget: "bg-amber-50 text-amber-700",
  warning: "bg-rose-50 text-rose-600",
  transaction: "bg-sky-50 text-sky-700",
  saving: "bg-emerald-50 text-emerald-700",
  success: "bg-emerald-50 text-emerald-700",
  info: "bg-slate-100 text-slate-600",
};

const notificationFallbackLink = {
  budget: "/budgets",
  warning: "/budgets",
  transaction: "/transactions",
  saving: "/saving-goals",
};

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

  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function SearchField({ value, onChange, onClear, onSubmit, mobile = false, inputRef }) {
  return (
    <form
      onSubmit={onSubmit}
      role="search"
      className={`items-center ${mobile ? "flex w-full" : "hidden md:flex"}`}
    >
      <label
        className={`group flex h-10 w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-[#f7f9f8] px-3 transition-all duration-200 focus-within:border-emerald-300 focus-within:bg-white focus-within:ring-4 focus-within:ring-emerald-500/10 ${
          mobile ? "" : "w-48 lg:w-56 xl:w-64"
        }`}
      >
        <Search size={16} className="shrink-0 text-slate-400" aria-hidden="true" />

        <input
          ref={inputRef}
          type="search"
          aria-label="Search transactions"
          placeholder="Search transactions..."
          value={value}
          onChange={onChange}
          className="min-w-0 flex-1 bg-transparent text-[13px] text-slate-800 outline-none placeholder:text-slate-400"
        />

        {value ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={onClear}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={14} />
          </button>
        ) : (
          !mobile && (
            <kbd className="hidden shrink-0 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-sans text-[10px] font-semibold text-slate-400 lg:block">
              ⌘K
            </kbd>
          )
        )}
      </label>
    </form>
  );
}

function DropdownItem({ icon: Icon, children, onClick, tone = "default" }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-[13px] font-medium transition-colors focus-visible:bg-emerald-50 focus-visible:outline-none ${
        tone === "danger"
          ? "text-rose-600 hover:bg-rose-50"
          : "text-slate-700 hover:bg-emerald-50/70 hover:text-emerald-800"
      }`}
    >
      <Icon size={16} className="shrink-0 opacity-70" aria-hidden="true" />
      <span>{children}</span>
    </button>
  );
}

export default function Navbar({
  onMenuClick,
  notifications = [],
  unreadCount = 0,
  notificationsLoading = false,
  notificationsError = "",
  onRefreshNotifications,
  onNotificationsChange,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [search, setSearch] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [busyNotificationId, setBusyNotificationId] = useState(null);
  const [panelError, setPanelError] = useState("");

  const profileRef = useRef(null);
  const notificationsRef = useRef(null);
  const searchRef = useRef(null);

  const page = useMemo(() => getPageInfo(location.pathname), [location.pathname]);
  const recentNotifications = useMemo(
    () => (Array.isArray(notifications) ? notifications.slice(0, 6) : []),
    [notifications]
  );

  const userName =
    user?.name || user?.fullName || user?.email?.split("@")[0] || "My account";
  const userEmail = user?.email || "Personal account";
  const initials = String(userName || "U")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  useEffect(() => {
    setSearch("");
    emitSearch("");
    setProfileOpen(false);
    setNotificationsOpen(false);
    setPanelError("");
  }, [location.pathname]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (!profileRef.current?.contains(event.target)) setProfileOpen(false);
      if (!notificationsRef.current?.contains(event.target)) {
        setNotificationsOpen(false);
      }
    };

    const handleEscape = (event) => {
      setProfileOpen(false);
      setNotificationsOpen(false);
    };

    const handleShortcut = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    document.addEventListener("keydown", handleShortcut);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
      document.removeEventListener("keydown", handleShortcut);
    };
  }, []);

  const handleSearch = (event) => {
    const value = event.target.value;
    setSearch(value);
    emitSearch(value);
  };

  const clearSearch = () => {
    setSearch("");
    emitSearch("");
    if (location.pathname === "/transactions") {
      navigate("/transactions", { replace: true });
    }
  };

  const submitSearch = (event) => {
    event.preventDefault();
    const query = search.trim();
    if (!query) return;

    emitSearch(query);
    navigate(`/transactions?search=${encodeURIComponent(query)}`);
    setProfileOpen(false);
    setNotificationsOpen(false);
  };

  const navigateTo = (path) => {
    setProfileOpen(false);
    setNotificationsOpen(false);
    navigate(path);
  };

  const toggleNotifications = () => {
    const next = !notificationsOpen;
    setNotificationsOpen(next);
    setProfileOpen(false);
    setPanelError("");
    if (next) onRefreshNotifications?.();
  };

  const toggleProfile = () => {
    setProfileOpen((previous) => !previous);
    setNotificationsOpen(false);
  };

  const handleNotificationClick = async (notification) => {
    const id = notification?._id || notification?.id;
    if (!id || busyNotificationId) return;

    setPanelError("");

    try {
      setBusyNotificationId(id);

      if (!notification.isRead) {
        await markNotificationRead(id);
        onNotificationsChange?.(
          notifications.map((item) =>
            String(item._id || item.id) === String(id)
              ? { ...item, isRead: true }
              : item
          )
        );
      }

      const destination =
        notification.link || notificationFallbackLink[notification.type] || "/notifications";
      navigateTo(destination);
    } catch (error) {
      setPanelError(error?.message || "Unable to open this notification.");
    } finally {
      setBusyNotificationId(null);
    }
  };

  const handleMarkAll = async () => {
    if (markingAll || unreadCount === 0) return;
    setPanelError("");

    try {
      setMarkingAll(true);
      await markAllNotificationsRead();
      onNotificationsChange?.(
        notifications.map((item) => ({ ...item, isRead: true }))
      );
    } catch (error) {
      setPanelError(error?.message || "Unable to mark notifications as read.");
    } finally {
      setMarkingAll(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
      <div className="flex min-h-[68px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: menu + breadcrumb */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Open navigation menu"
            className="finora-icon-btn lg:hidden"
          >
            <Menu size={20} />
          </button>

          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
              <span>Workspace</span>
              <span aria-hidden="true" className="text-slate-300">/</span>
              <span className="truncate text-slate-600">{page.title}</span>
            </p>
            <p className="mt-0.5 hidden truncate text-[13px] font-medium text-slate-500 xl:block">
              Your money, clearly organized.
            </p>
          </div>
        </div>

        {/* Right: search, notifications, profile */}
        <div className="flex shrink-0 items-center gap-2">
          <SearchField
            value={search}
            onChange={handleSearch}
            onClear={clearSearch}
            onSubmit={submitSearch}
            inputRef={searchRef}
          />

          {/* Notification center */}
          <div className="relative" ref={notificationsRef}>
            <button
              type="button"
              aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
              aria-expanded={notificationsOpen}
              aria-haspopup="dialog"
              onClick={toggleNotifications}
              className="finora-icon-btn relative"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            {notificationsOpen && (
              <div
                role="dialog"
                aria-label="Notifications"
                className="finora-pop absolute right-0 top-12 z-50 w-[min(380px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_24px_60px_-24px_rgba(8,27,31,0.35)]"
              >
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3.5">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Notifications</h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {unreadCount > 0
                        ? `${unreadCount} unread update${unreadCount === 1 ? "" : "s"}`
                        : "You are all caught up"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleMarkAll}
                    disabled={markingAll || unreadCount === 0}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11.5px] font-semibold text-emerald-700 transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {markingAll ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <CheckCheck size={14} />
                    )}
                    Mark all read
                  </button>
                </div>

                {(panelError || notificationsError) && (
                  <div className="border-b border-rose-100 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
                    {panelError || notificationsError}
                  </div>
                )}

                <div className="max-h-[360px] overflow-y-auto">
                  {notificationsLoading ? (
                    <div className="space-y-3 p-4" aria-busy="true">
                      {[0, 1, 2].map((item) => (
                        <div key={item} className="flex gap-3">
                          <div className="finora-skeleton h-9 w-9 rounded-xl" />
                          <div className="flex-1 space-y-2">
                            <div className="finora-skeleton h-3 w-3/4" />
                            <div className="finora-skeleton h-2.5 w-full" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : recentNotifications.length === 0 ? (
                    <div className="px-6 py-9 text-center">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                        <Bell size={22} />
                      </div>
                      <p className="mt-3 text-sm font-semibold text-slate-800">
                        Nothing needs your attention
                      </p>
                      <p className="mx-auto mt-1 max-w-[240px] text-xs leading-5 text-slate-500">
                        Budget alerts, payment reminders and account updates will appear here.
                      </p>
                    </div>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {recentNotifications.map((notification) => {
                        const id = notification._id || notification.id;
                        const Icon = notificationIcons[notification.type] || Bell;
                        const tone =
                          notificationTone[notification.type] || "bg-slate-100 text-slate-600";

                        return (
                          <li key={id}>
                            <button
                              type="button"
                              onClick={() => handleNotificationClick(notification)}
                              disabled={busyNotificationId === id}
                              className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50 ${
                                notification.isRead ? "bg-white" : "bg-emerald-50/35"
                              }`}
                            >
                              <span
                                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tone}`}
                              >
                                {busyNotificationId === id ? (
                                  <Loader2 size={16} className="animate-spin" />
                                ) : (
                                  <Icon size={16} />
                                )}
                              </span>

                              <span className="min-w-0 flex-1">
                                <span className="flex items-start justify-between gap-2">
                                  <span className="text-[13px] font-semibold leading-5 text-slate-800">
                                    {notification.title}
                                  </span>
                                  {!notification.isRead && (
                                    <span
                                      className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-500"
                                      aria-label="Unread"
                                    />
                                  )}
                                </span>
                                <span className="mt-0.5 line-clamp-2 block text-xs leading-5 text-slate-500">
                                  {notification.message}
                                </span>
                                <span className="mt-1.5 block text-[10.5px] font-medium text-slate-400">
                                  {relativeTime(notification.createdAt)}
                                </span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                <div className="border-t border-slate-100 p-2.5">
                  <button
                    type="button"
                    onClick={() => navigateTo("/notifications")}
                    className="finora-btn finora-btn-soft w-full"
                  >
                    View all notifications
                    <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Profile menu */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              aria-label="Open profile menu"
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              onClick={toggleProfile}
              className={`flex h-10 items-center gap-2 rounded-xl border p-1 pr-1.5 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:pr-2 ${
                profileOpen
                  ? "border-emerald-200 bg-emerald-50"
                  : "border-slate-200 bg-white hover:border-emerald-200 hover:bg-emerald-50/50"
              }`}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#0b1f2a] text-[11px] font-bold text-emerald-200">
                {initials || <UserRound size={16} />}
              </span>

              <span className="hidden max-w-[130px] text-left lg:block">
                <span className="block truncate text-xs font-bold text-slate-800">
                  {userName}
                </span>
                <span className="block truncate text-[10.5px] text-slate-500">
                  {userEmail}
                </span>
              </span>

              <ChevronDown
                size={14}
                className={`hidden text-slate-400 transition-transform duration-200 sm:block ${
                  profileOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {profileOpen && (
              <div
                role="menu"
                aria-label="Account menu"
                className="finora-pop absolute right-0 top-12 z-50 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white py-2 shadow-[0_24px_60px_-24px_rgba(8,27,31,0.35)]"
              >
                <div className="border-b border-slate-100 px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-sm font-bold text-emerald-700">
                      {initials || <UserRound size={18} />}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">{userName}</p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">{userEmail}</p>
                    </div>
                  </div>
                </div>

                <div className="py-1.5">
                  <DropdownItem icon={UserRound} onClick={() => navigateTo("/profile")}>
                    My Profile
                  </DropdownItem>
                  <DropdownItem icon={Settings} onClick={() => navigateTo("/settings")}>
                    Settings
                  </DropdownItem>
                  <DropdownItem icon={Users} onClick={() => navigateTo("/shared-expenses")}>
                    Shared Expenses
                  </DropdownItem>
                  <DropdownItem icon={Wallet} onClick={() => navigateTo("/saving-goals")}>
                    Savings Goals
                  </DropdownItem>
                  <DropdownItem icon={CircleHelp} onClick={() => navigateTo("/settings/contact")}>
                    Help & Support
                  </DropdownItem>
                </div>

                <div className="border-t border-slate-100 pt-1.5">
                  <DropdownItem icon={LogOut} onClick={handleLogout} tone="danger">
                    Log out
                  </DropdownItem>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile search */}
      <div className="px-4 pb-3 sm:px-6 md:hidden">
        <SearchField
          mobile
          value={search}
          onChange={handleSearch}
          onClear={clearSearch}
          onSubmit={submitSearch}
        />
      </div>
    </header>
  );
}
