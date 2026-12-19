import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  ReceiptText,
  Wallet,
  ChartNoAxesCombined,
  Landmark,
} from "lucide-react";

const links = [
  { label: "Overview", path: "/dashboard", icon: LayoutDashboard },
  { label: "Activity", path: "/transactions", icon: ReceiptText },
  { label: "Budgets", path: "/budgets", icon: Wallet },
  { label: "Reports", path: "/reports", icon: ChartNoAxesCombined },
  { label: "Banking", path: "/banking", icon: Landmark },
];

export default function MobileNavigation() {
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/95 px-2 pt-2 pb-[max(env(safe-area-inset-bottom),8px)] shadow-[0_-10px_30px_-18px_rgba(8,27,31,0.28)] backdrop-blur-xl lg:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
        {links.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === "/dashboard"}
            className={({ isActive }) =>
              `group relative flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10.5px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                isActive ? "text-emerald-800" : "text-slate-500 hover:text-slate-800"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`flex h-7 w-10 items-center justify-center rounded-lg transition-all ${
                    isActive ? "bg-emerald-50 text-emerald-700" : "text-slate-500"
                  }`}
                >
                  <Icon size={20} strokeWidth={isActive ? 2.3 : 1.8} aria-hidden="true" />
                </span>
                <span className="truncate">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
