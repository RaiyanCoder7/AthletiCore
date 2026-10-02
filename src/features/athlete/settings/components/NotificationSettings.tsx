import { useEffect, useState } from "react";
import { Bell, CalendarDays, CheckCircle2, Loader2, Mail, Save, ShieldAlert, Trophy } from "lucide-react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import Button from "@/components/ui/Button";

import { auth } from "@/services/firebase/firebase";
import { getUserProfile, updateUserProfile } from "@/services/firebase/users";

type NotificationState = {
  trainingReminders: boolean;
  performanceUpdates: boolean;
  emailNotifications: boolean;
};

export default function NotificationSettings() {
  const [role, setRole] = useState<"athlete" | "coach" | "manager">("athlete");
  const [notifications, setNotifications] = useState<NotificationState>({
    trainingReminders: true,
    performanceUpdates: true,
    emailNotifications: false,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadNotifications = async () => {
      const user = auth.currentUser;
      if (!user) {
        if (isMounted) setLoading(false);
        return;
      }

      try {
        const profile = await getUserProfile(user.uid);
        if (!isMounted) return;

        if (profile) {
          const userRole = (profile.role?.toLowerCase() || "athlete") as "athlete" | "coach" | "manager";
          setRole(userRole);

          setNotifications({
            trainingReminders: profile.trainingReminders ?? true,
            performanceUpdates: profile.performanceUpdates ?? true,
            emailNotifications: profile.emailNotifications ?? false,
          });
        }
      } catch (err) {
        console.error("Failed to load notification settings:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadNotifications();
    return () => {
      isMounted = false;
    };
  }, []);

  const toggleNotification = (key: keyof NotificationState) => {
    setNotifications((current) => ({ ...current, [key]: !current[key] }));
    setMessage("");
    setError("");
  };

  const handleSave = async () => {
    const user = auth.currentUser;
    if (!user) {
      setError("You must be logged in to save settings.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      await updateUserProfile(user.uid, {
        trainingReminders: notifications.trainingReminders,
        performanceUpdates: notifications.performanceUpdates,
        emailNotifications: notifications.emailNotifications,
      });

      setMessage("Notification settings saved.");
    } catch (err) {
      console.error("Failed to save notification settings:", err);
      setError("Unable to save notification settings.");
    } finally {
      setSaving(false);
    }
  };

  const isCoach = role === "coach";

  const notificationItems = isCoach
    ? [
        {
          key: "trainingReminders" as const,
          title: "Session reminders",
          description: "Get reminded before your team's scheduled sessions.",
          icon: CalendarDays,
        },
        {
          key: "performanceUpdates" as const,
          title: "Athlete readiness alerts",
          description: "Get alerted when an athlete's readiness drops low.",
          icon: ShieldAlert,
        },
        {
          key: "emailNotifications" as const,
          title: "Weekly team digest",
          description: "A weekly email summary of team readiness and attendance.",
          icon: Mail,
        },
      ]
    : [
        {
          key: "trainingReminders" as const,
          title: "Training reminders",
          description: "Get notified before your scheduled training sessions.",
          icon: CalendarDays,
        },
        {
          key: "performanceUpdates" as const,
          title: "Performance updates",
          description: "Get notified when your performance metrics change.",
          icon: Trophy,
        },
        {
          key: "emailNotifications" as const,
          title: "Email notifications",
          description: "Get important announcements and updates by email.",
          icon: Mail,
        },
      ];

  return (
    <section>
      <SectionHeading
        title="Notifications"
        subtitle={isCoach ? "Choose which team alerts you receive" : "Choose which notifications you want to receive"}
      />

      <DashboardCard accent="emerald" className="mt-6">
        {error && (
          <div className="mb-5 flex items-start gap-3 border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-400">
            <span className="font-bold">Error:</span>
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="mb-5 flex items-start gap-3 border border-[#22C55E]/30 bg-[#22C55E]/10 px-4 py-3 text-sm text-emerald-700 dark:text-[#22C55E]">
            <CheckCircle2 className="mt-0.5 shrink-0" size={16} />
            <span>{message}</span>
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="flex items-center gap-4 border border-border bg-muted/10 p-4">
                <div className="h-11 w-11 shrink-0 animate-pulse bg-muted/50" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-40 animate-pulse bg-muted/50" />
                  <div className="h-3 w-64 animate-pulse bg-muted/30" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {notificationItems.map((item) => {
                const Icon = item.icon;
                const enabled = notifications[item.key];

                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-4 border border-border bg-muted/10 p-4"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]">
                        <Icon size={19} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="text-base font-bold text-foreground">{item.title}</h3>
                        <p className="mt-0.5 text-sm text-muted-foreground">{item.description}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={`Toggle ${item.title}`}
                      onClick={() => toggleNotification(item.key)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                        enabled ? "bg-[#22C55E]" : "bg-muted-foreground/30"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition ${
                          enabled ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex items-center gap-3 border border-border bg-muted/20 p-3.5">
              <Bell size={16} className="shrink-0 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                {isCoach
                  ? "Alerts sync to every device you're signed in on."
                  : "Notification preferences sync to every device you're signed in on."}
              </p>
            </div>

            <div className="mt-6 flex justify-end border-t border-border pt-5">
              <Button variant="primary" size="sm" onClick={handleSave} disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    <span>Save</span>
                  </>
                )}
              </Button>
            </div>
          </>
        )}
      </DashboardCard>
    </section>
  );
}