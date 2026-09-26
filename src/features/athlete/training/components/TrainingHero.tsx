import { useEffect, useState } from "react";
import { CheckCircle2, Clock, Dumbbell, Play, Plus, X, Loader2, Calendar } from "lucide-react";

import Button from "@/components/ui/Button";
import { auth } from "@/services/firebase/firebase";
import { getTrainingSessions, updateTrainingSessionStatus } from "@/services/firebase/training";

import type { TrainingSession } from "@/services/firebase/training";

interface TrainingHeroProps {
  onAddTraining?: () => void;
  onWorkoutUpdated?: () => void;
}

function formatReadableDate(dateString: string) {
  const date = new Date(`${dateString}T00:00:00`);
  if (isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
}

export default function TrainingHero({ onAddTraining, onWorkoutUpdated }: TrainingHeroProps) {
  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  const [isWorkoutOpen, setIsWorkoutOpen] = useState(false);
  const [isWorkoutRunning, setIsWorkoutRunning] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadSessions = async () => {
    const user = auth.currentUser;
    if (!user) return;

    try {
      const data = await getTrainingSessions(user.uid);
      setSessions(data);
    } catch (error) {
      console.error("Failed to load training sessions:", error);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const fetchSessions = async () => {
      const user = auth.currentUser;
      if (!user) return;

      try {
        const data = await getTrainingSessions(user.uid);
        if (!cancelled) setSessions(data);
      } catch (error) {
        if (!cancelled) console.error("Failed to load training sessions:", error);
      }
    };

    void fetchSessions();
    return () => {
      cancelled = true;
    };
  }, []);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcomingSessions = sessions
    .filter((session) => {
      const sessionDate = new Date(`${session.date}T00:00:00`);
      return sessionDate >= today && session.status !== "Completed" && session.status !== "Rest";
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  const nextWorkout = upcomingSessions[0];

  const handleViewTrainingPlan = () => {
    document.getElementById("weekly-training-schedule")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleBeginWorkout = async () => {
    const user = auth.currentUser;
    if (!user || !nextWorkout?.id) return;

    setLoading(true);
    try {
      await updateTrainingSessionStatus(user.uid, nextWorkout.id, "In Progress");
      setSessions((previous) =>
        previous.map((session) =>
          session.id === nextWorkout.id ? { ...session, status: "In Progress" } : session
        )
      );
      setIsWorkoutRunning(true);
      onWorkoutUpdated?.();
    } catch (error) {
      console.error("Failed to start workout:", error);
      alert("Failed to start workout. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteWorkout = async () => {
    const user = auth.currentUser;
    if (!user || !nextWorkout?.id) return;

    setLoading(true);
    try {
      await updateTrainingSessionStatus(user.uid, nextWorkout.id, "Completed");
      setSessions((previous) =>
        previous.map((session) =>
          session.id === nextWorkout.id ? { ...session, status: "Completed" } : session
        )
      );
      setIsWorkoutRunning(false);
      setIsWorkoutOpen(false);
      onWorkoutUpdated?.();
      await loadSessions();
    } catch (error) {
      console.error("Failed to complete workout:", error);
      alert("Failed to complete workout. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCloseWorkout = () => {
    if (!loading) {
      setIsWorkoutOpen(false);
      setIsWorkoutRunning(false);
    }
  };

  return (
    <>
      <section className="relative overflow-hidden border border-border border-l-4 border-l-[#22C55E] bg-card p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 border border-[#22C55E]/30 bg-[#22C55E]/10 px-2.5 py-1 text-xs font-bold text-[#22C55E]">
              <Dumbbell size={13} />
              <span>Training</span>
            </div>

            <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl lg:text-4xl">
              Train smarter. Perform better.
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
              Follow your training plan, log sessions as you complete them, and stay consistent
              week to week.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-3">
              <Button variant="primary" size="md" onClick={() => setIsWorkoutOpen(true)}>
                <Play size={15} />
                <span>Start workout</span>
              </Button>

              <Button variant="secondary" size="md" onClick={handleViewTrainingPlan}>
                <Calendar size={15} />
                <span>View training plan</span>
              </Button>
            </div>
          </div>

          <div className="shrink-0">
            <Button variant="outline" size="md" onClick={onAddTraining} className="w-full sm:w-auto">
              <Plus size={16} />
              <span>Add session</span>
            </Button>
          </div>
        </div>
      </section>

      {isWorkoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md border border-border bg-card p-6">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="border border-[#22C55E]/30 bg-[#22C55E]/10 p-2.5 text-[#22C55E]">
                  <Dumbbell size={20} />
                </div>
                <div>
                  <h2 className="text-base font-black text-foreground">
                    {isWorkoutRunning ? "Workout in progress" : "Start workout"}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {isWorkoutRunning ? "Session active. Complete it when you're done." : "Your next scheduled session"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseWorkout}
                aria-label="Close"
                className="p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                <X size={18} />
              </button>
            </div>

            {nextWorkout ? (
              <div className="mt-5 space-y-4">
                <div className="border border-border bg-muted/20 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-bold text-foreground">{nextWorkout.workout}</h3>
                      <p className="text-xs text-muted-foreground">{nextWorkout.type}</p>
                    </div>

                    {isWorkoutRunning && (
                      <div className="flex items-center gap-1.5 border border-[#22C55E]/30 bg-[#22C55E]/10 px-2.5 py-1 text-xs font-bold text-[#22C55E]">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#22C55E]" />
                        Active
                      </div>
                    )}
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                    <div className="border border-border/60 bg-card p-2.5">
                      <span className="text-muted-foreground">Date</span>
                      <p className="mt-0.5 font-bold text-foreground">
                        {formatReadableDate(nextWorkout.date)}
                      </p>
                    </div>
                    <div className="border border-border/60 bg-card p-2.5">
                      <span className="text-muted-foreground">Time</span>
                      <p className="mt-0.5 font-bold text-foreground">{nextWorkout.time}</p>
                    </div>
                    <div className="border border-border/60 bg-card p-2.5">
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <Clock size={12} /> Duration
                      </span>
                      <p className="mt-0.5 font-bold text-foreground">{nextWorkout.duration}</p>
                    </div>
                    <div className="border border-border/60 bg-card p-2.5">
                      <span className="text-muted-foreground">Status</span>
                      <p className={`mt-0.5 font-bold ${isWorkoutRunning ? "text-[#22C55E]" : "text-foreground"}`}>
                        {isWorkoutRunning ? "In progress" : "Scheduled"}
                      </p>
                    </div>
                  </div>
                </div>

                {isWorkoutRunning ? (
                  <Button variant="primary" size="md" onClick={handleCompleteWorkout} disabled={loading} className="w-full">
                    {loading ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                    <span>Complete workout</span>
                  </Button>
                ) : (
                  <Button variant="primary" size="md" onClick={handleBeginWorkout} disabled={loading} className="w-full">
                    {loading ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
                    <span>Begin workout</span>
                  </Button>
                )}
              </div>
            ) : (
              <div className="mt-5 border border-dashed border-border p-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]">
                  <Dumbbell size={22} />
                </div>
                <h3 className="mt-3 text-sm font-bold text-foreground">No upcoming workouts</h3>
                <p className="mt-1 text-xs text-muted-foreground">Add a session to start tracking your training.</p>
                <div className="mt-4 flex justify-center">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setIsWorkoutOpen(false);
                      onAddTraining?.();
                    }}
                  >
                    Add session
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}