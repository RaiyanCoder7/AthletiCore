import { useEffect, useState } from "react";
import {
  Moon,
  Droplets,
  BatteryMedium,
  HeartPulse,
  CheckCircle2,
  Loader2,
} from "lucide-react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import Button from "@/components/ui/Button";

import { auth } from "@/services/firebase/firebase";
import { addRecoveryEntry, getTodayRecovery } from "@/services/firebase/recovery";

export default function RecoveryAnalysisCard() {
  const [sleepQuality, setSleepQuality] = useState(70);
  const [hydration, setHydration] = useState(70);
  const [energyLevel, setEnergyLevel] = useState(70);
  const [muscleRecovery, setMuscleRecovery] = useState(70);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const recoveryScore = Math.round((sleepQuality + hydration + energyLevel + muscleRecovery) / 4);

  useEffect(() => {
    const loadTodayRecovery = async () => {
      const user = auth.currentUser;

      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const recovery = await getTodayRecovery(user.uid);

        if (recovery) {
          setSleepQuality(recovery.sleepQuality);
          setHydration(recovery.hydration);
          setEnergyLevel(recovery.energyLevel);
          setMuscleRecovery(recovery.muscleRecovery);
          setSaved(true);
        }
      } catch (err) {
        console.error("Failed to load recovery data:", err);
        setError("Unable to load today's recovery data.");
      } finally {
        setLoading(false);
      }
    };

    loadTodayRecovery();
  }, []);

  const handleSave = async () => {
    const user = auth.currentUser;

    if (!user) {
      setError("You must be logged in to save recovery data.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSaved(false);

      const today = new Date();
      const date = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0"),
      ].join("-");

      await addRecoveryEntry(user.uid, {
        date,
        sleepQuality,
        hydration,
        energyLevel,
        muscleRecovery,
        recoveryScore,
      });

      setSaved(true);
    } catch (err) {
      console.error("Failed to save recovery data:", err);
      setError("Unable to save recovery data. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const getRecoveryLabel = () => {
    if (recoveryScore >= 80) return "Well recovered";
    if (recoveryScore >= 60) return "Good recovery";
    if (recoveryScore >= 40) return "Some fatigue";
    return "Needs rest";
  };

  const ringSize = 132;
  const strokeWidth = 8;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (recoveryScore / 100) * circumference;

  if (loading) {
    return (
      <DashboardCard accent="emerald" hover={false}>
        <SectionHeading title="Recovery check-in" subtitle="Log how you're feeling today" />
        <div className="mt-8 flex h-64 items-center justify-center">
          <p className="animate-pulse text-sm text-muted-foreground">Loading...</p>
        </div>
      </DashboardCard>
    );
  }

  return (
    <DashboardCard accent="emerald" hover={false}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <SectionHeading title="Recovery check-in" subtitle="Log how you're feeling today" />

        {saved && (
          <div className="inline-flex items-center gap-1.5 self-start border border-[#22C55E]/30 bg-[#22C55E]/10 px-2.5 py-1 text-sm font-bold text-[#22C55E] sm:self-auto">
            <CheckCircle2 size={13} />
            <span>Saved for today</span>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-4 border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-400">
          {error}
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_280px]">
        {/* Sliders */}
        <div className="space-y-3">
          <RecoveryMetric icon={<Moon size={16} />} label="Sleep quality" value={sleepQuality} onChange={setSleepQuality} />
          <RecoveryMetric icon={<Droplets size={16} />} label="Hydration" value={hydration} onChange={setHydration} />
          <RecoveryMetric icon={<BatteryMedium size={16} />} label="Energy level" value={energyLevel} onChange={setEnergyLevel} />
          <RecoveryMetric icon={<HeartPulse size={16} />} label="Muscle recovery" value={muscleRecovery} onChange={setMuscleRecovery} />

          <div className="pt-2">
            <Button variant="primary" size="md" onClick={handleSave} disabled={saving} className="w-full">
              {saving ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Saving...</span>
                </>
              ) : saved ? (
                <>
                  <CheckCircle2 size={16} />
                  <span>Update</span>
                </>
              ) : (
                <span>Save</span>
              )}
            </Button>
          </div>
        </div>

        {/* Readiness gauge */}
        <div className="flex flex-col items-center justify-center border border-border bg-muted/20 p-6 text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Readiness</p>

          <div className="relative mt-4 flex items-center justify-center">
            <svg width={ringSize} height={ringSize} viewBox={`0 0 ${ringSize} ${ringSize}`} className="-rotate-90 shrink-0" aria-hidden="true">
              <circle cx={ringSize / 2} cy={ringSize / 2} r={radius} fill="none" stroke="currentColor" strokeWidth={strokeWidth} className="text-border" />
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke="#22C55E"
                strokeWidth={strokeWidth}
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                strokeLinecap="butt"
                className="transition-[stroke-dashoffset] duration-500 ease-out"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-3xl font-black tabular-nums text-foreground">{recoveryScore}</span>
              <span className="text-xs uppercase tracking-wider text-muted-foreground">/ 100</span>
            </div>
          </div>

          <p className="mt-4 text-sm font-bold text-[#22C55E]">{getRecoveryLabel()}</p>

          <p className="mt-1 max-w-50 text-xs leading-relaxed text-muted-foreground">
            Based on sleep, hydration, energy and muscle recovery.
          </p>
        </div>
      </div>
    </DashboardCard>
  );
}

type RecoveryMetricProps = {
  icon: React.ReactNode;
  label: string;
  value: number;
  onChange: (value: number) => void;
};

function RecoveryMetric({ icon, label, value, onChange }: RecoveryMetricProps) {
  return (
    <div className="border border-border bg-muted/20 p-3">
      <div className="mb-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]">
            {icon}
          </div>
          <span className="text-sm font-bold text-foreground">{label}</span>
        </div>

        <span className="border border-border bg-card px-2 py-0.5 text-sm font-bold tabular-nums text-foreground">
          {value}%
        </span>
      </div>

      <div className="flex items-center py-1">
        <input
          type="range"
          min="0"
          max="100"
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="h-1.5 w-full cursor-pointer appearance-none bg-border accent-[#22C55E]"
        />
      </div>
    </div>
  );
}