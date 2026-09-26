import { useEffect, useState } from "react";
import { Activity, Dumbbell, HeartPulse, TrendingUp } from "lucide-react";

import { auth } from "@/services/firebase/firebase";
import { getTrainingSessions } from "@/services/firebase/training";
import { getLatestPerformanceTest } from "@/services/firebase/performance";
import { getTodayRecovery } from "@/services/firebase/recovery";

import type { AnalyticsRange } from "../AnalyticsPage";

interface AnalyticsStatsGridProps {
  range: AnalyticsRange;
}

interface Tile {
  label: string;
  value: string;
  caption: string;
  percent: number | null;
  icon: typeof TrendingUp;
}

export default function AnalyticsStatsGrid({ range }: AnalyticsStatsGridProps) {
  const [overallRating, setOverallRating] = useState<number | null>(null);
  const [trainingLoad, setTrainingLoad] = useState<number | null>(null);
  const [recovery, setRecovery] = useState<number | null>(null);
  const [sessions, setSessions] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadAnalyticsStats = async () => {
      const user = auth.currentUser;

      if (!user) {
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        const trainingSessions = await getTrainingSessions(user.uid);

        let latestPerformance = null;
        try {
          latestPerformance = await getLatestPerformanceTest(user.uid);
        } catch (error) {
          console.error("Failed to load performance data:", error);
        }

        let todayRecovery = null;
        try {
          todayRecovery = await getTodayRecovery(user.uid);
        } catch (error) {
          console.error("Failed to load recovery data:", error);
        }

        if (latestPerformance) {
          const average =
            (latestPerformance.sprintSpeed +
              latestPerformance.strength +
              latestPerformance.stamina +
              latestPerformance.agility +
              latestPerformance.accuracy +
              latestPerformance.endurance) /
            6;
          setOverallRating(Math.round(average));
        } else {
          setOverallRating(null);
        }

        setRecovery(todayRecovery ? todayRecovery.recoveryScore : null);

        const today = new Date();
        today.setHours(23, 59, 59, 999);

        const startDate = new Date(today);
        if (range === "7D") startDate.setDate(today.getDate() - 6);
        if (range === "30D") startDate.setDate(today.getDate() - 29);
        if (range === "SEASON") {
          startDate.setMonth(0);
          startDate.setDate(1);
        }
        startDate.setHours(0, 0, 0, 0);

        const completedSessions = trainingSessions.filter((session) => {
          if (session.status !== "Completed") return false;
          const sessionDate = new Date(`${session.date}T00:00:00`);
          return sessionDate >= startDate && sessionDate <= today;
        });

        setSessions(completedSessions.length);

        const totalMinutes = completedSessions.reduce((total, session) => {
          const match = session.duration.match(/\d+/);
          if (!match) return total;
          return total + Number(match[0]);
        }, 0);

        // NOTE: these targets (300 / 1200 / 5000 minutes) are separate from
        // the targets used in TrainingLoadChart.tsx, which uses a different
        // baseline per day. The two "training load" numbers on this page
        // can disagree because of that — see the flag raised alongside this
        // change for how to align them.
        let calculatedTrainingLoad = 0;
        if (range === "7D") {
          calculatedTrainingLoad = Math.min(Math.round((totalMinutes / 300) * 100), 100);
        }
        if (range === "30D") {
          calculatedTrainingLoad = Math.min(Math.round((totalMinutes / 1200) * 100), 100);
        }
        if (range === "SEASON") {
          calculatedTrainingLoad = Math.min(Math.round((totalMinutes / 5000) * 100), 100);
        }

        setTrainingLoad(calculatedTrainingLoad);
      } catch (error) {
        console.error("Failed to load analytics stats:", error);
      } finally {
        setLoading(false);
      }
    };

    loadAnalyticsStats();
  }, [range]);

  const rangeCaption =
    range === "7D" ? "Last 7 days" : range === "30D" ? "Last 30 days" : "This season";

  const dash = "–";

  const tiles: Tile[] = [
    {
      label: "Overall rating",
      value: loading ? dash : overallRating !== null ? String(overallRating) : dash,
      caption: overallRating !== null ? "Latest performance test" : "No performance test yet",
      percent: overallRating,
      icon: TrendingUp,
    },
    {
      label: "Training load",
      value: loading ? dash : trainingLoad !== null ? `${trainingLoad}%` : dash,
      caption: rangeCaption,
      percent: trainingLoad,
      icon: Dumbbell,
    },
    {
      label: "Recovery",
      value: loading ? dash : recovery !== null ? `${recovery}%` : dash,
      caption: recovery !== null ? "Today's recovery" : "Not logged today",
      percent: recovery,
      icon: HeartPulse,
    },
    {
      label: "Sessions completed",
      value: loading ? dash : sessions !== null ? String(sessions) : "0",
      caption: rangeCaption,
      percent: null,
      icon: Activity,
    },
  ];

  return (
    <section className="grid grid-cols-2 gap-px border border-l-4 border-border border-l-[#22C55E] bg-border lg:grid-cols-4">
      {tiles.map((tile) => {
        const Icon = tile.icon;
        return (
          <div key={tile.label} className="relative bg-card px-5 pb-7 pt-5 sm:px-6">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {tile.label}
              </p>
              <Icon size={16} className="text-[#22C55E]" />
            </div>

            <p
              className={`mt-3 text-4xl font-black italic leading-none tabular-nums text-foreground sm:text-5xl ${
                loading ? "animate-pulse text-muted-foreground" : ""
              }`}
            >
              {tile.value}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">{tile.caption}</p>

            {tile.percent !== null && (
              <div className="absolute inset-x-0 bottom-0 h-1 bg-foreground/10">
                <div
                  className="h-full bg-[#22C55E] transition-[width] duration-500"
                  style={{ width: `${tile.percent}%` }}
                />
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}