import { useState, useEffect, useMemo } from "react";
import {
  Activity,
  Zap,
  HeartPulse,
  Flame,
  Shield,
} from "lucide-react";

import PageContainer from "@/components/layout/PageContainer";
import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import StatBar from "@/components/ui/StatBar";

import {
  subscribeToAthletes,
  subscribeToTeams,
} from "@/services/firebase/coach";
import type {
  CoachAthlete,
  TeamSquadDoc,
} from "@/services/firebase/coach";

type TimeHorizon = "7D" | "30D" | "3M" | "SEASON";

// Averages a metric across only the athletes who actually have it recorded.
// BUG FIX: every metric on this page used to default a missing value to 80
// for any athlete without a performance test, which silently pulled every
// squad average toward a fake "pretty good" baseline instead of reflecting
// how many athletes have actually been assessed.
function averageMetric(
  athletes: CoachAthlete[],
  pick: (a: CoachAthlete) => number | undefined
): { value: number | null; assessedCount: number } {
  const values = athletes.map(pick).filter((v): v is number => v !== undefined);
  if (values.length === 0) return { value: null, assessedCount: 0 };
  return {
    value: Math.round(values.reduce((a, b) => a + b, 0) / values.length),
    assessedCount: values.length,
  };
}

export default function CoachPerformancePage() {
  const [horizon, setHorizon] = useState<TimeHorizon>("7D");
  const [athletes, setAthletes] = useState<CoachAthlete[]>([]);
  const [teams, setTeams] = useState<TeamSquadDoc[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string>("ALL");

  useEffect(() => {
    const unsubAthletes = subscribeToAthletes((data) => setAthletes(data));
    const unsubTeams = subscribeToTeams((teamList) => setTeams(teamList));

    return () => {
      unsubAthletes();
      unsubTeams();
    };
  }, []);

  const activeSquad = teams.find((t) => t.id === selectedTeamId);

  const scopedAthletes = useMemo(() => {
    if (selectedTeamId === "ALL") return athletes;
    return athletes.filter(
      (a) =>
        a.teamId === selectedTeamId ||
        (activeSquad && a.teamName === activeSquad.name)
    );
  }, [athletes, selectedTeamId, activeSquad]);

  const speed = averageMetric(scopedAthletes, (a) => a.metrics?.speed);
  const agility = averageMetric(scopedAthletes, (a) => a.metrics?.agility);
  const power = averageMetric(scopedAthletes, (a) => a.metrics?.strength);
  const endurance = averageMetric(scopedAthletes, (a) => a.metrics?.endurance);

  const categories: Array<"FWD" | "MID" | "DEF" | "GK"> = ["FWD", "MID", "DEF", "GK"];
  const positionalBreakdown = categories.map((cat) => {
    const groupAthletes = scopedAthletes.filter((a) => a.category === cat);
    const groupLabel =
      cat === "FWD" ? "Forwards" : cat === "MID" ? "Midfielders" : cat === "DEF" ? "Defenders" : "Goalkeepers";

    return {
      group: groupLabel,
      count: groupAthletes.length,
      speed: averageMetric(groupAthletes, (a) => a.metrics?.speed),
      stamina: averageMetric(groupAthletes, (a) => a.metrics?.endurance),
      power: averageMetric(groupAthletes, (a) => a.metrics?.strength),
    };
  });

  return (
    <PageContainer>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Performance
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Based on performance tests recorded for {scopedAthletes.length} athlete
            {scopedAthletes.length === 1 ? "" : "s"} on {activeSquad ? activeSquad.name : "all teams"}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <div className="relative min-w-42.5">
            <select
              value={selectedTeamId}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              aria-label="Filter by team"
              className="w-full appearance-none rounded-xl border border-border/80 bg-card py-1.5 pl-8 pr-7 text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
            >
              <option value="ALL">All teams</option>
              {teams.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
            <Shield
              size={13}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-primary"
            />
          </div>

          <div className="flex items-center rounded-xl border border-border/70 bg-card p-1 text-xs">
            {(["7D", "30D", "3M", "SEASON"] as TimeHorizon[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setHorizon(tab)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition-all ${
                  horizon === tab
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab === "SEASON" ? "Season" : tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* NOTE: the time-range buttons above don't change anything yet.
          Historical trend data (per-horizon breakdowns) isn't tracked —
          see the placeholder card below. The summary tiles reflect the
          latest recorded test for each athlete, regardless of horizon. */}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <DashboardCard accent="emerald">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Speed</span>
            <Zap size={16} className="text-emerald-500" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono">
              {speed.value !== null ? speed.value : "—"}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {speed.assessedCount} of {scopedAthletes.length} assessed
          </p>
          {speed.value !== null && <StatBar percent={speed.value} className="bg-emerald-500 mt-1" />}
        </DashboardCard>

        <DashboardCard accent="emerald">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Agility</span>
            <Activity size={16} className="text-blue-500" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono">
              {agility.value !== null ? agility.value : "—"}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {agility.assessedCount} of {scopedAthletes.length} assessed
          </p>
          {agility.value !== null && <StatBar percent={agility.value} className="bg-blue-500 mt-1" />}
        </DashboardCard>

        <DashboardCard accent="emerald">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Power</span>
            <Flame size={16} className="text-indigo-500" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono">
              {power.value !== null ? power.value : "—"}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {power.assessedCount} of {scopedAthletes.length} assessed
          </p>
          {power.value !== null && <StatBar percent={power.value} className="bg-indigo-500 mt-1" />}
        </DashboardCard>

        <DashboardCard accent="emerald">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Endurance</span>
            <HeartPulse size={16} className="text-rose-500" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono">
              {endurance.value !== null ? endurance.value : "—"}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {endurance.assessedCount} of {scopedAthletes.length} assessed
          </p>
          {endurance.value !== null && <StatBar percent={endurance.value} className="bg-rose-500 mt-1" />}
        </DashboardCard>
      </div>

      {/* Trend placeholder — was a fully hardcoded chart with made-up
          numbers for every time range, identical for every coach. */}
      <DashboardCard accent="emerald" hover={false}>
        <SectionHeading
          title="Conditioning vs fatigue"
          subtitle={`Trend for ${activeSquad ? activeSquad.name : "all teams"}`}
        />

        <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-muted/20 py-14 text-center">
          <Activity size={24} className="text-muted-foreground" />
          <p className="mt-3 text-sm font-semibold text-foreground">Not tracked yet</p>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            This trend will appear once performance tests are being logged regularly
            across the season.
          </p>
        </div>
      </DashboardCard>

      {/* Positional Breakdown — real averages, honest about missing data */}
      <DashboardCard accent="emerald" hover={false}>
        <SectionHeading
          title="By position"
          subtitle={`Based on recorded tests across ${scopedAthletes.length} athletes`}
        />

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {positionalBreakdown.map((pos) => (
            <div key={pos.group} className="rounded-xl border border-border/70 bg-muted/20 p-4">
              <div className="flex items-center justify-between pb-2 border-b border-border/60">
                <span className="font-bold text-foreground text-sm">{pos.group}</span>
                <span className="rounded-md bg-primary/10 px-2 py-0.5 font-mono text-[11px] font-bold text-primary">
                  {pos.count}
                </span>
              </div>

              {pos.count === 0 ? (
                <p className="mt-3 text-xs text-muted-foreground">No athletes in this position yet.</p>
              ) : (
                <div className="mt-3 space-y-2 text-xs">
                  {[
                    { label: "Speed", m: pos.speed, color: "bg-emerald-500" },
                    { label: "Stamina", m: pos.stamina, color: "bg-blue-500" },
                    { label: "Power", m: pos.power, color: "bg-indigo-500" },
                  ].map(({ label, m, color }) => (
                    <div key={label}>
                      <div className="flex justify-between text-muted-foreground mb-1">
                        <span>{label}</span>
                        <span className="font-mono text-foreground">
                          {m.value !== null ? m.value : "No data"}
                        </span>
                      </div>
                      {m.value !== null && <StatBar percent={m.value} className={color} />}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </DashboardCard>
    </PageContainer>
  );
}