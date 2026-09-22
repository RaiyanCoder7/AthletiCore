import type { ReactNode } from "react";
import { Link } from "react-router-dom";

/*
 * Small building blocks for "match centre" style lists: a time or day on the
 * left, the name in the middle and a status tag on the right, separated by
 * thin lines instead of boxes.
 */

type MatchRowProps = {
  /** Big text on the left, for example a time or a day. */
  lead: string;
  /** Small text under the lead. */
  leadNote?: string;
  title: string;
  subtitle?: string;
  tag?: ReactNode;
};

export function MatchRow({ lead, leadNote, title, subtitle, tag }: MatchRowProps) {
  return (
    <li className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-4 py-4 sm:grid-cols-[7rem_1fr_auto]">
      <div>
        <p className="text-base font-black leading-tight tabular-nums text-foreground sm:text-lg">
          {lead}
        </p>
        {leadNote && (
          <p className="mt-1 text-xs text-muted-foreground">{leadNote}</p>
        )}
      </div>

      <div className="min-w-0">
        <p className="truncate text-base font-bold text-foreground">{title}</p>
        {subtitle && (
          <p className="mt-0.5 truncate text-sm text-muted-foreground">
            {subtitle}
          </p>
        )}
      </div>

      {tag}
    </li>
  );
}

const TAG_STYLES = {
  done: "border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:border-[#22C55E]/50 dark:bg-[#22C55E]/15 dark:text-[#22C55E]",
  next: "border-foreground/30 text-foreground",
  plain: "border-border text-muted-foreground",
} as const;

export function StatusTag({
  tone = "plain",
  children,
}: {
  tone?: keyof typeof TAG_STYLES;
  children: ReactNode;
}) {
  return (
    <span
      className={`whitespace-nowrap border px-2.5 py-1 text-xs font-bold uppercase tracking-wide ${TAG_STYLES[tone]}`}
    >
      {children}
    </span>
  );
}

export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="divide-y divide-border" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex animate-pulse items-center gap-4 py-4">
          <div className="h-5 w-16 bg-foreground/10" />
          <div className="h-5 flex-1 bg-foreground/10" />
          <div className="h-6 w-20 bg-foreground/10" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  text,
  to,
  cta,
}: {
  title: string;
  text: string;
  to: string;
  cta: string;
}) {
  return (
    <div className="border border-dashed border-border px-6 py-10 text-center">
      <p className="text-base font-bold text-foreground">{title}</p>
      <p className="mx-auto mt-1 max-w-xs text-sm text-muted-foreground">{text}</p>
      <Link
        to={to}
        className="mt-5 inline-flex bg-[#22C55E] px-5 py-2.5 text-sm font-bold text-black transition-colors hover:bg-[#4ADE80]"
      >
        {cta}
      </Link>
    </div>
  );
}