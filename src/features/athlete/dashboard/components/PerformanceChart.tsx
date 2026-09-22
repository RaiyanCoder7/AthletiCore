import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TrendingDown, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import { auth } from "@/services/firebase/firebase";
import { getTrainingSessions } from "@/services/firebase/training";
import type { TrainingSession } from "@/services/firebase/training";

const GREEN = "#22C55E";

interface PerformanceData {
  day: string;
  score: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}

function CustomChartTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="border border-border bg-card px-3 py-2 shadow-lg">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm font-bold text-foreground">
        {payload[0].value}%{" "}
        <span className="text-xs font-normal text-muted-foreground">completed</span>
      </p>
    </div>
  );
}

export default function PerformanceChart() {
  const [data, setData] = useState<PerformanceData[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasSessions, setHasSessions] = useState(false);

  useEffect(() => {
    const loadPerformance = async () => {
      const user = auth.currentUser;

      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const sessions = await getTrainingSessions(user.uid);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const performanceData: PerformanceData[] = [];
        let anySessions = false;

        for (let i = 6; i >= 0; i--) {
          const date = new Date(today);
          date.setDate(today.getDate() - i);

          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, "0");
          const dayNumber = String(date.getDate()).padStart(2, "0");
          const dateString = `${year}-${month}-${dayNumber}`;

          const daySessions = sessions.filter(
            (session: TrainingSession) =>
              session.date === dateString && session.status !== "Rest"
          );

          if (daySessions.length > 0) anySessions = true;

          const completedSessions = daySessions.filter(
            (session) => session.status === "Completed"
          );

          const score =
            daySessions.length > 0
              ? Math.round((completedSessions.length / daySessions.length) * 100)
              : 0;

          performanceData.push({
            day: date.toLocaleDateString("en-US", { weekday: "short" }),
            score,
          });
        }

        setData(performanceData);
        setHasSessions(anySessions);
      } catch (error) {
        console.error("Failed to load performance data:", error);
      } finally {
        setLoading(false);
      }
    };

    loadPerformance();
  }, []);

  const todayScore = data[data.length - 1]?.score ?? 0;
  const previousScore = data[data.length - 2]?.score ?? 0;

  const change =
    previousScore > 0
      ? Math.round(((todayScore - previousScore) / previousScore) * 100)
      : todayScore > 0
      ? 100
      : 0;

  const isPositive = change >= 0;

  return (
    <DashboardCard accent="emerald" hover={false}>
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <SectionHeading
          title="Weekly performance"
          subtitle="Sessions completed over the last 7 days"
        />

        {!loading && hasSessions && (
          <div
            className={`inline-flex items-center gap-1.5 self-start border px-2.5 py-1 text-sm font-bold sm:self-auto ${
              isPositive
                ? "border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:border-[#22C55E]/50 dark:text-[#22C55E]"
                : "border-destructive/30 bg-destructive/10 text-destructive"
            }`}
          >
            {isPositive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
            <span>
              {isPositive ? "+" : ""}
              {change}% vs yesterday
            </span>
          </div>
        )}
      </div>

      <div className="h-64 w-full">
        {loading ? (
          <div className="flex h-full items-center justify-center">
            <p className="animate-pulse text-sm text-muted-foreground">
              Loading your progress...
            </p>
          </div>
        ) : !hasSessions ? (
          <div className="flex h-full flex-col items-center justify-center border border-dashed border-border p-6 text-center">
            <p className="text-base font-bold text-foreground">
              No sessions in the last 7 days
            </p>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">
              Your progress chart appears here once you have logged training.
            </p>
            <Link
              to="/training"
              className="mt-5 inline-flex bg-[#22C55E] px-5 py-2.5 text-sm font-bold text-black transition-colors hover:bg-[#4ADE80]"
            >
              Log a session
            </Link>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id="performance-gradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={GREEN} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={GREEN} stopOpacity={0} />
                </linearGradient>
              </defs>

              <CartesianGrid
                stroke="currentColor"
                strokeOpacity={0.08}
                strokeDasharray="4 4"
                vertical={false}
              />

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

              <Tooltip
                content={<CustomChartTooltip />}
                cursor={{
                  stroke: "currentColor",
                  strokeOpacity: 0.15,
                  strokeWidth: 1,
                  strokeDasharray: "3 3",
                }}
              />

              <Area
                type="monotone"
                dataKey="score"
                stroke={GREEN}
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#performance-gradient)"
                activeDot={{
                  r: 5,
                  fill: GREEN,
                  stroke: "var(--color-card, #ffffff)",
                  strokeWidth: 2,
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </DashboardCard>
  );
}