import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { auth } from "@/services/firebase/firebase";
import { getTrainingSessions } from "@/services/firebase/training";
import { getTodayRecovery } from "@/services/firebase/recovery";

import type { TrainingSession } from "@/services/firebase/training";

const WEEKLY_GOAL = 6;
const FORM_LENGTH = 5;

interface ScoreCell {
  label: string;
  value: string;
  caption: string;
  percent: number;
}

export default function StatsGrid() {
  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  const [recovery, setRecovery] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      const user = auth.currentUser;

      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const [trainingData, recoveryData] = await Promise.all([
          getTrainingSessions(user.uid),
          getTodayRecovery(user.uid),
        ]);

        setSessions(trainingData);
        setRecovery(recoveryData?.recoveryScore ?? null);
      } catch (error) {
        console.error("Failed to load dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  /* --------------------------------
     Current Week (Monday to Sunday)
  -------------------------------- */

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const startOfWeek = new Date(today);
  const day = startOfWeek.getDay();
  const difference = day === 0 ? 6 : day - 1;
  startOfWeek.setDate(startOfWeek.getDate() - difference);
  startOfWeek.setHours(0, 0, 0, 0);

  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(endOfWeek.getDate() + 6);
  endOfWeek.setHours(23, 59, 59, 999);

  const weeklySessions = sessions.filter((session) => {
    const sessionDate = new Date(`${session.date}T00:00:00`);

    return (
      sessionDate >= startOfWeek &&
      sessionDate <= endOfWeek &&
      session.status !== "Rest"
    );
  });

  const completedSessions = weeklySessions.filter(
    (session) => session.status === "Completed"
  );

  const performance = Math.min(
    Math.round((completedSessions.length / WEEKLY_GOAL) * 100),
    100
  );

  const trainingLoadPercent = Math.min(
    Math.round((weeklySessions.length / WEEKLY_GOAL) * 100),
    100
  );

  /* --------------------------------
     Form guide: last five sessions
  -------------------------------- */

  const recentSessions = sessions
    .filter((session) => {
      if (session.status === "Rest") return false;
      const sessionDate = new Date(`${session.date}T00:00:00`);
      // Completed sessions count. Anything else only counts once its day has passed.
      return session.status === "Completed" || sessionDate < today;
    })
    .sort(
      (a, b) =>
        new Date(`${b.date}T00:00:00`).getTime() -
        new Date(`${a.date}T00:00:00`).getTime()
    )
    .slice(0, FORM_LENGTH)
    .reverse(); // oldest on the left, newest on the right

  const formDone = recentSessions.filter(
    (session) => session.status === "Completed"
  ).length;

  const formSlots: (TrainingSession | null)[] = [
    ...Array<null>(FORM_LENGTH - recentSessions.length).fill(null),
    ...recentSessions,
  ];

  /* --------------------------------
     Scoreboard cells
  -------------------------------- */

  const dash = "–";

  const cells: ScoreCell[] = [
    {
      label: "Weekly completion",
      value: loading ? dash : `${performance}%`,
      caption: loading
        ? "Loading"
        : `${completedSessions.length} of ${WEEKLY_GOAL} sessions done`,
      percent: performance,
    },
    {
      label: "Sessions this week",
      value: loading ? dash : String(weeklySessions.length),
      caption: `Weekly goal: ${WEEKLY_GOAL}`,
      percent: trainingLoadPercent,
    },
    {
      label: "Recovery",
      value: loading ? dash : recovery !== null ? `${recovery}%` : dash,
      caption: loading
        ? "Loading"
        : recovery !== null
        ? "Today's recovery score"
        : "Not logged today",
      percent: recovery ?? 0,
    },
    {
      label: "Completed workouts",
      value: loading ? dash : String(completedSessions.length),
      caption: "This week",
      percent: performance,
    },
  ];

  const hasNoSessions = !loading && sessions.length === 0;

  return (
    <section aria-label="This week at a glance">
      {/* Scoreboard band */}
      <div className="grid grid-cols-2 gap-px border border-t-0 border-l-4 border-border border-l-[#22C55E] bg-border lg:grid-cols-4">
        {cells.map((cell) => (
          <div key={cell.label} className="relative bg-card px-5 pb-7 pt-5 sm:px-6">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {cell.label}
            </p>
            <p
              className={`mt-3 text-5xl font-black italic leading-none tabular-nums text-foreground sm:text-6xl ${
                loading ? "animate-pulse text-muted-foreground" : ""
              }`}
            >
              {cell.value}
            </p>
            <p className="mt-3 text-sm text-muted-foreground">{cell.caption}</p>

            <div className="absolute inset-x-0 bottom-0 h-1 bg-foreground/10">
              <div
                className="h-full bg-[#22C55E] transition-[width] duration-500"
                style={{ width: `${cell.percent}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Form guide */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-t-0 border-l-4 border-border border-l-[#22C55E] bg-card px-5 py-3.5 sm:px-6">
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Form
          </span>

          <div
            className="flex items-center gap-1.5"
            role="img"
            aria-label={`${formDone} of your last ${recentSessions.length} sessions completed`}
          >
            {formSlots.map((session, index) => {
              if (!session) {
                return (
                  <span
                    key={`empty-${index}`}
                    className="size-3.5 rounded-full border border-dashed border-foreground/25"
                  />
                );
              }

              return session.status === "Completed" ? (
                <span
                  key={session.id}
                  title={`${session.workout} (completed)`}
                  className="size-3.5 rounded-full bg-[#22C55E]"
                />
              ) : (
                <span
                  key={session.id}
                  title={`${session.workout} (not completed)`}
                  className="size-3.5 rounded-full border-2 border-foreground/40"
                />
              );
            })}
          </div>

          <span className="text-sm text-muted-foreground">
            {loading
              ? "Loading"
              : recentSessions.length === 0
              ? "No sessions logged yet"
              : `${formDone} of your last ${recentSessions.length} sessions completed`}
          </span>
        </div>

        {hasNoSessions && (
          <Link
            to="/training"
            className="text-sm font-bold text-[#22C55E] underline-offset-4 hover:underline"
          >
            Log your first session
          </Link>
        )}
      </div>
    </section>
  );
}