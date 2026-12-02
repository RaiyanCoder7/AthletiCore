import { useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import StatBar from "@/components/ui/StatBar";

/*
 * A short "getting started" checklist for the top of a dashboard.
 *
 * Every step is marked done from REAL data (a team exists, an athlete has
 * joined, a session is scheduled), never from a button someone clicked, so it
 * can't claim progress that did not happen. It disappears by itself once
 * every step is done, and anyone can hide it sooner.
 */

export interface ChecklistStep {
  id: string;
  title: string;
  description: string;
  done: boolean;
  /** Where the button takes the person. */
  to: string;
  actionLabel: string;
  /** Optional extra content under the description, such as a team code. */
  extra?: ReactNode;
}

interface GettingStartedCardProps {
  title: string;
  subtitle: string;
  steps: ChecklistStep[];
  /** Remembers (per person, in this browser) that they hid the card. */
  storageKey: string;
}

function wasHidden(key: string): boolean {
  try {
    return localStorage.getItem(key) === "hidden";
  } catch {
    return false;
  }
}

function rememberHidden(key: string): void {
  try {
    localStorage.setItem(key, "hidden");
  } catch {
    // Storage can be unavailable (private browsing). Hiding just won't persist.
  }
}

export default function GettingStartedCard({
  title,
  subtitle,
  steps,
  storageKey,
}: GettingStartedCardProps) {
  const [hidden, setHidden] = useState(() => wasHidden(storageKey));

  const doneCount = steps.filter((step) => step.done).length;

  // Finished, or hidden by the person: nothing to show.
  if (hidden || doneCount === steps.length) return null;

  const nextStepId = steps.find((step) => !step.done)?.id;
  const percent = Math.round((doneCount / steps.length) * 100);

  const handleHide = () => {
    rememberHidden(storageKey);
    setHidden(true);
  };

  return (
    <DashboardCard accent="emerald" hover={false}>
      <div className="flex items-start justify-between gap-4">
        <SectionHeading title={title} subtitle={subtitle} />
        <button
          type="button"
          onClick={handleHide}
          className="shrink-0 text-xs font-semibold text-muted-foreground transition hover:text-foreground"
        >
          Hide
        </button>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 text-xs text-muted-foreground">
          {doneCount} of {steps.length} done
        </div>
        <StatBar percent={percent} />
      </div>

      <ol className="mt-5 divide-y divide-border">
        {steps.map((step, index) => {
          const isNext = step.id === nextStepId;

          return (
            <li key={step.id} className="flex items-start gap-4 py-4 first:pt-0 last:pb-0">
              <span
                className={`mt-0.5 flex size-7 shrink-0 items-center justify-center border text-xs font-black ${
                  step.done
                    ? "border-[#22C55E] bg-[#22C55E] text-black"
                    : isNext
                    ? "border-[#22C55E] text-[#22C55E]"
                    : "border-border text-muted-foreground"
                }`}
                aria-hidden="true"
              >
                {step.done ? <Check size={15} strokeWidth={3} /> : index + 1}
              </span>

              <div className="min-w-0 flex-1">
                <p
                  className={`text-base font-bold ${
                    step.done ? "text-muted-foreground line-through" : "text-foreground"
                  }`}
                >
                  {step.title}
                  {step.done && <span className="sr-only"> (done)</span>}
                </p>

                {!step.done && (
                  <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                )}

                {!step.done && step.extra && <div className="mt-3">{step.extra}</div>}
              </div>

              {!step.done && (
                <Link
                  to={step.to}
                  className={
                    isNext
                      ? "inline-flex shrink-0 items-center gap-1.5 bg-[#22C55E] px-3.5 py-2 text-sm font-bold text-black transition hover:bg-[#16A34A]"
                      : "inline-flex shrink-0 items-center gap-1 py-2 text-sm font-semibold text-[#22C55E] hover:underline"
                  }
                >
                  <span>{step.actionLabel}</span>
                  {isNext && <ArrowRight size={14} />}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </DashboardCard>
  );
}