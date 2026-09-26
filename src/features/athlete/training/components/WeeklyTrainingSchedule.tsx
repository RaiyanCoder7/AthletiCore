import { useEffect, useState } from "react";
import { CalendarDays, Clock, Dumbbell } from "lucide-react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";

import { auth } from "@/services/firebase/firebase";
import { getTrainingSessions } from "@/services/firebase/training";
import type { TrainingSession } from "@/services/firebase/training";

function getWeekStart(date: Date) {
  const result = new Date(date);
  const day = result.getDay();
  const difference = day === 0 ? 6 : day - 1;
  result.setDate(result.getDate() - difference);
  result.setHours(0, 0, 0, 0);
  return result;
}

function getWeekEnd(date: Date) {
  const result = new Date(date);
  result.setDate(result.getDate() + 6);
  result.setHours(23, 59, 59, 999);
  return result;
}

function getSessionStatus(session: TrainingSession) {
  if (session.status === "Completed") return "Completed";
  if (session.status === "In Progress") return "In Progress";
  if (session.status === "Rest") return "Rest";

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const sessionDate = new Date(`${session.date}T00:00:00`);

  if (sessionDate.getTime() === today.getTime()) return "Today";
  if (sessionDate < today) return "Missed";
  return "Upcoming";
}

// A small, consistent palette instead of one color per status: green for
// good/done-or-actionable-now, amber for active, rose for missed, muted for
// everything else neutral.
const STATUS_STYLES: Record<string, string> = {
  Completed: "border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:border-[#22C55E]/50 dark:text-[#22C55E]",
  "In Progress": "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  Today: "border-[#22C55E]/50 bg-[#22C55E]/10 text-[#22C55E]",
  Missed: "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400",
  Rest: "border-border bg-muted/40 text-muted-foreground",
  Upcoming: "border-border text-muted-foreground",
};

export default function WeeklyTrainingSchedule() {
  const [schedule, setSchedule] = useState<TrainingSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSchedule = async () => {
      const user = auth.currentUser;

      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const sessions = await getTrainingSessions(user.uid);

        const today = new Date();
        const weekStart = getWeekStart(today);
        const weekEnd = getWeekEnd(weekStart);

        const weeklySessions = sessions
          .filter((session) => {
            const sessionDate = new Date(`${session.date}T00:00:00`);
            return sessionDate >= weekStart && sessionDate <= weekEnd;
          })
          .sort((a, b) => a.date.localeCompare(b.date));

        setSchedule(weeklySessions);
      } catch (error) {
        console.error("Failed to load training schedule:", error);
      } finally {
        setLoading(false);
      }
    };

    loadSchedule();
  }, []);

  return (
    <DashboardCard id="weekly-training-schedule" accent="emerald">
      <SectionHeading
        title="This week's schedule"
        subtitle="Your planned workouts for this week"
        action={
          <div className="border border-[#22C55E]/30 bg-[#22C55E]/10 p-2.5 text-[#22C55E]">
            <CalendarDays size={20} />
          </div>
        }
      />

      <div className="mt-6">
        {loading ? (
          <div className="py-10 text-center text-sm text-muted-foreground">Loading...</div>
        ) : schedule.length === 0 ? (
          <div className="border border-dashed border-border py-10 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]">
              <Dumbbell size={22} />
            </div>
            <p className="text-base font-bold text-foreground">No sessions this week</p>
            <p className="mt-1 text-sm text-muted-foreground">Add a session to build your weekly plan.</p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {schedule.map((item) => {
              const status = getSessionStatus(item);
              const sessionDate = new Date(`${item.date}T00:00:00`);

              return (
                <li key={item.id} className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-40 items-center gap-4">
                    <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center border border-border bg-muted/20">
                      <span className="text-[10px] font-bold uppercase text-muted-foreground">
                        {sessionDate.toLocaleDateString(undefined, { month: "short" })}
                      </span>
                      <span className="text-lg font-black leading-none text-foreground">
                        {sessionDate.getDate()}
                      </span>
                    </div>

                    <div>
                      <p className="text-base font-bold text-foreground">
                        {item.day || sessionDate.toLocaleDateString(undefined, { weekday: "long" })}
                      </p>
                      <p className="text-sm text-muted-foreground">{item.type}</p>
                    </div>
                  </div>

                  <div className="flex flex-1 items-center gap-3">
                    <div className="hidden border border-[#22C55E]/30 bg-[#22C55E]/10 p-2.5 text-[#22C55E] sm:block">
                      <Dumbbell size={18} />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-base font-bold text-foreground">{item.workout}</p>
                      <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                        <Clock size={13} />
                        <span>
                          {item.time} • {item.duration}
                        </span>
                      </div>
                    </div>
                  </div>

                  <span
                    className={`w-fit border px-2.5 py-1 text-xs font-bold uppercase tracking-wide ${STATUS_STYLES[status] ?? STATUS_STYLES.Upcoming}`}
                  >
                    {status}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </DashboardCard>
  );
}