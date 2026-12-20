import { useEffect, useMemo, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ReceiptText,
  Wallet,
  Landmark,
  Repeat2,
  ChartNoAxesCombined,
  Target,
  Tags,
  Bell,
  Settings,
  Users,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  X,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";

import { useAuth } from "../../context/Authcontext";

const navigationGroups = [
  {
    label: "Overview",
    items: [
      { label: "Overview", path: "/dashboard", icon: LayoutDashboard, end: true },
      { label: "Transactions", path: "/transactions", icon: ReceiptText },
      { label: "Budgets", path: "/budgets", icon: Wallet },
      {
        label: "Banking",
        path: "/banking",
        icon: Landmark,
        match: [
          "/banking",
          "/bank-accounts",
          "/bank-transactions",
          "/credit-cards",
          "/bank-statements",
          "/transfers",
          "/money-transfers",
          "/reconciliation",
        ],
      },
    ],
  },
  {
    label: "Plan & analyze",
    items: [
      { label: "Recurring Transactions", path: "/recurring", icon: Repeat2 },
      { label: "Reports", path: "/reports", icon: ChartNoAxesCombined },
      { label: "Savings Goals", path: "/saving-goals", icon: Target },
      { label: "Categories", path: "/categories", icon: Tags },
      { label: "Shared Expenses", path: "/shared-expenses", icon: Users },
    ],
  },
  {
    label: "Personal",
    items: [
      { label: "Notifications", path: "/notifications", icon: Bell },
      { label: "Settings", path: "/settings", icon: Settings, end: false },
    ],
  },
];

function matchesPath(item, pathname) {
  if (item.match) {
    return item.match.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
  }

  if (item.end) return pathname === item.path;

  return pathname === item.path || pathname.startsWith(`${item.path}/`);
}

function SidebarLink({ item, collapsed, onClose, badge, nested = false }) {
  const { label, path, icon: Icon, end = false } = item;

  return (
    <NavLink
      to={path}
      end={end}
      onClick={onClose}
      title={collapsed ? label : undefined}
      className={({ isActive }) =>
        [
          "group relative flex min-h-11 items-center rounded-xl text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/70",
          collapsed ? "justify-center px-2.5" : "gap-3 px-3",
          isActive
            ? "bg-white/[0.09] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]"
            : "text-slate-400 hover:bg-white/[0.05] hover:text-slate-100",
        ].join(" ")
      }
    >
      {({ isActive }) => (
        <>
          <span
            aria-hidden="true"
            className={`absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full transition-all ${
              isActive ? "bg-emerald-300 opacity-100" : "opacity-0"
            }`}
          />

          <Icon
            size={19}
            strokeWidth={isActive ? 2.2 : 1.8}
            className={`shrink-0 transition-colors ${
              isActive ? "text-emerald-300" : "text-slate-500 group-hover:text-slate-300"
            }`}
            aria-hidden="true"
          />

          {!collapsed && (
            <span className="min-w-0 flex-1 truncate">{label}</span>
          )}

          {!collapsed && badge > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-400 px-1.5 text-[10px] font-bold text-emerald-950">
              {badge > 99 ? "99+" : badge}
            </span>
          )}

          {collapsed && badge > 0 && (
            <span
              aria-hidden="true"
              className="absolute right-2 top-2 h-2 w-2 rounded-full bg-emerald-300 ring-2 ring-[#0b1f2a]"
            />
          )}
        </>
      )}
    </NavLink>
  );
}

