import { CheckCircle2, Trophy, Medal, Star } from "lucide-react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import StatBar from "@/components/ui/StatBar";

import type { Goal } from "@/services/firebase/goals";

interface CompletedGoalsProps {
  goals: Goal[];
  loading: boolean;
}

function getGoalIcon(type: string) {
  switch (type) {
    case "Performance":
      return <Medal size={20} />;
    case "Strength":
      return <Trophy size={20} />;
    case "Speed":
      return <Star size={20} />;
    case "Training":
      return <CheckCircle2 size={20} />;
    default:
      return <Trophy size={20} />;
  }
}

// completedAt is cast to a string at the call site, but if it's ever stored
// as something else (for example a Firestore Timestamp), new Date() on it
// would silently show "Invalid Date". Guard so a bad value falls back to a
// plain "Completed" instead of showing garbage on screen.
function formatCompletedDate(value: unknown): string | null {
  if (!value) return null;

  // Firestore Timestamp objects expose toDate()
  const maybeTimestamp = value as { toDate?: () => Date };
  const date =
    typeof maybeTimestamp.toDate === "function"
      ? maybeTimestamp.toDate()
      : new Date(value as string);

  if (isNaN(date.getTime())) return null;

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function CompletedGoals({ goals, loading }: CompletedGoalsProps) {
  const completedGoals = goals.filter((goal) => goal.status === "Completed");

  return (
    <section>
      <SectionHeading title="Completed goals" subtitle="Your recently achieved goals" />

      {loading ? (
        <div className="mt-6 border border-border bg-muted/20 p-8 text-center">
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      ) : completedGoals.length === 0 ? (
        <div className="mt-6 border border-dashed border-border p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]">
            <CheckCircle2 size={22} />
          </div>
          <h3 className="mt-4 text-base font-bold text-foreground">No completed goals yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Keep working on your active goals — completed ones will show up here.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {completedGoals.map((goal) => {
            const completedDate = formatCompletedDate(goal.completedAt);

            return (
              <DashboardCard key={goal.id} accent="emerald">
                <div className="flex items-center gap-4">
                  <div className="border border-[#22C55E]/30 bg-[#22C55E]/10 p-2.5 text-[#22C55E]">
                    {getGoalIcon(goal.type)}
                  </div>

                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold text-foreground">{goal.name}</h3>
                    <p className="mt-0.5 text-sm font-bold text-emerald-700 dark:text-[#22C55E]">
                      {goal.current} / {goal.target}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {completedDate ? `Completed ${completedDate}` : "Completed"}
                    </p>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-bold text-emerald-700 dark:text-[#22C55E]">100%</span>
                  </div>
                  <StatBar percent={100} />
                </div>
              </DashboardCard>
            );
          })}
        </div>
      )}
    </section>
  );
}