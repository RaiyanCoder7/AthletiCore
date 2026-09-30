import { CalendarDays, Clock, Pencil, Trash2 } from "lucide-react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import { getEventTypeMeta } from "./eventTypes";

import type { CalendarEvent } from "./AddEventCard";

import { auth } from "@/services/firebase/firebase";
import { deleteCalendarEvent } from "@/services/firebase/calendar";

type UpcomingEventsProps = {
  events: CalendarEvent[];
  loading: boolean;
  onEventDeleted?: (eventId: string) => void;
  onEventEdit?: (event: CalendarEvent) => void;
};

export default function UpcomingEvents({ events, loading, onEventDeleted, onEventEdit }: UpcomingEventsProps) {
  const handleDelete = async (event: CalendarEvent) => {
    if (!event.id) return;

    const user = auth.currentUser;
    if (!user) return;

    const confirmed = window.confirm(`Delete "${event.title}"?`);
    if (!confirmed) return;

    try {
      await deleteCalendarEvent(user.uid, event.id);
      onEventDeleted?.(event.id);
    } catch (error) {
      console.error("Failed to delete calendar event:", error);
      alert("Unable to delete the event. Please try again.");
    }
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcomingEvents = events
    .filter((event) => new Date(`${event.date}T00:00:00`) >= today)
    .sort((a, b) => {
      // BUG FIX: a missing time made this comparison invalid (Invalid Date),
      // which put that event in an unpredictable position in the list.
      // Falling back to midnight keeps the sort well-defined either way.
      const timeA = new Date(`${a.date}T${a.time || "00:00"}`).getTime();
      const timeB = new Date(`${b.date}T${b.time || "00:00"}`).getTime();
      return timeA - timeB;
    });

  return (
    <section>
      <SectionHeading title="Upcoming events" subtitle="Your next sessions and events" />

      {loading ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, idx) => (
            <div key={idx} className="flex min-h-32 animate-pulse items-center gap-4 border border-border bg-muted/10 p-5">
              <div className="h-14 w-14 shrink-0 bg-muted" />
              <div className="flex-1 space-y-2.5">
                <div className="h-4 w-1/3 bg-muted" />
                <div className="h-3 w-1/2 bg-muted/70" />
              </div>
            </div>
          ))}
        </div>
      ) : upcomingEvents.length === 0 ? (
        <DashboardCard accent="emerald" className="mt-6">
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]">
              <CalendarDays size={22} />
            </div>
            <p className="mt-4 text-base font-bold text-foreground">No upcoming events</p>
            <p className="mt-1 text-sm text-muted-foreground">Add a session or event to keep your schedule active.</p>
          </div>
        </DashboardCard>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {upcomingEvents.map((event) => {
            const eventDate = new Date(`${event.date}T00:00:00`);
            const day = eventDate.getDate().toString().padStart(2, "0");
            const month = eventDate.toLocaleString(undefined, { month: "short" }).toUpperCase();
            const meta = getEventTypeMeta(event.type);
            const Icon = meta.icon;

            return (
              <div key={event.id} className="relative flex flex-col justify-between border border-border bg-card p-5">
                <div className={`absolute inset-y-0 left-0 w-1 ${meta.strip}`} aria-hidden="true" />

                <div className="flex items-start justify-between gap-3 pl-2">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div className="flex h-13 w-13 shrink-0 flex-col items-center justify-center border border-border bg-muted/20">
                      <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{month}</span>
                      <span className="text-lg font-black tracking-tight text-foreground">{day}</span>
                    </div>

                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center border ${meta.iconBox}`}>
                      <Icon size={18} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-base font-bold tracking-tight text-foreground">{event.title}</h3>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className={`border px-2 py-0.5 text-xs font-bold ${meta.chip}`}>{event.type}</span>
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Clock size={12} />
                          <span>{event.time || "No time set"}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      title="Edit event"
                      onClick={() => onEventEdit?.(event)}
                      className="p-1.5 text-muted-foreground transition hover:bg-muted/60 hover:text-foreground"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      title="Delete event"
                      onClick={() => handleDelete(event)}
                      className="p-1.5 text-muted-foreground transition hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {event.notes && (
                  <div className="mt-3.5 border-t border-border pl-2 pt-3">
                    <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{event.notes}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}