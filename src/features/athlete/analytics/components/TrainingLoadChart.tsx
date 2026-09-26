import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Dumbbell, Flame } from "lucide-react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import { auth } from "@/services/firebase/firebase";
import { getTrainingSessions } from "@/services/firebase/training";
import type { TrainingSession } from "@/services/firebase/training";
import type { AnalyticsRange } from "../AnalyticsPage";

const GREEN = "#22C55E";

interface TrainingLoadChartProps {
  range: AnalyticsRange;
}

interface TrainingLoadData {
  day: string;
  load: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}

function CustomChartTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="border border-border bg-card px-3.5 py-2.5 shadow-lg">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="mt-1 flex items-center gap-2">
        <span className="h-2 w-2 bg-[#22C55E]" />
        <p className="text-sm font-bold text-foreground">
          {payload[0].value}% <span className="text-xs font-normal text-muted-foreground">load</span>
        </p>
      </div>
    </div>
  );
}

export default function TrainingLoadChart({ range }: TrainingLoadChartProps) {
  const [data, setData] = useState<TrainingLoadData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadTrainingData = async () => {
      const user = auth.currentUser;

      if (!user) {
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        const sessions = await getTrainingSessions(user.uid);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const startDate = new Date(today);
        let numberOfDays = 7;

        if (range === "7D") {
          startDate.setDate(today.getDate() - 6);
          numberOfDays = 7;
        } else if (range === "30D") {
          startDate.setDate(today.getDate() - 29);
          numberOfDays = 30;
        } else if (range === "SEASON") {
          startDate.setMonth(0);
          startDate.setDate(1);
          numberOfDays =
            Math.floor((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        }

        const trainingLoadData: TrainingLoadData[] = [];

        if (range === "SEASON") {
          const weeklyData: Record<string, number> = {};

          sessions.forEach((session: TrainingSession) => {
            if (session.status !== "Completed") return;

            const sessionDate = new Date(`${session.date}T00:00:00`);
            if (sessionDate < startDate || sessionDate > today) return;

            const day = sessionDate.getDay();
            const difference = day === 0 ? 6 : day - 1;

            const weekStart = new Date(sessionDate);
            weekStart.setDate(sessionDate.getDate() - difference);

            const weekKey = [
              weekStart.getFullYear(),
              String(weekStart.getMonth() + 1).padStart(2, "0"),
              String(weekStart.getDate()).padStart(2, "0"),
            ].join("-");

            const match = session.duration.match(/\d+/);
            if (!match) return;

            weeklyData[weekKey] = (weeklyData[weekKey] || 0) + Number(match[0]);
          });

          // NOTE: this uses 300 minutes/week = 100%. The day-by-day branch
          // below uses 60 minutes/day = 100% (≈420 min/week if hit every
          // day) — a different baseline. See the flag raised alongside this
          // restyle: these should be reconciled with AnalyticsStatsGrid's
          // own 300/1200/5000-minute targets so "training load" means the
          // same thing everywhere it's shown.
          Object.entries(weeklyData)
            .sort(([a], [b]) => a.localeCompare(b))
            .forEach(([week, minutes]) => {
              trainingLoadData.push({
                day: new Date(`${week}T00:00:00`).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                }),
                load: Math.min(Math.round((minutes / 300) * 100), 100),
              });
            });
        } else {
          for (let i = 0; i < numberOfDays; i++) {
            const date = new Date(startDate);
            date.setDate(startDate.getDate() + i);

            const dateString = [
              date.getFullYear(),
              String(date.getMonth() + 1).padStart(2, "0"),
              String(date.getDate()).padStart(2, "0"),
            ].join("-");

            const daySessions = sessions.filter(
              (session: TrainingSession) =>
                session.date === dateString && session.status === "Completed"
            );

            const totalMinutes = daySessions.reduce((total, session) => {
              const match = session.duration.match(/\d+/);
              if (!match) return total;
              return total + Number(match[0]);
            }, 0);

            // See NOTE above: 60 min/day = 100% here, a different baseline
            // than the season branch and the stats grid.
            const load = Math.min(Math.round((totalMinutes / 60) * 100), 100);

            trainingLoadData.push({
              day:
                range === "7D"
                  ? date.toLocaleDateString("en-US", { weekday: "short" })
                  : date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
              load,
            });
          }
        }

        setData(trainingLoadData);
      } catch (error) {
        console.error("Failed to load training load:", error);
        setData([]);
      } finally {
        setLoading(false);
      }
    };

    loadTrainingData();
  }, [range]);

  const rangeLabel = range === "7D" ? "last 7 days" : range === "30D" ? "last 30 days" : "this season";

  const peakLoad = data.length > 0 ? Math.max(...data.map((item) => item.load)) : 0;

  return (
    <DashboardCard accent="emerald" hover={false}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <SectionHeading title="Training load" subtitle={`How hard you trained, ${rangeLabel}`} />

        {!loading && data.length > 0 && (
          <div className="mb-4 inline-flex items-center gap-1.5 self-start border border-[#22C55E]/30 bg-[#22C55E]/10 px-3 py-1 text-sm font-bold text-[#22C55E] sm:mb-0 sm:self-auto">
            <Flame size={14} />
            <span>
              Peak day <strong className="text-foreground">{peakLoad}%</strong>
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
            <Dumbbell size={22} className="text-muted-foreground" />
            <p className="mt-3 text-base font-bold text-foreground">No training logged yet</p>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">
              Complete a session and it will show up here.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="currentColor" strokeOpacity={0.08} strokeDasharray="4 4" vertical={false} />

              <XAxis
                dataKey="day"
                stroke="currentColor"
                opacity={0.6}
                tick={{ fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                dy={6}
              />

              <YAxis
                domain={[0, 100]}
                stroke="currentColor"
                opacity={0.6}
                tick={{ fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(val) => `${val}%`}
                ticks={[0, 25, 50, 75, 100]}
              />

              <Tooltip content={<CustomChartTooltip />} cursor={{ fill: "currentColor", opacity: 0.06 }} />

              <Bar
                dataKey="load"
                fill={GREEN}
                radius={[0, 0, 0, 0]}
                maxBarSize={range === "7D" ? 38 : range === "30D" ? 18 : 12}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </DashboardCard>
  );
}