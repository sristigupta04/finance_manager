import { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import MobileNavigation from "./MobileNavigation";
import { getNotifications } from "../../services/Notification";

const COLLAPSE_KEY = "finora:sidebar-collapsed";

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(COLLAPSE_KEY) === "true";
  });

  const [notifications, setNotifications] = useState([]);
  const [notificationsLoading, setNotificationsLoading] = useState(true);
  const [notificationsError, setNotificationsError] = useState("");

  const location = useLocation();

  const loadNotifications = useCallback(async () => {
    setNotificationsLoading(true);
    setNotificationsError("");

    try {
      const items = await getNotifications();
      setNotifications(Array.isArray(items) ? items : []);
    } catch (error) {
      setNotificationsError(
        error?.message || "Unable to load notifications right now."
      );
    } finally {
      setNotificationsLoading(false);
    }
  }, []);

  // Load the notification feed once for the shell, then refresh on request.
  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    const handleRefresh = () => loadNotifications();
    window.addEventListener("finora:notifications-changed", handleRefresh);
    return () =>
      window.removeEventListener("finora:notifications-changed", handleRefresh);
  }, [loadNotifications]);

  const closeSidebar = useCallback(() => setSidebarOpen(false), []);
  const toggleSidebar = useCallback(() => setSidebarOpen((previous) => !previous), []);

  const toggleCollapsed = useCallback(() => {
    setSidebarCollapsed((previous) => {
      const next = !previous;
      try {
        window.localStorage.setItem(COLLAPSE_KEY, String(next));
      } catch {
        // The preference is a convenience only.
      }
      return next;
    });
  }, []);

  useEffect(() => {
    closeSidebar();
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [location.pathname, location.search, closeSidebar]);

  useEffect(() => {
    if (!sidebarOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    const handleEscape = (event) => {
      if (event.key === "Escape") closeSidebar();
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [sidebarOpen, closeSidebar]);

  const unreadCount = notifications.filter((item) => !item.isRead).length;

  return (
    <div className="min-h-screen min-w-0 overflow-x-hidden bg-[var(--finora-canvas)] text-[var(--finora-ink)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-xl focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-emerald-800 focus:shadow-lg"
      >
        Skip to main content
      </a>

      <Sidebar
        open={sidebarOpen}
        onClose={closeSidebar}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleCollapsed}
        unreadCount={unreadCount}
      />

      <div
        className={`min-h-screen min-w-0 transition-[padding] duration-300 ease-out ${
          sidebarCollapsed ? "lg:pl-[84px]" : "lg:pl-[272px]"
        }`}
      >
        <Navbar
          onMenuClick={toggleSidebar}
          notifications={notifications}
          unreadCount={unreadCount}
          notificationsLoading={notificationsLoading}
          notificationsError={notificationsError}
          onRefreshNotifications={loadNotifications}
          onNotificationsChange={setNotifications}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto min-h-[calc(100vh-68px)] w-full min-w-0 max-w-[1640px] px-4 py-5 pb-28 outline-none sm:px-6 sm:py-6 sm:pb-28 lg:px-8 lg:py-7 lg:pb-10"
        >
          <Outlet />
        </main>
      </div>

      <div className="lg:hidden">
        <MobileNavigation />
      </div>
    </div>
  );
}
