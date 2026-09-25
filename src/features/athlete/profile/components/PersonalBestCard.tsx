import { useEffect, useState } from "react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import StatBar from "@/components/ui/StatBar";

import { Gauge } from "lucide-react";

import { auth } from "@/services/firebase/firebase";
import { getLatestPerformanceTest } from "@/services/firebase/performance";
import type { PerformanceTest } from "@/services/firebase/performance";

interface PersonalBest {
  title: string;
  value: number;
}

export default function PersonalBestCard() {
  const [performance, setPerformance] = useState<PerformanceTest | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadPerformance = async () => {
      const user = auth.currentUser;

      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const data = await getLatestPerformanceTest(user.uid);
        setPerformance(data);
      } catch (error) {
        console.error("Failed to load personal bests:", error);
      } finally {
        setLoading(false);
      }
    };

    loadPerformance();
  }, []);

  const personalBests: PersonalBest[] = performance
    ? [
        { title: "Sprint speed", value: performance.sprintSpeed },
        { title: "Strength", value: performance.strength },
        { title: "Agility", value: performance.agility },
        { title: "Endurance", value: performance.endurance },
        { title: "Stamina", value: performance.stamina },
        { title: "Accuracy", value: performance.accuracy },
      ]
    : [];

  return (
    <DashboardCard accent="emerald">
      <SectionHeading
        title="Personal bests"
        subtitle="Your latest performance test"
        action={
          <div className="flex h-10 w-10 items-center justify-center border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]">
            <Gauge size={18} />
          </div>
        }
      />

      <div className="mt-6 space-y-5">
        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <p className="animate-pulse text-sm text-muted-foreground">
              Loading your results...
            </p>
          </div>
        ) : !performance ? (
          <div className="flex h-48 flex-col items-center justify-center border border-dashed border-border text-center">
            <Gauge size={28} className="text-muted-foreground" />
            <p className="mt-3 text-base font-bold text-foreground">
              No performance test yet
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Your results will appear here once a test is recorded.
            </p>
          </div>
        ) : (
          personalBests.map((item) => {
            // Clamp once and use the clamped number everywhere — the label
            // and the bar must always agree, even if a stored value is
            // ever outside the expected 0-100 range.
            const value = Math.max(0, Math.min(item.value, 100));

            return (
              <div key={item.title}>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-foreground">{item.title}</span>
                  <span className="text-sm font-black tabular-nums text-foreground">
                    {value}%
                  </span>
                </div>

                <StatBar percent={value} />
              </div>
            );
          })
        )}
      </div>
    </DashboardCard>
  );
}