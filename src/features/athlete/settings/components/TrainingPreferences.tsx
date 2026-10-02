import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Clock,
  Gauge,
  HeartPulse,
  Loader2,
  Save,
  Target,
  ShieldAlert,
} from "lucide-react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import Button from "@/components/ui/Button";

import { auth } from "@/services/firebase/firebase";
import { getUserProfile, updateUserProfile } from "@/services/firebase/users";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function TrainingPreferences() {
  const [role, setRole] = useState<"athlete" | "coach" | "manager">("athlete");

  const [trainingLevel, setTrainingLevel] = useState("Advanced");
  const [primaryGoal, setPrimaryGoal] = useState("Performance");
  const [trainingDays, setTrainingDays] = useState<string[]>(["Mon", "Wed", "Fri", "Sat"]);
  const [sessionDuration, setSessionDuration] = useState(90);
  const [recoveryTracking, setRecoveryTracking] = useState(true);

  // NOTE: this value is loaded from Firestore and saved back on submit, but
  // there is currently no input anywhere in this form that lets a coach
  // change it — it only round-trips silently. Flagged for you; once you
  // confirm the intended threshold options (e.g. Low/Moderate/High and
  // their percentages), add a <select> here the same way trainingLevel and
  // primaryGoal are handled below.
  const [fatigueAlertThreshold, setFatigueAlertThreshold] = useState("Moderate (65% Readiness)");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadPreferences = async () => {
      const user = auth.currentUser;
      if (!user) {
        if (isMounted) setLoading(false);
        return;
      }

      try {
        const profile = await getUserProfile(user.uid);
        if (!isMounted) return;

        if (profile) {
          const userRole = (profile.role?.toLowerCase() || "athlete") as "athlete" | "coach" | "manager";
          setRole(userRole);

          if (profile.trainingLevel) setTrainingLevel(profile.trainingLevel);
          else if (userRole === "coach") setTrainingLevel("High Press & Transition");

          if (profile.primaryGoal) setPrimaryGoal(profile.primaryGoal);
          else if (userRole === "coach") setPrimaryGoal("Tactical Periodization");

          if (Array.isArray(profile.trainingDays)) setTrainingDays(profile.trainingDays);
          if (profile.sessionDuration) setSessionDuration(profile.sessionDuration);
          if (typeof profile.recoveryTracking === "boolean") setRecoveryTracking(profile.recoveryTracking);
          if (profile.fatigueAlertThreshold) setFatigueAlertThreshold(String(profile.fatigueAlertThreshold));
        }
      } catch (err) {
        console.error("Failed to load training preferences:", err);
        if (isMounted) setError("Unable to load preferences.");
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadPreferences();
    return () => {
      isMounted = false;
    };
  }, []);

  const toggleTrainingDay = (day: string) => {
    setTrainingDays((currentDays) =>
      currentDays.includes(day) ? currentDays.filter((d) => d !== day) : [...currentDays, day]
    );
  };

  const handleSave = async () => {
    const user = auth.currentUser;
    if (!user) {
      setError("You must be logged in to save preferences.");
      return;
    }

    if (trainingDays.length === 0) {
      setError("Please select at least one day.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      await updateUserProfile(user.uid, {
        trainingLevel,
        primaryGoal,
        trainingDays,
        sessionDuration,
        recoveryTracking,
        ...(role === "coach"
          ? {
              fatigueAlertThreshold: Number.parseInt(
                fatigueAlertThreshold.match(/\d+/)?.[0] ?? fatigueAlertThreshold,
                10
              ),
            }
          : {}),
      });

      setMessage(role === "coach" ? "Training defaults saved." : "Training preferences saved.");
    } catch (err) {
      console.error("Failed to save preferences:", err);
      setError("Unable to save preferences. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const isCoach = role === "coach";

  if (loading) {
    return (
      <section>
        <SectionHeading
          title={isCoach ? "Team training defaults" : "Training preferences"}
          subtitle="Loading..."
        />
        <DashboardCard accent="emerald" className="mt-6">
          <div className="h-48 w-full animate-pulse bg-muted/20" />
        </DashboardCard>
      </section>
    );
  }

  return (
    <section>
      <SectionHeading
        title={isCoach ? "Team training defaults" : "Training preferences"}
        subtitle={isCoach ? "Set default session options for your team" : "Customize your training experience"}
      />

      <DashboardCard accent="emerald" className="mt-6">
        {error && (
          <div className="mb-5 flex items-start gap-3 border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-400">
            <AlertCircle className="mt-0.5 shrink-0" size={16} />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="mb-5 flex items-start gap-3 border border-[#22C55E]/30 bg-[#22C55E]/10 px-4 py-3 text-sm text-emerald-700 dark:text-[#22C55E]">
            <CheckCircle2 className="mt-0.5 shrink-0" size={16} />
            <span>{message}</span>
          </div>
        )}

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-muted-foreground">
              {isCoach ? "Coaching style" : "Training level"}
            </label>
            <div className="relative">
              <Gauge size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/70" />
              <select
                value={trainingLevel}
                onChange={(e) => setTrainingLevel(e.target.value)}
                className="w-full appearance-none border border-border bg-muted/20 py-3 pl-10 pr-10 text-sm text-foreground outline-none transition focus:border-[#22C55E] focus:ring-1 focus:ring-[#22C55E]"
              >
                {isCoach ? (
                  <>
                    <option value="High Press & Transition">High press and fast transition</option>
                    <option value="Positional Play & Possession">Positional play and possession</option>
                    <option value="Low Block & Direct Counter">Low block and direct counter</option>
                    <option value="Physical Conditioning & Attrition">Physical conditioning</option>
                  </>
                ) : (
                  <>
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                    <option value="Professional">Professional</option>
                  </>
                )}
              </select>
              <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/70" />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-muted-foreground">
              {isCoach ? "Weekly focus" : "Primary goal"}
            </label>
            <div className="relative">
              <Target size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/70" />
              <select
                value={primaryGoal}
                onChange={(e) => setPrimaryGoal(e.target.value)}
                className="w-full appearance-none border border-border bg-muted/20 py-3 pl-10 pr-10 text-sm text-foreground outline-none transition focus:border-[#22C55E] focus:ring-1 focus:ring-[#22C55E]"
              >
                {isCoach ? (
                  <>
                    <option value="Match Sharpness & Velocity">Match sharpness and speed</option>
                    <option value="Aerobic Base Foundation">Aerobic base</option>
                    <option value="Injury Prevention & Recovery">Injury prevention and recovery</option>
                    <option value="Set Piece & Spatial Organization">Set pieces and shape</option>
                  </>
                ) : (
                  <>
                    <option value="Performance">Performance</option>
                    <option value="Strength">Strength</option>
                    <option value="Speed">Speed</option>
                    <option value="Endurance">Endurance</option>
                    <option value="Recovery">Recovery</option>
                  </>
                )}
              </select>
              <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/70" />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="block text-sm font-semibold text-muted-foreground">
                {isCoach ? "Default team days" : "Training days"}
              </label>
              <span className="text-xs text-muted-foreground">
                {trainingDays.length} {trainingDays.length === 1 ? "day" : "days"}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {DAYS.map((day) => {
                const selected = trainingDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleTrainingDay(day)}
                    className={`px-3.5 py-2 text-xs font-bold ${
                      selected ? "bg-[#22C55E] text-black" : "border border-border bg-muted/20 text-muted-foreground hover:bg-muted/40"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-muted-foreground">
              {isCoach ? "Default session length" : "Preferred session length"}
            </label>
            <div className="relative">
              <Clock size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/70" />
              <select
                value={sessionDuration}
                onChange={(e) => setSessionDuration(Number(e.target.value))}
                className="w-full appearance-none border border-border bg-muted/20 py-3 pl-10 pr-10 text-sm text-foreground outline-none transition focus:border-[#22C55E] focus:ring-1 focus:ring-[#22C55E]"
              >
                <option value={45}>45 minutes</option>
                <option value={60}>60 minutes</option>
                <option value={90}>90 minutes</option>
                <option value={120}>120 minutes</option>
              </select>
              <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/70" />
            </div>
          </div>
        </div>

        <div className="mt-6 border border-border bg-muted/10 p-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3.5">
              <div className="shrink-0 border border-[#22C55E]/30 bg-[#22C55E]/10 p-2.5 text-[#22C55E]">
                {isCoach ? <ShieldAlert size={20} /> : <HeartPulse size={20} />}
              </div>

              <div className="min-w-0">
                <h3 className="text-base font-bold text-foreground">
                  {isCoach ? "Athlete readiness alerts" : "Recovery tracking"}
                </h3>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {isCoach
                    ? "Flag athletes on your dashboard when their readiness drops too low."
                    : "Use your readiness score to guide training load and avoid burnout."}
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={recoveryTracking}
              onClick={() => setRecoveryTracking((current) => !current)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                recoveryTracking ? "bg-[#22C55E]" : "bg-muted-foreground/30"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition ${
                  recoveryTracking ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>

        <div className="mt-6 flex justify-end border-t border-border pt-5">
          <Button variant="primary" size="sm" onClick={handleSave} disabled={saving}>
            {saving ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save size={16} />
                <span>Save</span>
              </>
            )}
          </Button>
        </div>
      </DashboardCard>
    </section>
  );
}