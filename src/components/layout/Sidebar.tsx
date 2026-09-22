import { NavLink } from "react-router-dom";
import {
  Activity,
  BarChart3,
  Calendar,
  Dumbbell,
  LayoutDashboard,
  LogOut,
  Settings,
  Shield,
  Target,
  User,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";

import { useAuth } from "@/app/providers/useAuth";
import { logoutUser } from "@/services/firebase/auth";
import type { UserRole } from "@/services/firebase/users";

interface MenuItem {
  name: string;
  path: string;
  icon: LucideIcon;
}

const MENUS: Record<UserRole, MenuItem[]> = {
  athlete: [
    { name: "Dashboard", path: "/athlete", icon: LayoutDashboard },
    { name: "Profile", path: "/profile", icon: User },
    { name: "Analytics", path: "/analytics", icon: BarChart3 },
    { name: "Training", path: "/training", icon: Dumbbell },
    { name: "Goals", path: "/goals", icon: Target },
    { name: "Calendar", path: "/calendar", icon: Calendar },
    { name: "Settings", path: "/settings", icon: Settings },
  ],
  coach: [
    { name: "Dashboard", path: "/coach", icon: LayoutDashboard },
    { name: "Athletes", path: "/coach/athletes", icon: Users },
    { name: "Teams", path: "/coach/teams", icon: Shield },
    { name: "Training", path: "/coach/training", icon: Dumbbell },
    { name: "Performance", path: "/coach/performance", icon: Activity },
    { name: "Calendar", path: "/calendar", icon: Calendar },
    { name: "Settings", path: "/settings", icon: Settings },
  ],
  manager: [
    { name: "Dashboard", path: "/manager", icon: LayoutDashboard },
    { name: "Calendar", path: "/calendar", icon: Calendar },
    { name: "Settings", path: "/settings", icon: Settings },
  ],
};

const ROLE_LABEL: Record<UserRole, string> = {
  athlete: "Athlete",
  coach: "Coach",
  manager: "Manager",
};

// Dashboard links should only be active on the exact path.
const EXACT_PATHS = ["/athlete", "/coach", "/manager"];

type SidebarProps = {
  isOpen: boolean;
  onClose: () => void;
};

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  // Role comes from the shared auth state, so there is no extra Firestore read.
  const { role } = useAuth();
  const currentRole: UserRole = role ?? "athlete";
  const menu = MENUS[currentRole];

  const handleLogout = async () => {
    try {
      await logoutUser();
      // The route guard sends signed-out users to /login.
    } catch (error) {
      console.error("Failed to log out:", error);
    }
  };

  return (
    <>
      {/* Backdrop: phones and tablets only */}
      {isOpen && (
        <div
          onClick={onClose}
          aria-hidden="true"
          className="fixed inset-0 z-60 bg-black/75 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Drawer on small screens, permanent panel from lg up */}
      <aside
        className={`fixed inset-y-0 left-0 z-70 flex w-64 shrink-0 flex-col border-r border-white/8 bg-[#0B1017] text-neutral-100 transition-transform duration-300 ease-in-out lg:static lg:z-auto lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/8 px-6">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center border border-[#22C55E]/40 bg-[#22C55E]/10 p-1.5">
              <img
                src="/favicon.svg"
                alt=""
                className="size-full object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </span>
            <span className="text-xl font-black tracking-tight text-white">
              Athleti<span className="text-[#22C55E]">core</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="p-1.5 text-neutral-400 transition hover:text-white lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4" aria-label="Main">
          <p className="px-6 pb-3 text-xs font-semibold text-neutral-500">
            {ROLE_LABEL[currentRole]} area
          </p>

          {menu.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={EXACT_PATHS.includes(item.path)}
                onClick={onClose}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 px-6 py-3.5 text-[13px] font-bold uppercase tracking-wider transition-colors ${
                    isActive
                      ? "bg-white/5 text-white"
                      : "text-neutral-400 hover:bg-white/3 hover:text-white"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      aria-hidden="true"
                      className={`absolute inset-y-0 left-0 w-1 bg-[#22C55E] transition-opacity ${
                        isActive ? "opacity-100" : "opacity-0"
                      }`}
                    />
                    <Icon
                      size={18}
                      className={
                        isActive
                          ? "text-[#22C55E]"
                          : "text-neutral-500 group-hover:text-neutral-300"
                      }
                    />
                    <span>{item.name}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Log out */}
        <div className="border-t border-white/8">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 px-6 py-4 text-[13px] font-bold uppercase tracking-wider text-neutral-400 transition-colors hover:bg-white/3 hover:text-white"
          >
            <LogOut size={18} className="text-neutral-500" />
            <span>Log out</span>
          </button>
        </div>
      </aside>
    </>
  );
}