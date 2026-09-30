import { ChevronLeft, ChevronRight, CalendarDays, Calendar as CalendarIcon } from "lucide-react";
import { useMemo, useState } from "react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import { EVENT_TYPES, getEventTypeMeta } from "./eventTypes";

import type { CalendarEvent } from "./AddEventCard";

interface MonthlyCalendarProps {
  events: CalendarEvent[];
  loading: boolean;
}

function getMonday(date: Date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  const day = result.getDay();
  const difference = day === 0 ? 6 : day - 1;
  result.setDate(result.getDate() - difference);
  return result;
}

function formatDate(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

// BUG FIX: this used to label the week using only the Monday's month, so a
// week running from, say, 28 Sep to 4 Oct showed "September 2026" even
// though most of the week was in October. Now it names both months (or
// both years) when the week actually spans a boundary.
function formatWeekLabel(monday: Date, sunday: Date) {
  const sameMonth = monday.getMonth() === sunday.getMonth();
  const sameYear = monday.getFullYear() === sunday.getFullYear();

  if (sameMonth && sameYear) {
    return monday.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  }

  const startLabel = monday.toLocaleDateString(undefined, { month: "short", ...(sameYear ? {} : { year: "numeric" }) });
  const endLabel = sunday.toLocaleDateString(undefined, { month: "short", year: "numeric" });
  return `${startLabel} – ${endLabel}`;
}

export default function MonthlyCalendar({ events, loading }: MonthlyCalendarProps) {
  const [currentWeek, setCurrentWeek] = useState(() => getMonday(new Date()));

  const todayString = formatDate(new Date());

  const days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const date = new Date(currentWeek);
        date.setDate(currentWeek.getDate() + index);
        return date;
      }),
    [currentWeek]
  );

  const weekLabel = formatWeekLabel(days[0], days[6]);

  const goToPreviousWeek = () => {
    setCurrentWeek((current) => {
      const previous = new Date(current);
      previous.setDate(previous.getDate() - 7);
      return previous;
    });
  };

  const goToNextWeek = () => {
    setCurrentWeek((current) => {
      const next = new Date(current);
      next.setDate(next.getDate() + 7);
      return next;
    });
  };

  const goToCurrentWeek = () => setCurrentWeek(getMonday(new Date()));

  return (
    <DashboardCard accent="emerald">
      <SectionHeading title="Weekly calendar" subtitle="Your schedule for this week" />

      <div className="mt-6 flex items-center justify-between gap-4 border border-border bg-muted/20 p-2.5">
        <button
          type="button"
          onClick={goToPreviousWeek}
          aria-label="Previous week"
          className="border border-border bg-card p-2 text-muted-foreground transition hover:bg-muted/60 hover:text-foreground"
        >
          <ChevronLeft size={18} />
        </button>

        <div className="text-center">
          <h3 className="text-base font-bold tracking-tight text-foreground">{weekLabel}</h3>
          <button
            type="button"
            onClick={goToCurrentWeek}
            className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-[#22C55E] hover:underline"
          >
            <CalendarIcon size={12} />
            <span>Today</span>
          </button>
        </div>

        <button
          type="button"
          onClick={goToNextWeek}
          aria-label="Next week"
          className="border border-border bg-card p-2 text-muted-foreground transition hover:bg-muted/60 hover:text-foreground"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {loading ? (
        <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-7">
          {Array.from({ length: 7 }).map((_, idx) => (
            <div key={idx} className="min-h-36 animate-pulse border border-border bg-muted/10 p-3">
              <div className="mx-auto h-3 w-8 bg-muted/60" />
              <div className="mx-auto mt-2 h-6 w-6 bg-muted/60" />
              <div className="mt-4 h-9 bg-muted/40" />
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-7">
            {days.map((date) => {
              const dateString = formatDate(date);
              const dayEvents = events.filter((event) => event.date === dateString);
              const isToday = dateString === todayString;

              return (
                <div
                  key={dateString}
                  className={`flex min-h-36 flex-col border p-3 ${
                    isToday ? "border-[#22C55E] bg-[#22C55E]/5" : "border-border bg-card"
                  }`}
                >
                  <div className="text-center">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      {date.toLocaleDateString(undefined, { weekday: "short" })}
                    </p>
                    <div className="mt-1 flex items-center justify-center">
                      <span
                        className={`flex h-7 w-7 items-center justify-center text-sm font-bold ${
                          isToday ? "bg-[#22C55E] text-black" : "text-foreground"
                        }`}
                      >
                        {date.getDate()}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex-1 space-y-1.5">
                    {dayEvents.map((event) => {
                      const meta = getEventTypeMeta(event.type);
                      const Icon = meta.icon;
                      return (
                        <div key={event.id} className={`border p-1.5 ${meta.chip}`}>
                          <div className="flex items-center gap-1">
                            <Icon size={13} className="shrink-0" />
                            <span className="truncate text-xs font-bold">{event.title}</span>
                          </div>
                          {event.time && <p className="mt-0.5 truncate text-[11px] opacity-75">{event.time}</p>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {events.length === 0 && (
            <div className="mt-6 border border-dashed border-border p-8 text-center">
              <CalendarDays className="mx-auto text-muted-foreground" size={26} />
              <p className="mt-2 text-sm font-bold text-foreground">No events scheduled</p>
              <p className="text-sm text-muted-foreground">
                No training, recovery or competitions for this week yet.
              </p>
            </div>
          )}
        </>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-border pt-5">
        {EVENT_TYPES.map((type) => {
          const meta = getEventTypeMeta(type);
          return (
            <div key={type} className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
              <span className={`h-2.5 w-2.5 ${meta.dot}`} />
              <span>{meta.label}</span>
            </div>
          );
        })}
      </div>
    </DashboardCard>
  );
}