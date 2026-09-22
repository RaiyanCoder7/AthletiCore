import {
  Bell,
  CheckCircle2,
  Menu,
  Moon,
  Sun,
  CalendarDays,
  HeartPulse,
  Trophy,
  X,
} from "lucide-react";

import { useEffect, useState } from "react";

import { auth } from "@/services/firebase/firebase";
import { getUserProfile } from "@/services/firebase/users";
import { getTrainingSessions } from "@/services/firebase/training";
import { getTodayRecovery } from "@/services/firebase/recovery";

import {
  applyTheme,
  getStoredTheme,
  getSystemTheme,
  type Theme,
} from "@/services/theme";

interface UserProfile {
  name?: string;
  role?: string;
  trainingReminders?: boolean;
  performanceUpdates?: boolean;
  recoveryTracking?: boolean;
}

interface NotificationItem {
  id: string;
  title: string;
  description: string;
  type: "training" | "recovery" | "performance";
  icon: typeof Bell;
}

type NavbarProps = {
  onMenuClick: () => void;
};

export default function Navbar({ onMenuClick }: NavbarProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [theme, setTheme] = useState<Theme>(getStoredTheme());
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [loadingNotifications, setLoadingNotifications] = useState(false);

  /* --------------------------------
      Load Profile
  -------------------------------- */
  useEffect(() => {
    const loadProfile = async () => {
      const user = auth.currentUser;
      if (!user) return;

      try {
        const data = await getUserProfile(user.uid);
        if (data) {
          setProfile(data as UserProfile);
        }

        const savedTheme = data?.appearance;
        if (
          savedTheme === "Dark" ||
          savedTheme === "Light" ||
          savedTheme === "System"
        ) {
          setTheme(savedTheme);
          applyTheme(savedTheme);
        }
      } catch (error) {
        console.error("Failed to load navbar profile:", error);
      }
    };

    loadProfile();
  }, []);

  /* --------------------------------
      Theme Synchronization
  -------------------------------- */
  useEffect(() => {
    const handleThemeChange = (event: Event) => {
      const customEvent = event as CustomEvent<Theme>;
      const newTheme = customEvent.detail;

      if (
        newTheme === "Dark" ||
        newTheme === "Light" ||
        newTheme === "System"
      ) {
        setTheme(newTheme);
        applyTheme(newTheme);
      }
    };

    window.addEventListener("athleticore-theme-change", handleThemeChange);

    return () => {
      window.removeEventListener(
        "athleticore-theme-change",
        handleThemeChange
      );
    };
  }, []);

  /* --------------------------------
      Theme Toggle
  -------------------------------- */
  const toggleTheme = () => {
    const currentEffectiveTheme =
      theme === "System" ? getSystemTheme() : theme;

    const newTheme = currentEffectiveTheme === "Dark" ? "Light" : "Dark";

    setTheme(newTheme);
    applyTheme(newTheme);

    window.dispatchEvent(
      new CustomEvent("athleticore-theme-change", {
        detail: newTheme,
      })
    );
  };

  /* --------------------------------
      Notifications
  -------------------------------- */
  const loadNotifications = async () => {
    const user = auth.currentUser;
    if (!user) return;

    try {
      setLoadingNotifications(true);

      const [trainingSessions, todayRecovery] = await Promise.all([
        getTrainingSessions(user.uid),
        getTodayRecovery(user.uid),
      ]);

      const generated: NotificationItem[] = [];

      /* Today's Recovery */
      if (todayRecovery && profile?.recoveryTracking !== false) {
        const recovery = todayRecovery.recoveryScore;
        generated.push({
          id: "recovery-today",
          title: "Recovery updated",
          description: `Today's recovery score is ${recovery}%.`,
          type: "recovery",
          icon: HeartPulse,
        });
      }

      /* Upcoming Training */
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const upcomingSession = trainingSessions
        .filter((session) => {
          if (session.status === "Completed" || session.status === "Rest") {
            return false;
          }
          const sessionDate = new Date(`${session.date}T00:00:00`);
          return sessionDate >= today;
        })
        .sort(
          (a, b) =>
            new Date(`${a.date}T00:00:00`).getTime() -
            new Date(`${b.date}T00:00:00`).getTime()
        )[0];

      if (upcomingSession && profile?.trainingReminders !== false) {
        // Show the date the way people say it, e.g. "Wednesday, 23 Sep".
        const readableDate = new Date(
          `${upcomingSession.date}T00:00:00`
        ).toLocaleDateString(undefined, {
          weekday: "long",
          day: "numeric",
          month: "short",
        });

        generated.push({
          id: `training-${upcomingSession.id}`,
          title: "Upcoming training",
          description: `${upcomingSession.workout} is planned for ${readableDate}.`,
          type: "training",
          icon: CalendarDays,
        });
      }

      /* Recently Completed */
      const completedSession = [...trainingSessions]
        .filter((session) => session.status === "Completed")
        .sort(
          (a, b) =>
            new Date(`${b.date}T00:00:00`).getTime() -
            new Date(`${a.date}T00:00:00`).getTime()
        )[0];

      if (completedSession && profile?.performanceUpdates !== false) {
        generated.push({
          id: `completed-${completedSession.id}`,
          title: "Workout completed",
          description: `You completed ${completedSession.workout}.`,
          type: "performance",
          icon: Trophy,
        });
      }

      setNotifications(generated);
    } catch (error) {
      console.error("Failed to load notifications:", error);
    } finally {
      setLoadingNotifications(false);
    }
  };

  const handleNotificationClick = () => {
    const opening = !notificationsOpen;
    setNotificationsOpen(opening);
    if (opening) {
      loadNotifications();
    }
  };

  /* --------------------------------
      User Display
  -------------------------------- */
  const name = profile?.name || auth.currentUser?.displayName || "Athlete";
  const role = profile?.role || "athlete";
  const initial = name.charAt(0).toUpperCase();

  const isDark =
    theme === "System" ? getSystemTheme() === "Dark" : theme === "Dark";

  return (
    <header className="relative z-50 flex h-16 shrink-0 items-center justify-between border-b border-white/8 bg-[#070B0E]/90 px-6 text-neutral-100 backdrop-blur-xl selection:bg-[#4ADE80] selection:text-black">
      {/* Left side: menu button, only needed where the sidebar is a drawer */}
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open menu"
          className="flex h-10 w-10 items-center justify-center rounded-md border border-white/10 bg-[#0B1017] text-neutral-400 transition hover:border-white/20 hover:text-white lg:hidden"
        >
          <Menu size={18} />
        </button>
      </div>

      {/* Right Side: Notifications, Theme Switch, Profile */}
      <div className="flex items-center gap-3">
        {/* Notification Bell */}
        <div className="relative">
          <button
            type="button"
            onClick={handleNotificationClick}
            aria-label="Notifications"
            aria-expanded={notificationsOpen}
            className="relative flex h-10 w-10 items-center justify-center rounded-md border border-white/10 bg-[#0B1017] text-neutral-400 transition hover:border-white/20 hover:text-white"
          >
            <Bell size={18} />
            {notifications.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#22C55E] px-1 text-[10px] font-black text-black">
                {notifications.length > 9 ? "9+" : notifications.length}
              </span>
            )}
          </button>

          {/* Notifications Dropdown Panel */}
          {notificationsOpen && (
            <div className="absolute right-0 top-14 z-50 w-80 overflow-hidden rounded-md border border-white/10 bg-[#0B1017] shadow-[0_20px_60px_rgba(0,0,0,0.9)] sm:w-96">
              <div className="flex items-center justify-between border-b border-white/8 px-4 py-3.5">
                <div>
                  <h3 className="text-sm font-bold tracking-tight text-white">
                    Notifications
                  </h3>
                  <p className="text-xs text-neutral-400">
                    Updates about your training and recovery
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(false)}
                  aria-label="Close notifications"
                  className="rounded-md p-1 text-neutral-500 transition hover:bg-white/5 hover:text-white"
                >
                  <X size={16} />
                </button>
              </div>

              {loadingNotifications ? (
                <div className="px-4 py-10 text-center text-sm text-neutral-400">
                  Loading your notifications...
                </div>
              ) : notifications.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <CheckCircle2
                    className="mx-auto text-[#22C55E]"
                    size={28}
                  />
                  <p className="mt-2.5 text-sm font-bold text-white">
                    You&apos;re all caught up
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-400">
                    No new notifications.
                  </p>
                </div>
              ) : (
                <div className="max-h-80 divide-y divide-white/5 overflow-y-auto">
                  {notifications.map((notification) => {
                    const Icon = notification.icon;
                    return (
                      <div
                        key={notification.id}
                        className="flex gap-3 px-4 py-3.5 transition hover:bg-white/3"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]">
                          <Icon size={16} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white">
                            {notification.title}
                          </p>
                          <p className="mt-0.5 text-xs leading-relaxed text-neutral-400">
                            {notification.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Theme Toggle Button */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={
            isDark ? "Switch to light theme" : "Switch to dark theme"
          }
          className="flex h-10 w-10 items-center justify-center rounded-md border border-white/10 bg-[#0B1017] text-neutral-400 transition hover:border-white/20 hover:text-white"
        >
          {isDark ? (
            <Sun size={17} className="text-[#22C55E]" />
          ) : (
            <Moon size={17} />
          )}
        </button>

        {/* User Identity */}
        <div className="flex items-center gap-3 rounded-md border border-white/10 bg-[#0B1017] px-3 py-1.5 transition hover:border-white/20">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#22C55E] text-sm font-black text-black">
            {initial}
          </div>
          <div className="hidden text-left sm:block">
            <p className="text-sm font-bold leading-tight text-white">
              {name}
            </p>
            <p className="text-xs font-semibold capitalize leading-tight text-[#22C55E]">
              {role}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}