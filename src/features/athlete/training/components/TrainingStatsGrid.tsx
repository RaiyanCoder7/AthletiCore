import { useEffect, useState } from "react";
import { Activity, CalendarDays, Clock, Dumbbell } from "lucide-react";

import { auth } from "@/services/firebase/firebase";
import { getTrainingSessions } from "@/services/firebase/training";
import type { TrainingSession } from "@/services/firebase/training";

interface Tile {
  label: string;
  value: string;
  caption: string;
  percent: number | null;
  icon: typeof Dumbbell;
}

export default function TrainingStatsGrid() {
  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSessions = async () => {
      const user = auth.currentUser;

      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const data = await getTrainingSessions(user.uid);
        setSessions(data);
      } catch (error) {
        console.error("Failed to load training statistics:", error);
      } finally {
        setLoading(false);
      }
    };

    loadSessions();
  }, []);

  const completedSessions = sessions.filter((session) => session.status === "Completed");

  // BUG FIX: this used to only match sessions with the literal stored
  // status "Upcoming" — but the add-session form also lets someone save a
  // session as "Today", which would then never be counted here (it's never
  // "Completed" or "Rest" either). Now it counts anything not finished.
  const upcomingSessions = sessions.filter(
    (session) => session.status !== "Completed" && session.status !== "Rest"
  );

  const totalMinutes = sessions.reduce((total, session) => {
    const match = session.duration.match(/\d+/);
    if (!match) return total;
    return total + Number(match[0]);
  }, 0);

  const trainingHours = (totalMinutes / 60).toFixed(1);

  const completionPercent = sessions.length
    ? Math.round((completedSessions.length / sessions.length) * 100)
    : 0;

  const dash = "–";

  const tiles: Tile[] = [
    {
      label: "Workouts completed",
      value: loading ? dash : String(completedSessions.length),
      caption: "Completed sessions",
      percent: completionPercent,
      icon: Dumbbell,
    },
    {
      label: "Training hours",
      value: loading ? dash : trainingHours,
      caption: "Total scheduled time",
      percent: null,
      icon: Clock,
    },
    {
      label: "Upcoming sessions",
      value: loading ? dash : String(upcomingSessions.length),
      caption: "Not yet completed",
      percent: null,
      icon: CalendarDays,
    },
    {
      label: "Total sessions",
      value: loading ? dash : String(sessions.length),
      caption: "All training sessions",
      percent: null,
      icon: Activity,
    },
  ];

  return (
    <section className="grid grid-cols-2 gap-px border border-l-4 border-border border-l-[#22C55E] bg-border lg:grid-cols-4">
      {tiles.map((tile) => {
        const Icon = tile.icon;
        return (
          <div key={tile.label} className="relative bg-card px-5 pb-7 pt-5 sm:px-6">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {tile.label}
              </p>
              <Icon size={16} className="text-[#22C55E]" />
            </div>

            <p
              className={`mt-3 text-4xl font-black italic leading-none tabular-nums text-foreground sm:text-5xl ${
                loading ? "animate-pulse text-muted-foreground" : ""
              }`}
            >
              {tile.value}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">{tile.caption}</p>

            {tile.percent !== null && (
              <div className="absolute inset-x-0 bottom-0 h-1 bg-foreground/10">
                <div
                  className="h-full bg-[#22C55E] transition-[width] duration-500"
                  style={{ width: `${tile.percent}%` }}
                />
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}