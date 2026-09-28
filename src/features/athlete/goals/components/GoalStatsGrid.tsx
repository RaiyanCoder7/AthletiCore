import { Clock, Target, TrendingUp, Trophy } from "lucide-react";

import type { Goal } from "@/services/firebase/goals";

interface GoalStatsGridProps {
  goals: Goal[];
  loading: boolean;
}

interface Tile {
  label: string;
  value: string;
  caption: string;
  percent: number | null;
  icon: typeof Target;
}

export default function GoalStatsGrid({ goals, loading }: GoalStatsGridProps) {
  const activeGoals = goals.filter((goal) => goal.status === "Active");
  const completedGoals = goals.filter((goal) => goal.status === "Completed");

  const averageProgress =
    goals.length > 0
      ? Math.round(goals.reduce((total, goal) => total + goal.progress, 0) / goals.length)
      : 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const oneWeekFromNow = new Date(today);
  oneWeekFromNow.setDate(oneWeekFromNow.getDate() + 7);
  oneWeekFromNow.setHours(23, 59, 59, 999);

  const dueThisWeek = activeGoals.filter((goal) => {
    const deadline = new Date(`${goal.deadline}T00:00:00`);
    return deadline >= today && deadline <= oneWeekFromNow;
  }).length;

  const goalsOnTrack = activeGoals.filter((goal) => goal.progress >= 50).length;
  const needsAttention = activeGoals.length - goalsOnTrack;

  const completionRate = goals.length ? Math.round((completedGoals.length / goals.length) * 100) : 0;
  const onTrackRate = activeGoals.length ? Math.round((goalsOnTrack / activeGoals.length) * 100) : 0;

  const dash = "–";

  const tiles: Tile[] = [
    {
      label: "Active goals",
      value: loading ? dash : String(activeGoals.length),
      caption: loading ? "Loading" : `${dueThisWeek} due this week`,
      percent: null,
      icon: Target,
    },
    {
      label: "Completed goals",
      value: loading ? dash : String(completedGoals.length),
      caption: "All time",
      percent: completionRate,
      icon: Trophy,
    },
    {
      label: "Average progress",
      value: loading ? dash : `${averageProgress}%`,
      caption: "Across all goals",
      percent: averageProgress,
      icon: TrendingUp,
    },
    {
      label: "Goals on track",
      value: loading ? dash : String(goalsOnTrack),
      caption: loading ? "Loading" : `${needsAttention} need attention`,
      percent: onTrackRate,
      icon: Clock,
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