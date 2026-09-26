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
import { Activity, TrendingUp } from "lucide-react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import { auth } from "@/services/firebase/firebase";
import { getPerformanceTests } from "@/services/firebase/performance";
import type { AnalyticsRange } from "../AnalyticsPage";

const GREEN = "#22C55E";

interface PerformanceTrendChartProps {
  range: AnalyticsRange;
}

interface PerformanceData {
  date: string;
  timestamp: number;
  performance: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number; payload: PerformanceData }>;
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
          {payload[0].value}%{" "}
          <span className="text-xs font-normal text-muted-foreground">overall</span>
        </p>
      </div>
    </div>
  );
}

export default function PerformanceTrendChart({ range }: PerformanceTrendChartProps) {
  const [data, setData] = useState<PerformanceData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadPerformanceTrend = async () => {
      const user = auth.currentUser;

      if (!user) {
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        const tests = await getPerformanceTests(user.uid);

        if (!tests || tests.length === 0) {
          setData([]);
          setLoading(false);
          return;
        }

        const now = new Date();
        const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
        const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

        if (range === "7D") {
          startDate.setDate(startDate.getDate() - 6);
        } else if (range === "30D") {
          startDate.setDate(startDate.getDate() - 29);
        } else if (range === "SEASON") {
          startDate.setMonth(0, 1);
        }

        const validPoints: PerformanceData[] = [];

        tests.forEach((test: any) => {
          if (!test?.date) return;

          const parsedDate = new Date(
            typeof test.date === "string" && !test.date.includes("T")
              ? `${test.date}T00:00:00`
              : test.date
          );

          if (isNaN(parsedDate.getTime())) return;
          if (parsedDate < startDate || parsedDate > endOfToday) return;

          const sprint = Number(test.sprintSpeed) || 0;
          const strength = Number(test.strength) || 0;
          const stamina = Number(test.stamina) || 0;
          const agility = Number(test.agility) || 0;
          const accuracy = Number(test.accuracy) || 0;
          const endurance = Number(test.endurance) || 0;

          const average = (sprint + strength + stamina + agility + accuracy + endurance) / 6;

          validPoints.push({
            date: parsedDate.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
            timestamp: parsedDate.getTime(),
            performance: Math.round(average),
          });
        });

        validPoints.sort((a, b) => a.timestamp - b.timestamp);
        setData(validPoints);
      } catch (error) {
        console.error("Failed to load performance trend:", error);
        setData([]);
      } finally {
        setLoading(false);
      }
    };

    loadPerformanceTrend();
  }, [range]);

  const rangeLabel = range === "7D" ? "last 7 days" : range === "30D" ? "last 30 days" : "this season";

  const scores = data.map((d) => d.performance);
  const minScore = scores.length > 0 ? Math.min(...scores) : 0;
  const maxScore = scores.length > 0 ? Math.max(...scores) : 100;
  const averageScore =
    scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;

  const yDomainMin = Math.max(0, Math.floor((minScore - 15) / 10) * 10);
  const yDomainMax = Math.min(100, Math.ceil((maxScore + 10) / 10) * 10);

  return (
    <DashboardCard accent="emerald" hover={false} className="min-w-0">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <SectionHeading title="Performance trend" subtitle={`Your test results over ${rangeLabel}`} />

        {!loading && data.length > 0 && (
          <div className="inline-flex items-center gap-2 self-start border border-[#22C55E]/30 bg-[#22C55E]/10 px-3 py-1 text-sm font-bold text-[#22C55E] sm:self-auto">
            <Activity size={14} />
            <span>
              Average <strong className="text-foreground">{averageScore}%</strong> across{" "}
              {data.length} test{data.length === 1 ? "" : "s"}
            </span>
          </div>
        )}
      </div>

      <div className="mt-4 h-80 w-full min-w-0">
        {loading ? (
          <div className="flex h-full items-center justify-center">
            <p className="animate-pulse text-sm text-muted-foreground">Loading your trend...</p>
          </div>
        ) : data.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center border border-dashed border-border p-6 text-center">
            <TrendingUp size={22} className="text-muted-foreground" />
            <p className="mt-3 text-base font-bold text-foreground">No performance tests yet</p>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">
              Record a performance test to see your trend over time.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 15, right: 15, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="trend-gradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={GREEN} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={GREEN} stopOpacity={0} />
                </linearGradient>
              </defs>

              <CartesianGrid stroke="currentColor" strokeOpacity={0.08} strokeDasharray="4 4" vertical={false} />

              <XAxis
                dataKey="date"
                stroke="currentColor"
                opacity={0.6}
                tick={{ fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                dy={8}
              />

              <YAxis
                domain={[yDomainMin, yDomainMax]}
                stroke="currentColor"
                opacity={0.6}
                tick={{ fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(val) => `${val}%`}
              />

              <Tooltip
                content={<CustomChartTooltip />}
                cursor={{ stroke: "currentColor", strokeOpacity: 0.15, strokeWidth: 1, strokeDasharray: "3 3" }}
              />

              <Area
                type="monotone"
                dataKey="performance"
                stroke={GREEN}
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#trend-gradient)"
                dot={{ r: 5, fill: GREEN, stroke: "var(--color-card)", strokeWidth: 2 }}
                activeDot={{ r: 7, fill: GREEN, stroke: "var(--color-card)", strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </DashboardCard>
  );
}