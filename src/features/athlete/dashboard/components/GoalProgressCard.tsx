import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import StatBar from "@/components/ui/StatBar";

import { auth } from "@/services/firebase/firebase";
import { getTrainingSessions } from "@/services/firebase/training";

interface Goal {
  title: string;
  current: number;
  target: number;
  unit: string;
  progress: number;
}

export default function GoalProgressCard() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadGoals = async () => {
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
        const day = startOfWeek.getDay();
        const difference = day === 0 ? 6 : day - 1;

        startOfWeek.setDate(startOfWeek.getDate() - difference);
        startOfWeek.setHours(0, 0, 0, 0);

        // End of current week (Sunday)
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(endOfWeek.getDate() + 6);
        endOfWeek.setHours(23, 59, 59, 999);

        // Sessions scheduled this week
        const weeklySessions = sessions.filter((session) => {
          const sessionDate = new Date(`${session.date}T00:00:00`);
          return (
            sessionDate >= startOfWeek &&
            sessionDate <= endOfWeek &&
            session.status !== "Rest"
          );
        });

        // Completed sessions
        const completedSessions = weeklySessions.filter(
          (session) => session.status === "Completed"
        );

        // Total training minutes
        const weeklyMinutes = weeklySessions.reduce((total, session) => {
          const match = (session.duration ?? "").match(/\d+/);
          if (!match) return total;
          return total + Number(match[0]);
        }, 0);

        const weeklyHours = weeklyMinutes / 60;

        // Fixed weekly targets
        const workoutTarget = 5;
        const sessionTarget = 6;
        const hoursTarget = 10;

        const workoutProgress = Math.min(
          Math.round((completedSessions.length / workoutTarget) * 100),
          100
        );

        const sessionProgress = Math.min(
          Math.round((weeklySessions.length / sessionTarget) * 100),
          100
        );

        const hoursProgress = Math.min(
          Math.round((weeklyHours / hoursTarget) * 100),
          100
        );

        setGoals([
          {
            title: "Complete 5 workouts",
            current: completedSessions.length,
            target: workoutTarget,
            unit: "workouts",
            progress: workoutProgress,
          },
          {
            title: "Weekly training sessions",
            current: weeklySessions.length,
            target: sessionTarget,
            unit: "sessions",
            progress: sessionProgress,
          },
          {
            title: "Training hours",
            current: Number(weeklyHours.toFixed(1)),
            target: hoursTarget,
            unit: "hours",
            progress: hoursProgress,
          },
        ]);
      } catch (error) {
        console.error("Failed to load goal progress:", error);
      } finally {
        setLoading(false);
      }
    };

    loadGoals();
  }, []);

  const completedGoalsCount = goals.filter((g) => g.progress >= 100).length;

  return (
    <DashboardCard accent="emerald" hover={false}>
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <SectionHeading
          title="Goal progress"
          subtitle="Your weekly training targets"
        />

        {!loading && goals.length > 0 && (
          <div className="mb-4 inline-flex items-center self-start border border-border px-2.5 py-1 text-sm font-bold text-foreground sm:mb-0 sm:self-auto">
            {completedGoalsCount} of {goals.length} reached
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex h-52 items-center justify-center">
          <p className="animate-pulse text-sm text-muted-foreground">
            Loading your goals...
          </p>
        </div>
      ) : goals.length === 0 ? (
        <div className="flex h-52 items-center justify-center border border-dashed border-border">
          <p className="text-sm text-muted-foreground">No goals to show yet.</p>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {goals.map((goal) => {
            const isCompleted = goal.progress >= 100;

            return (
              <li key={goal.title} className="py-4 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1.5">
                      {isCompleted && (
                        <CheckCircle2
                          size={15}
                          className="shrink-0 text-emerald-700 dark:text-[#22C55E]"
                        />
                      )}
                      <p className="text-base font-bold text-foreground">
                        {goal.title}
                      </p>
                    </div>

                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {goal.current} of {goal.target} {goal.unit}
                    </p>
                  </div>

                  <span
                    className={`border px-2 py-0.5 text-sm font-black tabular-nums ${
                      isCompleted
                        ? "border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:border-[#22C55E]/50 dark:text-[#22C55E]"
                        : "border-border text-foreground"
                    }`}
                  >
                    {goal.progress}%
                  </span>
                </div>

                <StatBar percent={goal.progress} />
              </li>
            );
          })}
        </ul>
      )}
    </DashboardCard>
  );
}