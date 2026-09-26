import { useState } from "react";
import { X } from "lucide-react";

import Button from "@/components/ui/Button";
import { auth } from "@/services/firebase/firebase";
import { addTrainingSession } from "@/services/firebase/training";
import type { TrainingSession } from "@/services/firebase/training";

interface AddTrainingSessionProps {
  isOpen: boolean;
  onClose: () => void;
  onAdded: () => void;
}

const inputClass =
  "w-full border border-border bg-muted/20 px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-[#22C55E] focus:ring-1 focus:ring-[#22C55E]";
const labelClass = "mb-1.5 block text-sm font-semibold text-muted-foreground";

export default function AddTrainingSession({ isOpen, onClose, onAdded }: AddTrainingSessionProps) {
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    date: "",
    workout: "",
    time: "",
    duration: "",
    type: "Strength",
    status: "Upcoming",
  });

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const user = auth.currentUser;

    if (!user) {
      alert("You must be logged in to add a training session.");
      return;
    }

    if (!form.date || !form.workout || !form.time || !form.duration) {
      alert("Please fill in all required fields.");
      return;
    }

    setLoading(true);

    try {
      const selectedDate = new Date(`${form.date}T00:00:00`);

      const session: TrainingSession = {
        date: form.date,
        day: selectedDate.toLocaleDateString(undefined, { weekday: "long" }),
        workout: form.workout,
        time: form.time,
        duration: form.duration,
        type: form.type,
        status: form.status,
      };

      await addTrainingSession(user.uid, session);

      setForm({ date: "", workout: "", time: "", duration: "", type: "Strength", status: "Upcoming" });

      onClose();
      onAdded();
    } catch (error) {
      console.error("Failed to add training session:", error);
      alert("Failed to add training session. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg border border-border bg-card p-6">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div>
            <h2 className="text-lg font-black text-foreground">Add training session</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">Add a workout to your schedule.</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 text-muted-foreground transition hover:bg-muted/40 hover:text-foreground"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className={labelClass}>Workout</label>
            <input
              name="workout"
              value={form.workout}
              onChange={handleChange}
              placeholder="e.g. Sprint training"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Date</label>
            <input type="date" name="date" value={form.date} onChange={handleChange} className={inputClass} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Time</label>
              <input type="time" name="time" value={form.time} onChange={handleChange} className={inputClass} />
            </div>

            <div>
              <label className={labelClass}>Duration</label>
              <input
                type="text"
                name="duration"
                value={form.duration}
                onChange={handleChange}
                placeholder="60 mins"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Type</label>
              <select name="type" value={form.type} onChange={handleChange} className={inputClass}>
                <option value="Strength">Strength</option>
                <option value="Speed">Speed</option>
                <option value="Recovery">Recovery</option>
                <option value="Agility">Agility</option>
                <option value="Endurance">Endurance</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Status</label>
              <select name="status" value={form.status} onChange={handleChange} className={inputClass}>
                <option value="Upcoming">Upcoming</option>
                <option value="Today">Today</option>
                <option value="Completed">Completed</option>
                <option value="Rest">Rest</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button variant="outline" size="sm" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" disabled={loading}>
              {loading ? "Saving..." : "Save session"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}