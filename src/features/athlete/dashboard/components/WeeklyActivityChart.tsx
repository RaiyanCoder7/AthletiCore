import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SectionHeading from "@/components/ui/SectionHeading";

import { auth } from "@/services/firebase/firebase";
import { getTrainingSessions } from "@/services/firebase/training";

import type { TrainingSession } from "@/services/firebase/training";

interface DayActivity {
  day: string;
  date: string;
  sessions: number;
  isToday: boolean;
}

export default function WeeklyActivityChart() {
  const [data, setData] = useState<DayActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalSessions, setTotalSessions] = useState(0);

  useEffect(() => {
    const loadWeeklyActivity = async () => {
      const user = auth.currentUser;

      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const sessions = await getTrainingSessions(user.uid);

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Start of current week (Monday)
        const startOfWeek = new Date(today);
        const currentDayOfWeek = startOfWeek.getDay();
        const difference = currentDayOfWeek === 0 ? 6 : currentDayOfWeek - 1;

        startOfWeek.setDate(startOfWeek.getDate() - difference);
        startOfWeek.setHours(0, 0, 0, 0);

        const weekData: DayActivity[] = [];
        let totalCount = 0;

        // Populate Monday -> Sunday
        for (let i = 0; i < 7; i++) {
          const currentDay = new Date(startOfWeek);
          currentDay.setDate(startOfWeek.getDate() + i);

          const year = currentDay.getFullYear();
          const month = String(currentDay.getMonth() + 1).padStart(2, "0");
          const date = String(currentDay.getDate()).padStart(2, "0");
          const dateString = `${year}-${month}-${date}`;

          const isCurrentToday =
            currentDay.toDateString() === today.toDateString();

          const sessionsForDay = sessions.filter(
            (session: TrainingSession) =>
              session.date === dateString && session.status !== "Rest"
          );

          totalCount += sessionsForDay.length;

          weekData.push({
            day: currentDay.toLocaleDateString("en-US", { weekday: "short" }),
            date: dateString,
            sessions: sessionsForDay.length,
            isToday: isCurrentToday,
          });
        }

        setTotalSessions(totalCount);
        setData(weekData);
      } catch (error) {
        console.error("Failed to load weekly activity:", error);
      } finally {
        setLoading(false);
      }
    };

    loadWeeklyActivity();
  }, []);

  const hasActivity = data.some((item) => item.sessions > 0);

  // Minimum scale of 3 so a single session doesn't fill the whole bar
  const maxSessionCount = Math.max(3, ...data.map((item) => item.sessions));

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <SectionHeading
          title="Weekly activity"
          subtitle="Sessions per day, Monday to Sunday"
        />

        {hasActivity && (
          <div className="mb-4 inline-flex items-center gap-1.5 self-start border border-border px-3 py-1 text-sm text-muted-foreground sm:mb-0 sm:self-auto">
            <strong className="font-bold text-foreground">{totalSessions}</strong>
            <span>session{totalSessions === 1 ? "" : "s"} this week</span>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex min-h-56 flex-1 items-center justify-center">
          <p className="animate-pulse text-sm text-muted-foreground">
            Loading your week...
          </p>
        </div>
      ) : !hasActivity ? (
        <div className="flex min-h-56 flex-1 flex-col items-center justify-center border border-dashed border-border p-6 text-center">
          <p className="text-base font-bold text-foreground">
            No training this week yet
          </p>
          <p className="mt-1 max-w-xs text-sm text-muted-foreground">
            Log a session and your week will show up here as a chart.
          </p>
          <Link
            to="/training"
            className="mt-5 inline-flex bg-[#22C55E] px-5 py-2.5 text-sm font-bold text-black transition-colors hover:bg-[#4ADE80]"
          >
            Log a session
          </Link>
        </div>
      ) : (
        <div className="relative mt-6 flex min-h-56 flex-1 flex-col justify-end pt-6">
          {/* Faint horizontal reference lines */}
          <div className="pointer-events-none absolute inset-x-0 bottom-8 top-4 flex flex-col justify-between opacity-40">
            <div className="border-b border-dashed border-border" />
            <div className="border-b border-dashed border-border" />
            <div className="border-b border-dashed border-border" />
          </div>

          {/* Bar columns */}
          <div className="relative z-10 grid grid-cols-7 gap-2 sm:gap-4">
            {data.map((item) => {
              const heightPercentage = Math.round(
                (item.sessions / maxSessionCount) * 100
              );

              return (
                <div
                  key={item.date}
                  className="group flex flex-col items-center justify-end"
                >
                  {/* Session count */}
                  <div className="mb-2 flex h-6 items-center">
                    {item.sessions > 0 ? (
                      <span className="text-sm font-black tabular-nums text-foreground">
                        {item.sessions}
                      </span>
                    ) : (
                      <span className="text-sm text-muted-foreground/50">0</span>
                    )}
                  </div>

                  {/* Track and bar */}
                  <div className="relative flex h-36 w-full max-w-11 items-end justify-center bg-foreground/5 p-1">
                    {item.sessions > 0 ? (
                      <div
                        className="w-full bg-[#22C55E] transition-all duration-500"
                        style={{ height: `${Math.max(12, heightPercentage)}%` }}
                        title={`${item.day}: ${item.sessions} workout${
                          item.sessions === 1 ? "" : "s"
                        }`}
                      />
                    ) : (
                      <div className="h-1 w-4 bg-foreground/20" />
                    )}
                  </div>

                  {/* Day label */}
                  <span
                    className={`mt-3 px-1.5 py-0.5 text-xs font-bold ${
                      item.isToday
                        ? "bg-[#22C55E] text-black"
                        : "text-muted-foreground"
                    }`}
                  >
                    {item.day}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}