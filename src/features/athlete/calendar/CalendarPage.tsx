import { useEffect, useState } from "react";

import CalendarHero from "./components/CalendarHero";
import MonthlyCalendar from "./components/MonthlyCalendar";
import UpcomingEvents from "./components/UpcomingEvents";
import AddEventCard from "./components/AddEventCard";

import type { CalendarEvent } from "./components/AddEventCard";

import { auth } from "@/services/firebase/firebase";
import { getCalendarEvents, updateCalendarEvent } from "@/services/firebase/calendar";

export default function CalendarPage() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  useEffect(() => {
    const loadEvents = async () => {
      const user = auth.currentUser;

      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const calendarEvents = await getCalendarEvents(user.uid);
        setEvents(calendarEvents);
      } catch (error) {
        console.error("Failed to load calendar events:", error);
      } finally {
        setLoading(false);
      }
    };

    loadEvents();
  }, []);

  const handleAddEvent = (event: CalendarEvent) => {
    setEvents((currentEvents) => [...currentEvents, event]);
  };

  const handleEventDeleted = (eventId: string) => {
    setEvents((currentEvents) => currentEvents.filter((event) => event.id !== eventId));
  };

  const handleEditEvent = (event: CalendarEvent) => {
    setEditingEvent(event);
    document.getElementById("add-event")?.scrollIntoView({ behavior: "smooth" });
  };

  // BUG FIX: previously nothing ever set editingEvent back to null except a
  // successful update, so "Cancel Edit" only cleared the form's fields
  // while the page still believed an edit was in progress.
  const handleCancelEdit = () => {
    setEditingEvent(null);
  };

  const handleUpdateEvent = async (updatedEvent: CalendarEvent) => {
    const user = auth.currentUser;

    if (!user || !updatedEvent.id) return;

    try {
      await updateCalendarEvent(user.uid, updatedEvent.id, {
        title: updatedEvent.title,
        type: updatedEvent.type,
        date: updatedEvent.date,
        time: updatedEvent.time,
        notes: updatedEvent.notes,
      });

      setEvents((currentEvents) =>
        currentEvents.map((event) => (event.id === updatedEvent.id ? updatedEvent : event))
      );

      setEditingEvent(null);
    } catch (error) {
      console.error("Failed to update calendar event:", error);
    }
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <div className="space-y-8">
      <CalendarHero
        totalEvents={events.length}
        upcomingEvents={
          events.filter((event) => new Date(`${event.date}T00:00:00`) >= today).length
        }
        competitionEvents={events.filter((event) => event.type === "Competition").length}
        // BUG FIX: was computed as total - competitions, which counted
        // Recovery and Personal events as Training too. Now it only counts
        // events actually typed "Training".
        trainingEvents={events.filter((event) => event.type === "Training").length}
        onAddEvent={() => {
          document.getElementById("add-event")?.scrollIntoView({ behavior: "smooth" });
        }}
      />

      <MonthlyCalendar events={events} loading={loading} />

      <UpcomingEvents
        events={events}
        loading={loading}
        onEventDeleted={handleEventDeleted}
        onEventEdit={handleEditEvent}
      />

      <div id="add-event">
        <AddEventCard
          onAddEvent={handleAddEvent}
          editingEvent={editingEvent}
          onUpdateEvent={handleUpdateEvent}
          onCancelEdit={handleCancelEdit}
        />
      </div>
    </div>
  );
}