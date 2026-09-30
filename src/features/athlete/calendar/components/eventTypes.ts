import { CalendarDays, Dumbbell, HeartPulse, Trophy, type LucideIcon } from "lucide-react";

/*
 * One place that defines how each calendar event type looks, so the week
 * grid, the upcoming list and the legend always agree.
 *
 * Unlike the rest of the app (one green accent), event types keep four
 * distinct colors on purpose: in a calendar, color is how you scan a week
 * at a glance. Recovery uses sky blue rather than red or amber so it does
 * not clash with the app's "missed" and "needs attention" colors.
 */

export const EVENT_TYPES = ["Training", "Recovery", "Competition", "Personal"] as const;

export interface EventTypeMeta {
  label: string;
  icon: LucideIcon;
  /** Small pill / chip: border, background and text */
  chip: string;
  /** Square icon box */
  iconBox: string;
  /** Solid bar down the edge of a card */
  strip: string;
  /** Legend dot */
  dot: string;
}

const META: Record<(typeof EVENT_TYPES)[number], EventTypeMeta> = {
  Training: {
    label: "Training",
    icon: Dumbbell,
    chip: "border-[#22C55E]/30 bg-[#22C55E]/10 text-emerald-700 dark:text-[#22C55E]",
    iconBox: "border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]",
    strip: "bg-[#22C55E]",
    dot: "bg-[#22C55E]",
  },
  Recovery: {
    label: "Recovery",
    icon: HeartPulse,
    chip: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
    iconBox: "border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400",
    strip: "bg-sky-500",
    dot: "bg-sky-500",
  },
  Competition: {
    label: "Competition",
    icon: Trophy,
    chip: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    iconBox: "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
    strip: "bg-amber-500",
    dot: "bg-amber-500",
  },
  Personal: {
    label: "Personal",
    icon: CalendarDays,
    chip: "border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300",
    iconBox: "border-violet-500/30 bg-violet-500/10 text-violet-600 dark:text-violet-400",
    strip: "bg-violet-500",
    dot: "bg-violet-500",
  },
};

export function getEventTypeMeta(type: string): EventTypeMeta {
  return META[type as keyof typeof META] ?? META.Training;
}