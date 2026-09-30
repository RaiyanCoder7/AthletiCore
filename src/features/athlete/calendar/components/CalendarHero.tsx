import { CalendarDays, Clock, Dumbbell, Plus, Trophy } from "lucide-react";
import Button from "@/components/ui/Button";

interface CalendarHeroProps {
  totalEvents: number;
  upcomingEvents: number;
  competitionEvents: number;
  /** Events of type "Training" only. Previously this was worked out as
   *  total minus competitions, which wrongly counted Recovery and Personal
   *  events as training. */
  trainingEvents: number;
  onAddEvent: () => void;
}

export default function CalendarHero({
  totalEvents,
  upcomingEvents,
  competitionEvents,
  trainingEvents,
  onAddEvent,
}: CalendarHeroProps) {
  const stats = [
    { label: "Total events", value: totalEvents, icon: CalendarDays },
    { label: "Upcoming", value: upcomingEvents, icon: Clock },
    { label: "Competitions", value: competitionEvents, icon: Trophy },
    { label: "Training", value: trainingEvents, icon: Dumbbell },
  ];

  return (
    <section className="relative overflow-hidden border border-border border-l-4 border-l-[#22C55E] bg-card p-6 sm:p-8">
      <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
        <div className="max-w-xl space-y-3">
          <div className="inline-flex items-center gap-2 border border-[#22C55E]/30 bg-[#22C55E]/10 px-2.5 py-1 text-xs font-bold text-[#22C55E]">
            <CalendarDays size={13} />
            <span>Calendar</span>
          </div>

          <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl lg:text-4xl">
            Your schedule.
          </h1>

          <p className="text-sm leading-relaxed text-muted-foreground">
            Plan your training, recovery and matches in one place, so you never miss a key session.
          </p>

          <div className="pt-2">
            <Button variant="primary" size="md" onClick={onAddEvent}>
              <Plus size={16} />
              <span>Add event</span>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-px border border-border bg-border lg:w-90">
          {stats.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="bg-card p-4">
                <div className="flex items-center justify-between">
                  <span className="truncate text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {item.label}
                  </span>
                  <Icon size={15} className="shrink-0 text-[#22C55E]" />
                </div>
                <p className="mt-2 text-3xl font-black italic leading-none tabular-nums text-foreground">
                  {item.value}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}