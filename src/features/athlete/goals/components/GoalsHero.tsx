import { CheckCircle2, Plus, Target } from "lucide-react";
import Button from "@/components/ui/Button";
import type { Goal } from "@/services/firebase/goals";

interface GoalsHeroProps {
  goals?: Goal[];
}

export default function GoalsHero({ goals = [] }: GoalsHeroProps) {
  const completedGoals = goals.filter(
    (g) => g.status === "Completed" || (g.progress ?? 0) >= 100
  ).length;
  const totalGoals = goals.length;
  const completionRate = totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0;

  const handleScrollToCreate = () => {
    document.getElementById("create-goal")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section className="relative overflow-hidden border border-border border-l-4 border-l-[#22C55E] bg-card p-6 sm:p-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl space-y-3">
          <div className="inline-flex items-center gap-2 border border-[#22C55E]/30 bg-[#22C55E]/10 px-2.5 py-1 text-xs font-bold text-[#22C55E]">
            <Target size={13} />
            <span>Your goals</span>
          </div>

          <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl lg:text-4xl">
            Turn your goals into results.
          </h1>

          <p className="text-sm leading-relaxed text-muted-foreground">
            Set targets, track your progress and build momentum week by week.
          </p>

          {totalGoals > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1 text-sm">
              <div className="inline-flex items-center gap-1.5 border border-border bg-muted/30 px-2.5 py-1 text-muted-foreground">
                <Target size={13} className="text-[#22C55E]" />
                <span>
                  <strong className="font-bold text-foreground">{totalGoals}</strong> total
                </span>
              </div>

              <div className="inline-flex items-center gap-1.5 border border-border bg-muted/30 px-2.5 py-1 text-muted-foreground">
                <CheckCircle2 size={13} className="text-[#22C55E]" />
                <span>
                  <strong className="font-bold text-foreground">{completedGoals}</strong> completed ({completionRate}%)
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="shrink-0 pt-2 lg:pt-0">
          <Button variant="primary" size="md" onClick={handleScrollToCreate}>
            <Plus size={16} />
            <span>Create goal</span>
          </Button>
        </div>
      </div>
    </section>
  );
}