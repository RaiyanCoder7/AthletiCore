import { useEffect, useState } from "react";
import { Activity, Flame, Zap } from "lucide-react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import StatBar from "@/components/ui/StatBar";
import { auth } from "@/services/firebase/firebase";
import { getTrainingSessions } from "@/services/firebase/training";
import type { TrainingSession } from "@/services/firebase/training";

const TRAINING_TYPES = ["Strength", "Speed", "Recovery", "Agility", "Endurance"];

export default function TrainingIntensityCard() {
  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSessions = async () => {
      const user = auth.currentUser;

      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const data = await getTrainingSessions(user.uid);
        setSessions(data);
      } catch (error) {
        console.error("Failed to load training intensity:", error);
      } finally {
        setLoading(false);
      }
    };

    loadSessions();
  }, []);

  // BUG FIX: this used to count sessions of every status (upcoming, rest,
  // everything) even though the card is labeled "completed training
  // categories." Now it only counts sessions that were actually completed.
  const completedSessions = sessions.filter((session) => session.status === "Completed");
  const totalCompleted = completedSessions.length;

  const getPercentage = (type: string) => {
    if (totalCompleted === 0) return 0;
    const count = completedSessions.filter((session) => session.type === type).length;
    return Math.round((count / totalCompleted) * 100);
  };

  const mostCommonType = TRAINING_TYPES.reduce((current, type) =>
    getPercentage(type) > getPercentage(current) ? type : current
  , TRAINING_TYPES[0]);

  return (
    <DashboardCard accent="emerald" hover={false}>
      <SectionHeading
        title="Training intensity"
        subtitle="What you've completed, by type"
        action={
          <div className="border border-[#22C55E]/30 bg-[#22C55E]/10 p-2.5 text-[#22C55E]">
            <Flame size={18} />
          </div>
        }
      />

      <div className="mt-4 flex items-center justify-between border border-border bg-muted/20 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]">
            <Activity size={20} />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Most common
            </p>
            <p className="mt-0.5 text-lg font-black tracking-tight text-foreground">
              {loading ? "..." : totalCompleted === 0 ? "No sessions yet" : mostCommonType}
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 border border-[#22C55E]/30 bg-[#22C55E]/10 px-3 py-1 text-sm font-bold text-[#22C55E]">
          <Zap size={13} />
          <span>{loading ? "..." : totalCompleted === 0 ? "0%" : `${getPercentage(mostCommonType)}%`}</span>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {TRAINING_TYPES.map((type) => {
          const percentage = getPercentage(type);

          return (
            <div key={type} className="border border-border bg-muted/10 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-bold text-foreground">{type}</span>
                <span className="border border-border bg-card px-2 py-0.5 text-sm font-bold tabular-nums text-foreground">
                  {percentage}%
                </span>
              </div>

              <StatBar percent={percentage} />
            </div>
          );
        })}
      </div>
    </DashboardCard>
  );
}