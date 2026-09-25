import { useEffect, useState } from "react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";

import {
  Activity,
  Trophy,
  Target,
  HeartPulse,
  Clock,
  Dumbbell,
  type LucideIcon,
} from "lucide-react";

import { auth } from "@/services/firebase/firebase";
import { getTrainingSessions } from "@/services/firebase/training";
import type { TrainingSession } from "@/services/firebase/training";
import { getLatestPerformanceTest } from "@/services/firebase/performance";
import { getTodayRecovery } from "@/services/firebase/recovery";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/services/firebase/firebase";
import { getAthleteMatches } from "@/services/firebase/profile";

interface PerformanceStats {
  fitness: number | null;
  goals: number | null;
  recovery: number | null;
  trainingHours: number;
  sessions: number;
  matches: number;
}

interface StatTile {
  title: string;
  value: string;
  subtitle: string;
  icon: LucideIcon;
}

export default function PerformanceSummaryCard() {
  const [stats, setStats] = useState<PerformanceStats>({
    fitness: null,
    goals: null,
    recovery: null,
    trainingHours: 0,
    sessions: 0,
    matches: 0,
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadPerformanceSummary = async () => {
      const user = auth.currentUser;

      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const [
          trainingSessions,
          latestPerformance,
          todayRecovery,
          goalsSnapshot,
          matches,
        ] = await Promise.all([
          getTrainingSessions(user.uid),
          getLatestPerformanceTest(user.uid),
          getTodayRecovery(user.uid),
          getDocs(collection(db, "users", user.uid, "goals")),
          getAthleteMatches(user.uid),
        ]);

        let fitness: number | null = null;

        if (latestPerformance) {
          const average =
            (latestPerformance.sprintSpeed +
              latestPerformance.strength +
              latestPerformance.stamina +
              latestPerformance.agility +
              latestPerformance.accuracy +
              latestPerformance.endurance) /
            6;

          fitness = Math.round(average);
        }

        const recovery = todayRecovery ? todayRecovery.recoveryScore : null;
        const goals = goalsSnapshot.size;

        const completedSessions = trainingSessions.filter(
          (session: TrainingSession) => session.status === "Completed"
        );

        const totalMinutes = completedSessions.reduce((total, session) => {
          const match = session.duration.match(/\d+/);
          if (!match) return total;
          return total + Number(match[0]);
        }, 0);

        const totalHours = totalMinutes / 60;

        setStats({
          fitness,
          goals,
          recovery,
          trainingHours: Number(totalHours.toFixed(1)),
          sessions: completedSessions.length,
          matches: matches.length,
        });
      } catch (error) {
        console.error("Failed to load performance summary:", error);
      } finally {
        setLoading(false);
      }
    };

    loadPerformanceSummary();
  }, []);

  const statsData: StatTile[] = [
    {
      title: "Fitness",
      value: loading ? "–" : stats.fitness !== null ? `${stats.fitness}%` : "–",
      subtitle: stats.fitness !== null ? "Latest performance rating" : "No performance data yet",
      icon: Activity,
    },
    {
      title: "Matches",
      value: loading ? "–" : String(stats.matches),
      subtitle: stats.matches === 0 ? "No matches recorded" : "Matches played",
      icon: Trophy,
    },
    {
      title: "Goals",
      value: loading ? "–" : String(stats.goals ?? 0),
      subtitle: "Total goals set",
      icon: Target,
    },
    {
      title: "Recovery",
      value: loading ? "–" : stats.recovery !== null ? `${stats.recovery}%` : "–",
      subtitle: stats.recovery !== null ? "Today's recovery" : "No recovery data today",
      icon: HeartPulse,
    },
    {
      title: "Training",
      value: loading ? "–" : `${stats.trainingHours}h`,
      subtitle: "Completed training time",
      icon: Clock,
    },
    {
      title: "Sessions",
      value: loading ? "–" : String(stats.sessions),
      subtitle: "Completed training sessions",
      icon: Dumbbell,
    },
  ];

  return (
    <DashboardCard accent="emerald">
      <SectionHeading
        title="Performance summary"
        subtitle="Your overall numbers at a glance"
      />

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {statsData.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="border border-border bg-muted/30 p-4">
              <div className="flex h-9 w-9 items-center justify-center border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]">
                <Icon size={18} />
              </div>

              <p className="mt-3 text-sm text-muted-foreground">{item.title}</p>
              <h3 className="mt-1 text-2xl font-black tabular-nums text-foreground">
                {item.value}
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">{item.subtitle}</p>
            </div>
          );
        })}
      </div>
    </DashboardCard>
  );
}