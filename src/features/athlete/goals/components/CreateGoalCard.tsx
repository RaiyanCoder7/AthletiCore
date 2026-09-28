import { useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Flag,
  Loader2,
  Plus,
  Target,
} from "lucide-react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import Button from "@/components/ui/Button";

import { auth } from "@/services/firebase/firebase";
import { addGoal } from "@/services/firebase/goals";

interface CreateGoalCardProps {
  onCreated?: () => void;
}

const inputClass =
  "w-full border border-border bg-muted/20 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-[#22C55E] focus:ring-1 focus:ring-[#22C55E]";
const labelClass = "mb-1.5 block text-sm font-semibold text-muted-foreground";
const iconClass =
  "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/70";

function getTodayString() {
  const now = new Date();
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

export default function CreateGoalCard({ onCreated }: CreateGoalCardProps) {
  const [name, setName] = useState("");
  const [type, setType] = useState("");
  const [target, setTarget] = useState("");
  const [deadline, setDeadline] = useState("");
  const [description, setDescription] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const clearFields = () => {
    setName("");
    setType("");
    setTarget("");
    setDeadline("");
    setDescription("");
  };

  const handleClear = () => {
    clearFields();
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSuccess("");

    const user = auth.currentUser;

    if (!user) {
      setError("You must be logged in to create a goal.");
      return;
    }

    if (!name.trim() || !type || !target.trim() || !deadline || !description.trim()) {
      setError("Please fill in all fields.");
      return;
    }

    if (deadline < getTodayString()) {
      setError("The deadline can't be in the past.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      await addGoal(user.uid, {
        name: name.trim(),
        type,
        target: target.trim(),
        current: "0",
        progress: 0,
        deadline,
        description: description.trim(),
        status: "Active",
      });

      clearFields();
      // The new goal appears in the Active goals list further up the page,
      // so say so here — otherwise the only visible change is the form
      // clearing, and it looks like nothing happened.
      setSuccess("Goal created. You'll find it under Active goals above.");

      onCreated?.();
    } catch (error) {
      console.error("Failed to create goal:", error);
      setError("Unable to create goal. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section>
      <SectionHeading title="Create a goal" subtitle="Set a target and start working toward it" />

      <DashboardCard accent="emerald" className="mt-6">
        {error && (
          <div className="mb-5 flex items-start gap-3 border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-400">
            <AlertCircle className="mt-0.5 shrink-0" size={16} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-5 flex items-start gap-3 border border-[#22C55E]/30 bg-[#22C55E]/10 px-4 py-3 text-sm text-emerald-700 dark:text-[#22C55E]">
            <CheckCircle2 className="mt-0.5 shrink-0" size={16} />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="grid gap-5 md:grid-cols-2">
            {/* Goal name */}
            <div>
              <label htmlFor="goal-name" className={labelClass}>
                Goal name
              </label>
              <div className="relative">
                <Target size={17} className={iconClass} />
                <input
                  id="goal-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Improve sprint speed"
                  className={`${inputClass} pl-10 pr-4`}
                />
              </div>
            </div>

            {/* Goal type */}
            <div>
              <label htmlFor="goal-type" className={labelClass}>
                Goal type
              </label>
              <div className="relative">
                <Flag size={17} className={iconClass} />
                <select
                  id="goal-type"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className={`${inputClass} appearance-none pl-10 pr-10`}
                >
                  <option value="" disabled className="bg-card text-muted-foreground">
                    Select goal type
                  </option>
                  <option value="Performance" className="bg-card text-foreground">Performance</option>
                  <option value="Strength" className="bg-card text-foreground">Strength</option>
                  <option value="Speed" className="bg-card text-foreground">Speed</option>
                  <option value="Endurance" className="bg-card text-foreground">Endurance</option>
                  <option value="Training" className="bg-card text-foreground">Training</option>
                  <option value="Recovery" className="bg-card text-foreground">Recovery</option>
                </select>
                <ChevronDown
                  size={16}
                  className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/70"
                />
              </div>
            </div>

            {/* Target */}
            <div>
              <label htmlFor="goal-target" className={labelClass}>
                Target
              </label>
              <input
                id="goal-target"
                type="text"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="e.g. 12 seconds"
                className={`${inputClass} px-4`}
              />
            </div>

            {/* Deadline */}
            <div>
              <label htmlFor="goal-deadline" className={labelClass}>
                Deadline
              </label>
              <div className="relative">
                <CalendarDays size={17} className={iconClass} />
                <input
                  id="goal-deadline"
                  type="date"
                  min={getTodayString()}
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className={`${inputClass} pl-10 pr-4 [scheme:light] dark:scheme-dark`}
                />
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="mt-5">
            <label htmlFor="goal-description" className={labelClass}>
              Description
            </label>
            <textarea
              id="goal-description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what you want to achieve..."
              className={`${inputClass} resize-none px-4`}
            />
          </div>

          {/* Actions */}
          <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-border pt-5">
            <Button type="button" variant="outline" size="sm" onClick={handleClear} disabled={loading}>
              Clear
            </Button>

            <Button type="submit" variant="primary" size="sm" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Creating...</span>
                </>
              ) : (
                <>
                  <Plus size={16} />
                  <span>Create goal</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </DashboardCard>
    </section>
  );
}