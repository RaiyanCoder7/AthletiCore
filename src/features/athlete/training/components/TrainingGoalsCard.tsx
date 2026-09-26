import { useEffect, useState } from "react";
import { CheckCircle2, Target, Trophy, Zap } from "lucide-react";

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
  icon: React.ReactNode;
}

export default function TrainingGoalsCard() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadGoals = async () => {
      const user = auth.currentUser;

      if (!user) {
        setGoals([]);
        setLoading(false);
        return;
      }

      try {
        const sessions = await getTrainingSessions(user.uid);
        const today = new Date();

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
          return sessionDate >= startOfWeek && sessionDate <= endOfWeek && session.status !== "Rest";
        });

        const completedSessions = weeklySessions.filter((session) => session.status === "Completed");

        const completedMinutes = completedSessions.reduce((total, session) => {
          const match = session.duration.match(/\d+/);
          if (!match) return total;
          return total + Number(match[0]);
        }, 0);

        const completedHours = completedMinutes / 60;

        setGoals([
          {
            title: "Scheduled workouts",
            current: weeklySessions.length,
            target: 6,
            unit: "sessions",
            icon: <Target size={17} />,
          },
          {
            title: "Training volume",
            current: Number(completedHours.toFixed(1)),
            target: 10,
            unit: "hours",
            icon: <Zap size={17} />,
          },
          {
            title: "Sessions completed",
            current: completedSessions.length,
            target: 5,
            unit: "sessions",
            icon: <Trophy size={17} />,
          },
        ]);
      } catch (error) {
        console.error("Failed to load training goals:", error);
        setGoals([]);
      } finally {
        setLoading(false);
      }
    };

    loadGoals();
  }, []);

  return (
    <DashboardCard accent="emerald" hover={false}>
      <SectionHeading title="Training goals" subtitle="Your weekly training targets" />

      {loading ? (
        <div className="mt-6 flex h-36 items-center justify-center">
          <p className="animate-pulse text-sm text-muted-foreground">Loading...</p>
        </div>
      ) : goals.length === 0 ? (
        <div className="mt-6 flex h-36 items-center justify-center border border-dashed border-border">
          <p className="text-sm text-muted-foreground">No goals set for this week.</p>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {goals.map((goal) => {
            const progress = goal.target > 0 ? Math.min(Math.round((goal.current / goal.target) * 100), 100) : 0;
            const isFinished = progress >= 100;

            return (
              <div key={goal.title} className="flex flex-col justify-between border border-border bg-muted/20 p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-9 w-9 items-center justify-center border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]">
                      {goal.icon}
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 border px-2 py-0.5 text-xs font-bold ${
                        isFinished
                          ? "border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:border-[#22C55E]/50 dark:text-[#22C55E]"
                          : "border-border bg-card text-foreground"
                      }`}
                    >
                      {isFinished && <CheckCircle2 size={11} />}
                      {progress}%
                    </span>
                  </div>

                  <div className="mt-3">
                    <h4 className="text-sm font-bold tracking-tight text-foreground">{goal.title}</h4>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {goal.current} / {goal.target} {goal.unit}
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <StatBar percent={progress} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardCard>
  );
}