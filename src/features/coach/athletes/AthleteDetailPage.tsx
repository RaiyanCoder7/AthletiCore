import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  ShieldQuestion,
  Send,
  Loader2,
  Target,
  Trophy,
  Activity,
  Plus,
  Calendar,
  Award,
  X,
} from "lucide-react";

import PageContainer from "@/components/layout/PageContainer";
import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import StatBar from "@/components/ui/StatBar";
import Button from "@/components/ui/Button";

import {
  getCoachAthleteDetail,
  addAthleteCoachNote,
  subscribeToAthleteGoals,
  subscribeToAthleteAchievements,
  addAthleteGoal,
  awardAthleteAchievement,
  updateAthleteGoalProgress,
} from "@/services/firebase/coach";
import type {
  CoachAthlete,
  AthleteGoalDoc,
  AthleteAchievementDoc,
} from "@/services/firebase/coach";
import AdjustWorkloadModal from "./AdjustWorkloadModal";

// Renders a metric bar, or an honest "Not assessed" line when the athlete
// has no performance test on record. BUG FIX: this used to default every
// missing metric to a specific, realistic-looking number (82, 80, 84, 86) —
// a coach could easily mistake that for a real measured value when making
// real training-load decisions.
function MetricRow({
  label,
  value,
  barClassName,
}: {
  label: string;
  value: number | undefined;
  barClassName: string;
}) {
  return (
    <div>
      <div className="flex justify-between text-xs font-semibold">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono text-foreground">
          {value !== undefined ? value : "—"}
        </span>
      </div>
      {value !== undefined ? (
        <StatBar percent={value} className={barClassName} />
      ) : (
        <p className="mt-1 text-[11px] italic text-muted-foreground">Not assessed yet</p>
      )}
    </div>
  );
}

