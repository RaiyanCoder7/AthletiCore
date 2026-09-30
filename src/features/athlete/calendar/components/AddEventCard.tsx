import { AlertCircle, CalendarDays, ChevronDown, Clock, FileText, Loader2, Pencil, Plus, Tag, X } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import Button from "@/components/ui/Button";

import { auth } from "@/services/firebase/firebase";
import { addCalendarEvent } from "@/services/firebase/calendar";

export type CalendarEvent = {
  id?: string;
  title: string;
  type: string;
  date: string;
  time: string;
  notes: string;
};

type AddEventCardProps = {
  onAddEvent: (event: CalendarEvent) => void;
  editingEvent: CalendarEvent | null;
  onUpdateEvent: (event: CalendarEvent) => Promise<void>;
  /** BUG FIX: previously "Cancel Edit" only cleared the form fields — it
   *  never told the parent to leave edit mode, so the heading kept saying
   *  "Edit event" and clicking Edit again on the same event did nothing
   *  (the effect below only re-fills the form when `editingEvent` changes
   *  to a new value). This callback lets the parent actually clear
   *  `editingEvent`. */
  onCancelEdit: () => void;
};

const inputClass =
  "w-full border border-border bg-muted/20 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-[#22C55E] focus:ring-1 focus:ring-[#22C55E] disabled:opacity-50";
const labelClass = "mb-1.5 block text-sm font-semibold text-muted-foreground";
const iconClass = "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/70";

export default function AddEventCard({ onAddEvent, editingEvent, onUpdateEvent, onCancelEdit }: AddEventCardProps) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [previousEditingEvent, setPreviousEditingEvent] = useState(editingEvent);

  if (editingEvent !== previousEditingEvent) {
    setPreviousEditingEvent(editingEvent);
    if (editingEvent) {
      setTitle(editingEvent.title);
      setType(editingEvent.type);
      setDate(editingEvent.date);
      setTime(editingEvent.time);
      setNotes(editingEvent.notes);
      setError("");
    }
  }

  const clearForm = () => {
    setTitle("");
    setType("");
    setDate("");
    setTime("");
    setNotes("");
    setError("");
  };

  const handleCancelEdit = () => {
    clearForm();
    onCancelEdit();
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const user = auth.currentUser;

    if (!user) {
      setError("You must be logged in.");
      return;
    }

    if (!title.trim() || !type || !date || !time) {
      setError("Please fill in all required fields.");
      return;
    }

    const event: CalendarEvent = {
      ...(editingEvent?.id ? { id: editingEvent.id } : {}),
      title: title.trim(),
      type,
      date,
      time,
      notes: notes.trim(),
    };

    try {
      setLoading(true);
      setError("");

      if (editingEvent?.id) {
        // BUG FIX: this used to save the update here AND call onUpdateEvent,
        // which saved it again in the parent — every edit was written to
        // Firestore twice. onUpdateEvent now owns the save; this only
        // updates local state after it succeeds.
        await onUpdateEvent(event);
        clearForm();
        return;
      }

      await addCalendarEvent(user.uid, {
        title: event.title,
        type: event.type,
        date: event.date,
        time: event.time,
        notes: event.notes,
      }).then((newId) => {
        // BUG FIX: the event handed back to the page previously had no id
        // at all, since Firestore only assigns one once the document is
        // created. Without it, editing this event right after adding it
        // took the "create new" path instead of "update" (no id to match
        // against), creating a duplicate — and deleting it did nothing,
        // since delete requires an id. This assumes addCalendarEvent
        // returns the new document's id, matching every other "add"
        // function in this codebase (addGoal, createTeamSquad, etc.) —
        // confirm against the real calendar.ts.
        onAddEvent({ ...event, id: newId });
      });
      clearForm();
    } catch (error) {
      console.error("Failed to save calendar event:", error);
      setError(editingEvent ? "Unable to update event. Please try again." : "Unable to add event. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const isEditing = Boolean(editingEvent);

  return (
    <section>
      <SectionHeading
        title={isEditing ? "Edit event" : "Add event"}
        subtitle={isEditing ? "Update your scheduled event" : "Schedule a training session or event"}
      />

      <DashboardCard accent="emerald" className="mt-6">
        {error && (
          <div className="mb-5 flex items-start gap-3 border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-400">
            <AlertCircle className="mt-0.5 shrink-0" size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="event-title" className={labelClass}>
                Event name <span className="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <div className="relative">
                <FileText size={17} className={iconClass} />
                <input
                  id="event-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Sprint training"
                  disabled={loading}
                  className={`${inputClass} pl-10 pr-4`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="event-type" className={labelClass}>
                Event type <span className="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <div className="relative">
                <Tag size={17} className={iconClass} />
                <select
                  id="event-type"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  disabled={loading}
                  className={`${inputClass} appearance-none pl-10 pr-10`}
                >
                  <option value="" disabled className="bg-card text-muted-foreground">Select event type</option>
                  <option value="Training" className="bg-card text-foreground">Training</option>
                  <option value="Recovery" className="bg-card text-foreground">Recovery</option>
                  <option value="Competition" className="bg-card text-foreground">Competition</option>
                  <option value="Personal" className="bg-card text-foreground">Personal</option>
                </select>
                <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/70" />
              </div>
            </div>

            <div>
              <label htmlFor="event-date" className={labelClass}>
                Date <span className="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <div className="relative">
                <CalendarDays size={17} className={iconClass} />
                <input
                  id="event-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  disabled={loading}
                  className={`${inputClass} pl-10 pr-4 scheme-light dark:scheme-dark`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="event-time" className={labelClass}>
                Time <span className="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <div className="relative">
                <Clock size={17} className={iconClass} />
                <input
                  id="event-time"
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  disabled={loading}
                  className={`${inputClass} pl-10 pr-4 scheme-light dark:scheme-dark`}
                />
              </div>
            </div>
          </div>

          <div className="mt-5">
            <label htmlFor="event-notes" className={labelClass}>
              Notes
            </label>
            <textarea
              id="event-notes"
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={loading}
              placeholder="Add notes about this event..."
              className={`${inputClass} resize-none px-4`}
            />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-border pt-5">
            {isEditing ? (
              <Button type="button" variant="outline" size="sm" onClick={handleCancelEdit} disabled={loading}>
                <X size={16} />
                <span>Cancel edit</span>
              </Button>
            ) : (
              <Button type="button" variant="outline" size="sm" onClick={clearForm} disabled={loading}>
                Clear
              </Button>
            )}

            <Button type="submit" variant="primary" size="sm" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>{isEditing ? "Updating..." : "Adding..."}</span>
                </>
              ) : isEditing ? (
                <>
                  <Pencil size={16} />
                  <span>Update event</span>
                </>
              ) : (
                <>
                  <Plus size={16} />
                  <span>Add event</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </DashboardCard>
    </section>
  );
}