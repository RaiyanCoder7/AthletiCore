import { BarChart3 } from "lucide-react";
import type { AnalyticsRange } from "../AnalyticsPage";

interface AnalyticsHeroProps {
  range: AnalyticsRange;
  onRangeChange: (range: AnalyticsRange) => void;
}

const RANGES: { id: AnalyticsRange; label: string }[] = [
  { id: "7D", label: "7 days" },
  { id: "30D", label: "30 days" },
  { id: "SEASON", label: "Full season" },
];

export default function AnalyticsHero({
  range,
  onRangeChange,
}: AnalyticsHeroProps) {
  return (
    <section className="relative overflow-hidden border border-border border-l-4 border-l-[#22C55E] bg-card p-6 sm:p-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Title block */}
        <div className="max-w-xl space-y-3">
          <div className="inline-flex items-center gap-2 border border-[#22C55E]/30 bg-[#22C55E]/10 px-2.5 py-1 text-xs font-bold text-[#22C55E]">
            <BarChart3 size={13} />
            <span>Your progress</span>
          </div>

          <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl lg:text-4xl">
            Analytics
          </h1>

          <p className="text-sm leading-relaxed text-muted-foreground">
            See how your training, recovery and goals have changed over time.
          </p>
        </div>

        {/* Range switcher */}
        <div
          role="tablist"
          aria-label="Time range"
          className="flex w-fit border border-border"
        >
          {RANGES.map((item, index) => {
            const isActive = range === item.id;

            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onRangeChange(item.id)}
                className={`px-4 py-2.5 text-sm font-bold transition-colors ${
                  index > 0 ? "border-l border-border" : ""
                } ${
                  isActive
                    ? "bg-[#22C55E] text-black"
                    : "text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}