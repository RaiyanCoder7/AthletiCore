import { useEffect, useState } from "react";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { Compass, Sparkles } from "lucide-react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import { auth } from "@/services/firebase/firebase";
import { getLatestPerformanceTest } from "@/services/firebase/performance";

const GREEN = "#22C55E";

interface SkillData {
  name: string;
  value: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number; payload: SkillData }>;
}

function CustomRadarTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0];

  return (
    <div className="border border-border bg-card px-3.5 py-2 shadow-lg">
      <p className="text-xs text-muted-foreground">{item.payload.name}</p>
      <div className="mt-0.5 flex items-center gap-1.5">
        <span className="h-2 w-2 bg-[#22C55E]" />
        <p className="text-sm font-bold text-foreground">{item.value}%</p>
      </div>
    </div>
  );
}

export default function SkillDistributionChart() {
  const [data, setData] = useState<SkillData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSkillDistribution = async () => {
      const user = auth.currentUser;

      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const performance = await getLatestPerformanceTest(user.uid);

        if (!performance) {
          setData([]);
          return;
        }

        setData([
          { name: "Speed", value: performance.sprintSpeed },
          { name: "Strength", value: performance.strength },
          { name: "Stamina", value: performance.stamina },
          { name: "Agility", value: performance.agility },
          { name: "Accuracy", value: performance.accuracy },
          { name: "Endurance", value: performance.endurance },
        ]);
      } catch (error) {
        console.error("Failed to load skill distribution:", error);
      } finally {
        setLoading(false);
      }
    };

    loadSkillDistribution();
  }, []);

  const topSkill = data.length > 0 ? [...data].sort((a, b) => b.value - a.value)[0] : null;

  return (
    <DashboardCard accent="emerald" hover={false}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <SectionHeading title="Skill breakdown" subtitle="Your physical attributes" />

        {!loading && topSkill && (
          <div className="mb-4 inline-flex items-center gap-1.5 self-start border border-[#22C55E]/30 bg-[#22C55E]/10 px-3 py-1 text-sm font-bold text-[#22C55E] sm:mb-0 sm:self-auto">
            <Sparkles size={13} />
            <span>
              Strongest:{" "}
              <strong className="text-foreground">
                {topSkill.name} ({topSkill.value}%)
              </strong>
            </span>
          </div>
        )}
      </div>

      <div className="mt-4 h-80 w-full">
        {loading ? (
          <div className="flex h-full items-center justify-center">
            <p className="animate-pulse text-sm text-muted-foreground">Loading...</p>
          </div>
        ) : data.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center border border-dashed border-border p-6 text-center">
            <Compass size={22} className="text-muted-foreground" />
            <p className="mt-3 text-base font-bold text-foreground">No performance test yet</p>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">
              Complete a performance test to see this chart.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={data} cx="50%" cy="50%" outerRadius="72%" margin={{ top: 10, right: 20, bottom: 10, left: 20 }}>
              <PolarGrid stroke="currentColor" strokeOpacity={0.09} gridType="polygon" />

              <PolarAngleAxis
                dataKey="name"
                stroke="currentColor"
                tick={{ fill: "currentColor", fontSize: 12, fontWeight: 600, opacity: 0.85 }}
              />

              <PolarRadiusAxis
                angle={90}
                domain={[0, 100]}
                tick={{ fill: "currentColor", fontSize: 10, opacity: 0.5 }}
                axisLine={false}
                stroke="currentColor"
                strokeOpacity={0.1}
              />

              <Tooltip content={<CustomRadarTooltip />} />

              <Radar
                name="Rating"
                dataKey="value"
                stroke={GREEN}
                fill={GREEN}
                fillOpacity={0.22}
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: GREEN, stroke: "var(--color-card)", strokeWidth: 1.5 }}
              />
            </RadarChart>
          </ResponsiveContainer>
        )}
      </div>
    </DashboardCard>
  );
}