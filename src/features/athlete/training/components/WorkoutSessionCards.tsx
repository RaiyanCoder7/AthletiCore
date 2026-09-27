import { useEffect, useState } from "react";
import { Activity, CheckCircle2, Clock, Dumbbell, X } from "lucide-react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import Button from "@/components/ui/Button";

import { auth } from "@/services/firebase/firebase";
import { getTrainingSessions, updateTrainingSessionStatus } from "@/services/firebase/training";

import type { TrainingSession } from "@/services/firebase/training";

interface WorkoutSessionCardsProps {
  onWorkoutUpdated?: () => void;
}

export default function WorkoutSessionCards({ onWorkoutUpdated }: WorkoutSessionCardsProps) {
  const [workouts, setWorkouts] = useState<TrainingSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedWorkout, setSelectedWorkout] = useState<TrainingSession | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadWorkouts = async () => {
    const user = auth.currentUser;

    if (!user) {
      setWorkouts([]);
      setLoading(false);
      return;
    }

    try {
      const sessions = await getTrainingSessions(user.uid);
      setWorkouts(sessions);
    } catch (error) {
      console.error("Failed to load workout sessions:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkouts();
  }, []);

  const handleStartWorkout = async () => {
    const user = auth.currentUser;
    if (!user || !selectedWorkout?.id) return;

    setActionLoading(true);

    try {
      await updateTrainingSessionStatus(user.uid, selectedWorkout.id, "In Progress");
      await loadWorkouts();
      setSelectedWorkout((current) => (current ? { ...current, status: "In Progress" } : null));
      onWorkoutUpdated?.();
    } catch (error) {
      console.error("Failed to start workout:", error);
      alert("Failed to start workout. Please try again.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCompleteWorkout = async () => {
    const user = auth.currentUser;
    if (!user || !selectedWorkout?.id) return;

    setActionLoading(true);

    try {
      await updateTrainingSessionStatus(user.uid, selectedWorkout.id, "Completed");
      await loadWorkouts();
      setSelectedWorkout((current) => (current ? { ...current, status: "Completed" } : null));
      onWorkoutUpdated?.();
    } catch (error) {
      console.error("Failed to complete workout:", error);
      alert("Failed to complete workout. Please try again.");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <section>
        <SectionHeading title="Workout sessions" subtitle="Recent and active training sessions" />
        <div className="mt-6 border border-border bg-muted/20 p-8 text-center">
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </section>
    );
  }

  if (workouts.length === 0) {
    return (
      <section>
        <SectionHeading title="Workout sessions" subtitle="Recent and active training sessions" />
        <div className="mt-6 border border-border bg-muted/20 p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]">
            <Dumbbell size={22} />
          </div>
          <p className="mt-4 text-base font-bold text-foreground">No workout sessions yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Add a training session to see it here.</p>
        </div>
      </section>
    );
  }

  return (
    <>
      <section>
        <SectionHeading title="Workout sessions" subtitle="Recent and active training sessions" />

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {workouts.map((workout) => {
            const isCompleted = workout.status === "Completed";
            const isInProgress = workout.status === "In Progress";

            return (
              <DashboardCard key={workout.id} accent="emerald">
                <div className="flex items-start justify-between">
                  <div className="border border-[#22C55E]/30 bg-[#22C55E]/10 p-2.5 text-[#22C55E]">
                    <Dumbbell size={20} />
                  </div>

                  {isCompleted ? (
                    <CheckCircle2 size={20} className="text-emerald-600 dark:text-[#22C55E]" />
                  ) : (
                    <Activity size={20} className={isInProgress ? "animate-pulse text-amber-500" : "text-muted-foreground"} />
                  )}
                </div>

                <h3 className="mt-6 text-lg font-bold text-foreground">{workout.workout}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{workout.type}</p>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="border border-border bg-muted/20 p-3">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Clock size={13} />
                      <span className="text-xs">Duration</span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-foreground">{workout.duration}</p>
                  </div>

                  <div className="border border-border bg-muted/20 p-3">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Clock size={13} />
                      <span className="text-xs">Time</span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-foreground">{workout.time}</p>
                  </div>

                  <div className="border border-border bg-muted/20 p-3">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Dumbbell size={13} />
                      <span className="text-xs">Type</span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-foreground">{workout.type}</p>
                  </div>

                  <div className="border border-border bg-muted/20 p-3">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Activity size={13} />
                      <span className="text-xs">Status</span>
                    </div>
                    <p
                      className={`mt-1 text-sm font-bold ${
                        isCompleted
                          ? "text-emerald-600 dark:text-[#22C55E]"
                          : isInProgress
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-muted-foreground"
                      }`}
                    >
                      {workout.status}
                    </p>
                  </div>
                </div>

                {/* Progress: only Completed is a real, known quantity (100%).
                    "In Progress" has no real percentage to show, so it's an
                    indeterminate bar rather than an invented number. */}
                <div className="mt-6">
                  <div className="mb-2 flex justify-between">
                    <span className="text-xs text-muted-foreground">Progress</span>
                    <span className="text-xs font-bold text-foreground">
                      {isCompleted ? "100%" : isInProgress ? "In progress" : "Not started"}
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden bg-muted">
                    {isCompleted ? (
                      <div className="h-full w-full bg-[#22C55E]" />
                    ) : isInProgress ? (
                      <div className="h-full w-1/3 animate-pulse bg-amber-500" />
                    ) : (
                      <div className="h-full w-0 bg-[#22C55E]" />
                    )}
                  </div>
                </div>

                <Button
                  variant={isCompleted ? "outline" : "primary"}
                  size="md"
                  className="mt-6 w-full"
                  onClick={() => setSelectedWorkout(workout)}
                >
                  {isCompleted ? "View workout" : isInProgress ? "Continue workout" : "Start workout"}
                </Button>
              </DashboardCard>
            );
          })}
        </div>
      </section>

      {selectedWorkout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md border border-border bg-card p-6">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="border border-[#22C55E]/30 bg-[#22C55E]/10 p-2.5 text-[#22C55E]">
                  <Dumbbell size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-black text-foreground">{selectedWorkout.workout}</h2>
                  <p className="text-sm text-muted-foreground">{selectedWorkout.type}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedWorkout(null)}
                aria-label="Close"
                className="p-1.5 text-muted-foreground transition hover:bg-muted/40 hover:text-foreground"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="border border-border bg-muted/20 p-3.5">
                <p className="text-xs text-muted-foreground">Date</p>
                <p className="mt-0.5 text-sm font-bold text-foreground">{selectedWorkout.date}</p>
              </div>
              <div className="border border-border bg-muted/20 p-3.5">
                <p className="text-xs text-muted-foreground">Time</p>
                <p className="mt-0.5 text-sm font-bold text-foreground">{selectedWorkout.time}</p>
              </div>
              <div className="border border-border bg-muted/20 p-3.5">
                <p className="text-xs text-muted-foreground">Duration</p>
                <p className="mt-0.5 text-sm font-bold text-foreground">{selectedWorkout.duration}</p>
              </div>
              <div className="border border-border bg-muted/20 p-3.5">
                <p className="text-xs text-muted-foreground">Status</p>
                <p
                  className={`mt-0.5 text-sm font-bold ${
                    selectedWorkout.status === "Completed"
                      ? "text-emerald-600 dark:text-[#22C55E]"
                      : selectedWorkout.status === "In Progress"
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-muted-foreground"
                  }`}
                >
                  {selectedWorkout.status}
                </p>
              </div>
            </div>

            {selectedWorkout.status === "Completed" ? (
              <div className="mt-6 border border-[#22C55E]/30 bg-[#22C55E]/5 p-5 text-center">
                <CheckCircle2 size={28} className="mx-auto text-[#22C55E]" />
                <h3 className="mt-3 text-base font-bold text-foreground">Workout completed</h3>
                <p className="mt-1 text-sm text-muted-foreground">Nice work — this session is done.</p>
              </div>
            ) : (
              <div className="mt-6">
                {selectedWorkout.status === "In Progress" ? (
                  <Button variant="primary" size="md" className="w-full" onClick={handleCompleteWorkout} disabled={actionLoading}>
                    {actionLoading ? "Saving..." : "Complete workout"}
                  </Button>
                ) : (
                  <Button variant="primary" size="md" className="w-full" onClick={handleStartWorkout} disabled={actionLoading}>
                    {actionLoading ? "Starting..." : "Begin workout"}
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}