export default function Sidebar({
  open = false,
  onClose,
  collapsed = false,
  onToggleCollapse,
  unreadCount = 0,
}) {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [loggingOut, setLoggingOut] = useState(false);

  const userName = user?.name || user?.fullName || "Finora member";
  const userEmail = user?.email || "Personal account";

  const avatarLetter = useMemo(
    () => String(userName || userEmail || "F").trim().charAt(0).toUpperCase() || "F",
    [userName, userEmail]
  );

  const groups = useMemo(
    () =>
      navigationGroups.map((group) => ({
        ...group,
        items: group.items.map((item) => ({
          ...item,
          active: matchesPath(item, location.pathname),
        })),
      })),
    [location.pathname]
  );

  useEffect(() => {
    if (!open) return undefined;

    const handleEscape = (event) => {
      if (event.key === "Escape") onClose?.();
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [open, onClose]);

  const handleLogout = async () => {
    if (loggingOut) return;

    try {
      setLoggingOut(true);
      await logout();
      onClose?.();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close navigation overlay"
          onClick={onClose}
          className="finora-glass-overlay fixed inset-0 z-40 lg:hidden"
        />
      )}

      <aside
        id="app-sidebar"
        aria-label="Main sidebar"
        className={[
          "fixed inset-y-0 left-0 z-50 flex max-w-[86vw] flex-col border-r border-white/[0.06] bg-[#0b1f2a] text-white shadow-[18px_0_50px_-32px_rgba(4,20,26,0.65)] transition-[width,transform] duration-300 ease-out",
          collapsed ? "lg:w-[84px]" : "lg:w-[272px]",
          open ? "w-[272px] translate-x-0" : "w-[272px] -translate-x-full lg:translate-x-0",
        ].join(" ")}
      >
        {/* Brand */}
        <div
          className={`flex h-[72px] shrink-0 items-center border-b border-white/[0.06] ${
            collapsed ? "justify-center px-3" : "justify-between px-5"
          }`}
        >
          <NavLink
            to="/dashboard"
            onClick={onClose}
            className="flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/70"
            aria-label="Finora home"
          >
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-emerald-400 text-emerald-950 shadow-[0_10px_24px_-12px_rgba(94,212,176,0.9)]">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M6.5 19V5.5h11M6.5 12.2h8.2" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>

            {!collapsed && (
              <span className="min-w-0">
                <span className="block truncate text-[19px] font-extrabold tracking-[-0.03em] text-white">
                  Finora
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Personal finance
                </span>
              </span>
            )}
          </NavLink>

          {!collapsed && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Collapse sidebar"
                className="hidden h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-white/[0.06] hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/70 lg:flex"
              >
                <PanelLeftClose size={18} />
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close sidebar"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white/[0.06] hover:text-white lg:hidden"
              >
                <X size={19} />
              </button>
            </div>
          )}

          {collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              className="absolute -right-3 top-[88px] hidden h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-md transition hover:text-emerald-700 lg:flex"
            >
              <PanelLeftOpen size={14} />
            </button>
          )}
        </div>

        {/* Navigation */}
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-3 pb-5 pt-3">
          {groups.map((group, groupIndex) => (
            <section
              key={group.label}
              className={groupIndex > 0 ? "mt-5 border-t border-white/[0.05] pt-4" : ""}
              aria-label={group.label}
            >
              {!collapsed && (
                <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-600">
                  {group.label}
                </p>
              )}

              {collapsed && groupIndex > 0 && (
                <div className="mx-auto mb-3 h-px w-6 bg-white/[0.08]" aria-hidden="true" />
              )}

              <nav className="space-y-1">
                {group.items.map((item) => (
                  <SidebarLink
                    key={item.path}
                    item={item}
                    collapsed={collapsed}
                    onClose={onClose}
                    badge={item.path === "/notifications" ? unreadCount : 0}
                  />
                ))}
              </nav>
            </section>
          ))}

          {!collapsed && (
            <div className="relative mt-6 overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.035] p-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300">
                  <ShieldCheck size={16} />
                </span>
                <p className="text-[13px] font-semibold text-white">Clarity builds confidence</p>
              </div>
              <p className="mt-2.5 text-[11.5px] leading-5 text-slate-500">
                Review your spending weekly and keep every goal visible.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose?.();
                  navigate("/reports");
                }}
                className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-semibold text-emerald-300 transition hover:text-emerald-200"
              >
                View reports
                <ChevronRight size={13} />
              </button>
            </div>
          )}
        </div>

        {/* Account footer */}
        <div
          className={`shrink-0 border-t border-white/[0.06] bg-[#081821]/70 ${
            collapsed ? "p-3" : "p-4"
          }`}
        >
          {!collapsed ? (
            <div className="mb-3 flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.07] text-sm font-bold text-emerald-200 ring-1 ring-white/[0.06]">
                {avatarLetter}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold text-white">{userName}</span>
                <span className="block truncate text-[11px] text-slate-500">{userEmail}</span>
              </span>
            </div>
          ) : (
            <div className="mb-3 flex justify-center" title={userName}>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.07] text-sm font-bold text-emerald-200 ring-1 ring-white/[0.06]">
                {avatarLetter}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            title={collapsed ? "Log out" : undefined}
            className={`flex min-h-10 w-full items-center rounded-xl text-[13px] font-semibold text-slate-400 transition hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/70 disabled:opacity-50 ${
              collapsed ? "justify-center px-2" : "gap-3 px-3"
            }`}
          >
            <LogOut size={17} />
            {!collapsed && <span>{loggingOut ? "Signing out..." : "Log out"}</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
