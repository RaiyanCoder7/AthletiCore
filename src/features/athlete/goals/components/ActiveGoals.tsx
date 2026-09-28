import { useState } from "react";

import { Dumbbell, Gauge, Timer, Trophy, Target, Pencil, X, Save } from "lucide-react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import StatBar from "@/components/ui/StatBar";
import Button from "@/components/ui/Button";

import { auth } from "@/services/firebase/firebase";
import { updateGoalProgress } from "@/services/firebase/goals";

import type { Goal } from "@/services/firebase/goals";

interface ActiveGoalsProps {
  goals: Goal[];
  loading: boolean;
  onUpdated?: () => void;
}

const inputClass =
  "w-full border border-border bg-muted/20 px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-[#22C55E] focus:ring-1 focus:ring-[#22C55E] disabled:opacity-50";
const labelClass = "mb-1.5 block text-sm font-semibold text-muted-foreground";

function getGoalIcon(type: string) {
  switch (type) {
    case "Strength":
      return <Dumbbell size={20} />;
    case "Speed":
      return <Timer size={20} />;
    case "Endurance":
      return <Gauge size={20} />;
    case "Training":
      return <Trophy size={20} />;
    default:
      return <Target size={20} />;
  }
}

// Kept to a small, consistent palette: green for good/on track, amber only
// for the one state that actually needs attention.
function getStatusStyle(progress: number) {
  if (progress >= 80) {
    return {
      label: "Excellent",
      className: "border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:border-[#22C55E]/50 dark:text-[#22C55E]",
    };
  }

  if (progress >= 50) {
    return {
      label: "On track",
      className: "border-emerald-600/30 bg-emerald-500/5 text-emerald-700 dark:border-[#22C55E]/30 dark:text-[#22C55E]",
    };
  }

  return {
    label: "Needs attention",
    className: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  };
}

function formatDeadline(deadline?: string) {
  if (!deadline) return "No deadline";
  const date = new Date(`${deadline}T00:00:00`);
  if (isNaN(date.getTime())) return "No deadline";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default function ActiveGoals({ goals, loading, onUpdated }: ActiveGoalsProps) {
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [currentValue, setCurrentValue] = useState("");
  const [progress, setProgress] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const activeGoals = goals.filter((goal) => goal.status === "Active");

  const openUpdateForm = (goal: Goal) => {
    setEditingGoalId(goal.id ?? null);
    setCurrentValue(goal.current);
    setProgress(String(goal.progress));
    setError("");
  };

  const closeUpdateForm = () => {
    setEditingGoalId(null);
    setCurrentValue("");
    setProgress("");
    setError("");
  };

  const handleUpdate = async (goal: Goal) => {
    const user = auth.currentUser;

    if (!user) {
      setError("You must be logged in.");
      return;
    }

    if (!goal.id) {
      setError("Goal ID is missing.");
      return;
    }

    if (!currentValue.trim()) {
      setError("Please enter the current value.");
      return;
    }

    const progressNumber = Number(progress);

    if (progress === "" || Number.isNaN(progressNumber) || progressNumber < 0 || progressNumber > 100) {
      setError("Progress must be between 0 and 100.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await updateGoalProgress(user.uid, goal.id, progressNumber, currentValue.trim());

      closeUpdateForm();
      onUpdated?.();
    } catch (error) {
      console.error("Failed to update goal:", error);
      setError("Unable to update goal. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section>
      <SectionHeading title="Active goals" subtitle="Track your current targets" />

      {loading ? (
        <div className="mt-6 border border-border bg-muted/20 p-8 text-center">
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      ) : activeGoals.length === 0 ? (
        <div className="mt-6 border border-dashed border-border p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]">
            <Target size={22} />
          </div>
          <h3 className="mt-4 text-base font-bold text-foreground">No active goals</h3>
          <p className="mt-1 text-sm text-muted-foreground">Create a goal below to start tracking your progress.</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 xl:grid-cols-2">
          {activeGoals.map((goal) => {
            const status = getStatusStyle(goal.progress);
            const isEditing = editingGoalId === goal.id;

            return (
              <DashboardCard key={goal.id} accent="emerald">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="border border-[#22C55E]/30 bg-[#22C55E]/10 p-2.5 text-[#22C55E]">
                      {getGoalIcon(goal.type)}
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-foreground">{goal.name}</h3>
                      <p className="mt-0.5 text-sm text-muted-foreground">{goal.description}</p>
                    </div>
                  </div>

                  <span className={`shrink-0 border px-2.5 py-1 text-xs font-bold ${status.className}`}>
                    {status.label}
                  </span>
                </div>

                <div className="mt-6">
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-bold text-foreground">{goal.progress}%</span>
                  </div>
                  <StatBar percent={Math.min(goal.progress, 100)} />
                </div>

                <div className="mt-5 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">Current</p>
                    <p className="mt-0.5 text-sm font-bold text-foreground">{goal.current}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Target</p>
                    <p className="mt-0.5 text-sm font-bold text-foreground">{goal.target}</p>
                  </div>
                </div>

                <div className="mt-5 border-t border-border pt-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Deadline</span>
                    <span className="font-bold text-foreground">
                      {formatDeadline(goal.deadline)}
                    </span>
                  </div>
                </div>

                {!isEditing && (
                  <Button variant="primary" size="md" className="mt-5 w-full" onClick={() => openUpdateForm(goal)}>
                    <Pencil size={16} />
                    <span>Update progress</span>
                  </Button>
                )}

                {isEditing && (
                  <div className="mt-5 border border-border bg-muted/20 p-5">
                    <div className="mb-4 flex items-center justify-between">
                      <h4 className="text-sm font-bold text-foreground">Update progress</h4>
                      <button
                        type="button"
                        onClick={closeUpdateForm}
                        disabled={saving}
                        aria-label="Close"
                        className="p-1.5 text-muted-foreground transition hover:bg-muted/40 hover:text-foreground"
                      >
                        <X size={18} />
                      </button>
                    </div>

                    {error && (
                      <div className="mb-4 border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-400">
                        {error}
                      </div>
                    )}

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className={labelClass}>Current value</label>
                        <input
                          type="text"
                          value={currentValue}
                          onChange={(e) => setCurrentValue(e.target.value)}
                          placeholder="e.g. 12.4s"
                          disabled={saving}
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className={labelClass}>Progress (%)</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={progress}
                          onChange={(e) => setProgress(e.target.value)}
                          disabled={saving}
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <p className="mt-3 text-xs text-muted-foreground">
                      Setting progress to 100% marks this goal as complete.
                    </p>

                    <div className="mt-5 flex justify-end gap-2">
                      <Button variant="outline" size="sm" onClick={closeUpdateForm} disabled={saving}>
                        Cancel
                      </Button>
                      <Button variant="primary" size="sm" onClick={() => handleUpdate(goal)} disabled={saving}>
                        <Save size={15} />
                        <span>{saving ? "Saving..." : "Save"}</span>
                      </Button>
                    </div>
                  </div>
                )}
              </DashboardCard>
            );
          })}
        </div>
      )}
    </section>
  );
}