export default function AthleteDetailPage() {
  const { athleteId } = useParams<{ athleteId: string }>();
  const navigate = useNavigate();

  const [athlete, setAthlete] = useState<CoachAthlete | null>(null);
  const [goals, setGoals] = useState<AthleteGoalDoc[]>([]);
  const [achievements, setAchievements] = useState<AthleteAchievementDoc[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<"overview" | "goals" | "achievements">("overview");

  const [newNote, setNewNote] = useState("");
  const [isSubmittingNote, setIsSubmittingNote] = useState(false);
  const [isAdjustOpen, setIsAdjustOpen] = useState(false);

  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [goalTitle, setGoalTitle] = useState("");
  const [goalCategory, setGoalCategory] = useState("Tactical");
  const [goalTargetDate, setGoalTargetDate] = useState("");
  const [goalNotes, setGoalNotes] = useState("");
  const [isSavingGoal, setIsSavingGoal] = useState(false);

  const [isAchievementModalOpen, setIsAchievementModalOpen] = useState(false);
  const [achieveTitle, setAchieveTitle] = useState("");
  const [achieveCategory, setAchieveCategory] = useState<"Speed" | "Endurance" | "Matchday" | "Milestone" | "Discipline">("Milestone");
  const [achieveDesc, setAchieveDesc] = useState("");
  const [isSavingAchievement, setIsSavingAchievement] = useState(false);

  const fetchAthlete = async () => {
    if (!athleteId) return;
    try {
      const data = await getCoachAthleteDetail(athleteId);
      setAthlete(data);
    } catch (err) {
      console.error("Failed to load athlete profile:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAthlete();

    if (!athleteId) return;

    const unsubGoals = subscribeToAthleteGoals(athleteId, (data) => setGoals(data));
    const unsubAchievements = subscribeToAthleteAchievements(athleteId, (data) => setAchievements(data));

    return () => {
      unsubGoals();
      unsubAchievements();
    };
  }, [athleteId]);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim() || !athleteId) return;

    setIsSubmittingNote(true);
    try {
      const savedNote = await addAthleteCoachNote(athleteId, {
        text: newNote.trim(),
        author: "Head Coach",
      });

      setAthlete((prev) =>
        prev
          ? {
              ...prev,
              notes: [savedNote, ...(prev.notes || [])],
            }
          : null
      );
      setNewNote("");
    } catch (err) {
      console.error("Failed to append note:", err);
    } finally {
      setIsSubmittingNote(false);
    }
  };

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!athleteId || !goalTitle.trim()) return;

    setIsSavingGoal(true);
    try {
      await addAthleteGoal(athleteId, {
        title: goalTitle,
        category: goalCategory,
        targetDate: goalTargetDate,
        notes: goalNotes,
        progress: 0,
      });
      setGoalTitle("");
      setGoalNotes("");
      setGoalTargetDate("");
      setIsGoalModalOpen(false);
    } catch (err) {
      console.error("Failed to add goal:", err);
    } finally {
      setIsSavingGoal(false);
    }
  };

  const handleCreateAchievement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!athleteId || !achieveTitle.trim()) return;

    setIsSavingAchievement(true);
    try {
      await awardAthleteAchievement(athleteId, {
        title: achieveTitle,
        description: achieveDesc,
        category: achieveCategory,
      });
      setAchieveTitle("");
      setAchieveDesc("");
      setIsAchievementModalOpen(false);
    } catch (err) {
      console.error("Failed to award achievement:", err);
    } finally {
      setIsSavingAchievement(false);
    }
  };

  const handleQuickProgressUpdate = async (goalId: string, currentProgress: number) => {
    if (!athleteId) return;
    const nextProgress = currentProgress >= 100 ? 0 : Math.min(100, currentProgress + 25);
    await updateAthleteGoalProgress(athleteId, goalId, nextProgress);
  };

  if (loading) {
    return (
      <PageContainer>
        <div className="flex h-96 items-center justify-center text-xs text-muted-foreground animate-pulse">
          Loading...
        </div>
      </PageContainer>
    );
  }

  if (!athlete) {
    return (
      <PageContainer>
        <div className="text-center py-16">
          <p className="text-sm font-semibold text-foreground">Athlete not found.</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/coach/athletes")}
            className="mt-4"
          >
            Back to roster
          </Button>
        </div>
      </PageContainer>
    );
  }

  // BUG FIX: this used to fall through to "Full Clearance" for any status
  // it didn't explicitly recognize — including "Not Assessed", which meant
  // an athlete who had never been evaluated was shown with a green
  // checkmark claiming full medical clearance. Now has its own honest,
  // visually distinct state.
  const clearanceStatus =
    athlete.status === "Critical"
      ? "Sidelined"
      : athlete.status === "Monitor"
      ? "Conditional"
      : athlete.status === "Not Assessed"
      ? "Not Assessed"
      : "Full Clearance";

  return (
    <PageContainer>
      <div>
        <button
          type="button"
          onClick={() => navigate("/coach/athletes")}
          className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft size={14} />
          <span>Back to roster</span>
        </button>
      </div>

      {/* Header Profile Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-card p-6 shadow-sm md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 font-mono text-xl font-black text-primary">
            {athlete.name
              .split(" ")
              .map((n) => n[0])
              .join("")}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                {athlete.name}
              </h1>
              <span className="rounded-md border border-border/60 bg-muted/40 px-2 py-0.5 font-mono text-xs text-muted-foreground">
                {athlete.position}
              </span>
              {athlete.teamName && (
                <span className="rounded-md border border-primary/20 bg-primary/10 px-2 py-0.5 font-mono text-xs text-primary font-semibold">
                  {athlete.teamName}
                </span>
              )}
            </div>
            {/* BUG FIX: previously rendered the literal word "undefined" for
                any of these three fields when not recorded. */}
            <p className="mt-1 text-xs text-muted-foreground">
              {athlete.age ? `${athlete.age} yrs` : "Age not recorded"}
              {" • "}
              {athlete.height ? `Height: ${athlete.height}` : "Height not recorded"}
              {" • "}
              {athlete.weight ? `Weight: ${athlete.weight}` : "Weight not recorded"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
              Clearance
            </span>
            <span
              className={`inline-flex items-center gap-1 font-semibold text-xs mt-0.5 ${
                clearanceStatus === "Full Clearance"
                  ? "text-emerald-500"
                  : clearanceStatus === "Conditional"
                  ? "text-amber-500"
                  : clearanceStatus === "Not Assessed"
                  ? "text-muted-foreground"
                  : "text-rose-500"
              }`}
            >
              {clearanceStatus === "Full Clearance" ? (
                <CheckCircle2 size={13} />
              ) : clearanceStatus === "Not Assessed" ? (
                <ShieldQuestion size={13} />
              ) : (
                <AlertTriangle size={13} />
              )}
              {clearanceStatus}
            </span>
          </div>

          <div className="h-8 w-px bg-border/80 hidden sm:block" />

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsAdjustOpen(true)}
          >
            Adjust workload
          </Button>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-border/60 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("overview")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
            activeTab === "overview"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Activity size={14} />
          <span>Overview &amp; notes</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("goals")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
            activeTab === "goals"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Target size={14} />
          <span>Goals ({goals.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("achievements")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
            activeTab === "achievements"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Trophy size={14} />
          <span>Achievements ({achievements.length})</span>
        </button>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <DashboardCard accent="emerald" hover={false}>
            <SectionHeading
              title="Physical attributes"
              subtitle="Latest performance test (0-100)"
            />

            <div className="mt-4 space-y-4">
              <MetricRow label="Sprint speed" value={athlete.metrics?.speed} barClassName="bg-emerald-500" />
              <MetricRow label="Strength & power" value={athlete.metrics?.strength} barClassName="bg-blue-500" />
              <MetricRow label="Endurance" value={athlete.metrics?.endurance} barClassName="bg-amber-500" />
              <MetricRow label="Agility" value={athlete.metrics?.agility} barClassName="bg-indigo-500" />
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-border/60 pt-4 text-center">
              <div className="rounded-xl bg-muted/20 p-2.5">
                <span className="text-[10px] uppercase font-mono text-muted-foreground block">Resting HR</span>
                <span className="text-sm font-bold text-foreground">{athlete.restingHR || "—"}</span>
              </div>
              <div className="rounded-xl bg-muted/20 p-2.5">
                <span className="text-[10px] uppercase font-mono text-muted-foreground block">Top speed</span>
                <span className="text-sm font-bold text-foreground">{athlete.maxVelocity || "—"}</span>
              </div>
            </div>
          </DashboardCard>

          <div className="space-y-6 lg:col-span-2">
            <DashboardCard accent="emerald" hover={false}>
              <SectionHeading
                title="Readiness over time"
                subtitle="Recovery score trend"
              />
              <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-muted/20 py-10 text-center">
                <Activity size={22} className="text-muted-foreground" />
                <p className="mt-3 text-sm font-semibold text-foreground">Not tracked yet</p>
                <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                  A readiness trend will appear here once recovery scores are logged
                  regularly for this athlete.
                </p>
              </div>
            </DashboardCard>

            <DashboardCard accent="emerald" hover={false}>
              <SectionHeading
                title="Coach notes"
                subtitle="Observations and feedback for this athlete"
              />

              <form onSubmit={handleAddNote} className="mt-4 flex gap-2">
                <input
                  type="text"
                  placeholder="Log an observation or piece of feedback..."
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  className="flex-1 rounded-xl border border-border/80 bg-card px-3.5 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
                />
                <Button type="submit" size="sm" variant="primary" disabled={isSubmittingNote} className="gap-1 px-3">
                  {isSubmittingNote ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                  <span>Log</span>
                </Button>
              </form>

              <div className="mt-4 divide-y divide-border/40">
                {!athlete.notes || athlete.notes.length === 0 ? (
                  <p className="py-4 text-xs text-muted-foreground">No notes recorded yet.</p>
                ) : (
                  athlete.notes.map((note) => (
                    <div key={note.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-foreground">{note.author}</span>
                        <span className="font-mono text-muted-foreground">{note.date}</span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{note.text}</p>
                    </div>
                  ))
                )}
              </div>
            </DashboardCard>
          </div>
        </div>
      )}

      {/* TAB 2: GOALS */}
      {activeTab === "goals" && (
        <DashboardCard accent="emerald" hover={false}>
          <div className="flex items-center justify-between">
            <SectionHeading
              title={`${athlete.name}'s goals`}
              subtitle="Developmental and conditioning goals set for this athlete"
            />
            <Button
              size="sm"
              variant="primary"
              onClick={() => setIsGoalModalOpen(true)}
              className="gap-1.5"
            >
              <Plus size={14} />
              <span>Add goal</span>
            </Button>
          </div>

          <div className="mt-5 space-y-3">
            {goals.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border/80 p-12 text-center">
                <Target size={28} className="mx-auto text-muted-foreground mb-2" />
                <p className="text-sm font-semibold text-foreground">No goals yet</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Assign a tactical, conditioning, or recovery target to this athlete.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsGoalModalOpen(true)}
                  className="mt-4 gap-1.5"
                >
                  <Plus size={13} />
                  <span>Add first goal</span>
                </Button>
              </div>
            ) : (
              goals.map((goal) => (
                <div
                  key={goal.id}
                  className="rounded-xl border border-border/70 bg-card p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-foreground">{goal.title}</h4>
                      <span className="rounded-md border border-border/60 bg-muted/30 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                        {goal.category}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold ${
                          goal.status === "Completed"
                            ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                            : "bg-blue-500/10 text-blue-500 border border-blue-500/20"
                        }`}
                      >
                        {goal.status}
                      </span>
                    </div>
                    {goal.notes && <p className="text-xs text-muted-foreground">{goal.notes}</p>}
                    {goal.targetDate && (
                      <p className="font-mono text-[11px] text-muted-foreground flex items-center gap-1">
                        <Calendar size={12} className="text-primary" /> Target: {goal.targetDate}
                      </p>
                    )}
                  </div>

                  <div className="min-w-45 flex items-center gap-3">
                    <div className="flex-1">
                      <div className="flex items-center justify-between text-xs font-mono mb-1">
                        <span className="text-muted-foreground">Progress</span>
                        <span className="font-bold text-foreground">{goal.progress}%</span>
                      </div>
                      <StatBar percent={goal.progress} />
                    </div>

                    <button
                      type="button"
                      title="Advance progress (+25%)"
                      onClick={() => handleQuickProgressUpdate(goal.id, goal.progress)}
                      className="rounded-lg border border-border/70 bg-muted/20 px-2 py-1 font-mono text-[10px] font-bold text-muted-foreground transition hover:bg-muted/40 hover:text-foreground"
                    >
                      +25%
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </DashboardCard>
      )}

      {/* TAB 3: ACHIEVEMENTS */}
      {activeTab === "achievements" && (
        <DashboardCard accent="emerald" hover={false}>
          <div className="flex items-center justify-between">
            <SectionHeading
              title={`${athlete.name}'s achievements`}
              subtitle="Badges, honors, and verified milestones"
            />
            <Button
              size="sm"
              variant="primary"
              onClick={() => setIsAchievementModalOpen(true)}
              className="gap-1.5"
            >
              <Award size={14} />
              <span>Award badge</span>
            </Button>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {achievements.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-dashed border-border/80 p-12 text-center">
                <Trophy size={28} className="mx-auto text-muted-foreground mb-2" />
                <p className="text-sm font-semibold text-foreground">No achievements yet</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Recognize this athlete's milestones, records, or leadership.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsAchievementModalOpen(true)}
                  className="mt-4 gap-1.5"
                >
                  <Award size={13} />
                  <span>Award first badge</span>
                </Button>
              </div>
            ) : (
              achievements.map((item) => (
                <div key={item.id} className="rounded-xl border border-border/70 bg-muted/20 p-4 flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                    <Award size={20} />
                  </div>
                  <div>
                    <span className="font-mono text-[10px] uppercase font-bold text-emerald-500">{item.category || "Milestone"}</span>
                    <h4 className="text-xs font-bold text-foreground mt-0.5">{item.title}</h4>
                    {item.description && <p className="text-[11px] text-muted-foreground mt-1">{item.description}</p>}
                    {item.dateEarned && <span className="mt-2 inline-block font-mono text-[10px] text-muted-foreground">Awarded {item.dateEarned}</span>}
                  </div>
                </div>
              ))
            )}
          </div>
        </DashboardCard>
      )}

      {/* Adjust Workload Modal */}
      {athleteId && (
        <AdjustWorkloadModal
          isOpen={isAdjustOpen}
          onClose={() => setIsAdjustOpen(false)}
          athleteId={athleteId}
          athleteName={athlete.name}
          // "Not Assessed" isn't one of this modal's own three options — it
          // represents "nothing has been decided yet", so default the
          // starting point to the cautious middle option rather than
          // assuming either extreme.
          currentClearance={clearanceStatus === "Not Assessed" ? "Conditional" : clearanceStatus}
          currentFitnessScore={athlete.fitnessScore}
          coachName="Head Coach"
          onUpdated={fetchAthlete}
        />
      )}

      {/* Add Goal Modal */}
      {isGoalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-border/80 bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-500">
                  <Target size={16} />
                </div>
                <h3 className="text-sm font-bold text-foreground">Add goal</h3>
              </div>
              <button type="button" onClick={() => setIsGoalModalOpen(false)} className="rounded-lg p-1 text-muted-foreground hover:bg-muted/40">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateGoal} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-mono text-[11px] uppercase text-muted-foreground mb-1">Goal title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sub-32s sprint circuit"
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  className="w-full rounded-xl border border-border/80 bg-muted/20 px-3.5 py-2 text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[11px] uppercase text-muted-foreground mb-1">Category</label>
                  <select
                    value={goalCategory}
                    onChange={(e) => setGoalCategory(e.target.value)}
                    className="w-full rounded-xl border border-border/80 bg-muted/20 px-3 py-2 text-foreground focus:outline-none"
                  >
                    <option value="Tactical">Tactical</option>
                    <option value="Conditioning">Conditioning</option>
                    <option value="Technical">Technical</option>
                    <option value="Mental/Rehab">Mental / Rehab</option>
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[11px] uppercase text-muted-foreground mb-1">Target date</label>
                  <input
                    type="date"
                    value={goalTargetDate}
                    onChange={(e) => setGoalTargetDate(e.target.value)}
                    className="w-full rounded-xl border border-border/80 bg-muted/20 px-3 py-2 text-foreground focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono text-[11px] uppercase text-muted-foreground mb-1">Notes</label>
                <textarea
                  rows={2}
                  placeholder="Key guidelines or context..."
                  value={goalNotes}
                  onChange={(e) => setGoalNotes(e.target.value)}
                  className="w-full rounded-xl border border-border/80 bg-muted/20 p-2.5 text-foreground focus:outline-none"
                />
              </div>

              <div className="mt-5 flex justify-end gap-2 pt-2 border-t border-border/40">
                <Button type="button" variant="outline" size="sm" onClick={() => setIsGoalModalOpen(false)} disabled={isSavingGoal}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={isSavingGoal || !goalTitle.trim()}>
                  {isSavingGoal ? <Loader2 size={13} className="animate-spin" /> : "Save goal"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Award Achievement Modal */}
      {isAchievementModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-border/80 bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500">
                  <Award size={16} />
                </div>
                <h3 className="text-sm font-bold text-foreground">Award badge</h3>
              </div>
              <button type="button" onClick={() => setIsAchievementModalOpen(false)} className="rounded-lg p-1 text-muted-foreground hover:bg-muted/40">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateAchievement} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-mono text-[11px] uppercase text-muted-foreground mb-1">Badge title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 100% attendance this month"
                  value={achieveTitle}
                  onChange={(e) => setAchieveTitle(e.target.value)}
                  className="w-full rounded-xl border border-border/80 bg-muted/20 px-3.5 py-2 text-foreground focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[11px] uppercase text-muted-foreground mb-1">Category</label>
                <select
                  value={achieveCategory}
                  onChange={(e) => setAchieveCategory(e.target.value as any)}
                  className="w-full rounded-xl border border-border/80 bg-muted/20 px-3 py-2 text-foreground focus:outline-none"
                >
                  <option value="Milestone">Milestone</option>
                  <option value="Speed">Speed & acceleration</option>
                  <option value="Endurance">Endurance & stamina</option>
                  <option value="Matchday">Matchday performance</option>
                  <option value="Discipline">Discipline & leadership</option>
                </select>
              </div>

              <div>
                <label className="block font-mono text-[11px] uppercase text-muted-foreground mb-1">Reason</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Why does this athlete deserve this badge?"
                  value={achieveDesc}
                  onChange={(e) => setAchieveDesc(e.target.value)}
                  className="w-full rounded-xl border border-border/80 bg-muted/20 p-2.5 text-foreground focus:outline-none"
                />
              </div>

              <div className="mt-5 flex justify-end gap-2 pt-2 border-t border-border/40">
                <Button type="button" variant="outline" size="sm" onClick={() => setIsAchievementModalOpen(false)} disabled={isSavingAchievement}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={isSavingAchievement || !achieveTitle.trim()}>
                  {isSavingAchievement ? <Loader2 size={13} className="animate-spin" /> : "Award badge"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PageContainer>
  );
}