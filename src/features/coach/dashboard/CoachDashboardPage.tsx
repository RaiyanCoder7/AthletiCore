import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Dumbbell,
  HeartPulse,
  AlertTriangle,
  Calendar,
  Clock,
  ChevronRight,
  Shield,
  Key,
  Activity,
} from "lucide-react";

import PageContainer from "@/components/layout/PageContainer";
import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import StatBar from "@/components/ui/StatBar";
import Button from "@/components/ui/Button";

import { auth } from "@/services/firebase/firebase";
import { getUserProfile } from "@/services/firebase/users";
import {
  subscribeToAthletes,
  subscribeToTrainingSessions,
  subscribeToTeams,
} from "@/services/firebase/coach";
import type {
  CoachAthlete,
  CoachTrainingDoc,
  TeamSquadDoc,
} from "@/services/firebase/coach";
import CoachAIInsightsCard from "./CoachAIInsightsCard";

export default function CoachDashboardPage() {
  const navigate = useNavigate();
  const [coachName, setCoachName] = useState("Coach");
  const [athletes, setAthletes] = useState<CoachAthlete[]>([]);
  const [sessions, setSessions] = useState<CoachTrainingDoc[]>([]);
  const [teams, setTeams] = useState<TeamSquadDoc[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = auth.currentUser;
    if (user) {
      getUserProfile(user.uid).then((p) => {
        if (p?.name) setCoachName(p.name);
      });
    }

    const unsubAthletes = subscribeToAthletes((data) => {
      setAthletes(data);
      setLoading(false);
    });

    const unsubSessions = subscribeToTrainingSessions((data) => {
      setSessions(data);
    });

    const unsubTeams = subscribeToTeams((teamList) => {
      setTeams(teamList);
    });

    return () => {
      unsubAthletes();
      unsubSessions();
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

  const totalAthletes = scopedAthletes.length;
  const injuredOrCritical = scopedAthletes.filter(
    (a) => a.status === "Critical" || a.availability === "Out"
  );

  // BUG FIX: this used to default to 82 (or a possibly-also-fake stored
  // avgReadiness) whenever there was no real data, which looked like a
  // genuine squad average when there wasn't one. Now computed only from
  // athletes who actually have a score, and shows "No data" otherwise —
  // Not Assessed athletes no longer drag a fake average down or up.
  const assessedAthletes = scopedAthletes.filter((a) => a.status !== "Not Assessed");
  const avgFitness =
    assessedAthletes.length > 0
      ? Math.round(
          assessedAthletes.reduce((acc, curr) => acc + curr.fitnessScore, 0) /
            assessedAthletes.length
        )
      : null;

  const attentionList = scopedAthletes
    .filter((a) => a.status === "Critical" || a.status === "Monitor")
    .slice(0, 5);

  // BUG FIX: this used to invent a fake fallback session ("Speed &
  // Positional Agility Circuit" at a made-up time, with a made-up
  // attendee count) whenever there were no real upcoming sessions, which
  // looked exactly like a real scheduled session.
  const nextSession = useMemo(() => {
    if (selectedTeamId !== "ALL" && activeSquad) {
      const squadSession = sessions.find((s) => s.squad === activeSquad.name);
      if (squadSession) return squadSession;
    }
    return sessions[0] ?? null;
  }, [sessions, selectedTeamId, activeSquad]);

  return (
    <PageContainer>
      {/* Greeting & Header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Good morning, {coachName}
          </h1>
          <p className="text-sm text-muted-foreground">
            Overview of {activeSquad ? activeSquad.name : "all your teams"}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-42.5">
            <select
              value={selectedTeamId}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              aria-label="Select team"
              className="w-full appearance-none rounded-xl border border-border/80 bg-card py-1.5 pl-8 pr-7 text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
            >
              <option value="ALL">All teams ({athletes.length})</option>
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

          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/coach/athletes")}
          >
            View roster
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate("/coach/training")}
          >
            + Schedule session
          </Button>
        </div>
      </div>

      {/* Metric Tiles */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <DashboardCard accent="emerald">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Total athletes
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <Users size={16} />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold sm:text-3xl">
              {totalAthletes}
            </span>
            <p className="mt-1 text-xs text-muted-foreground">
              {activeSquad ? `${activeSquad.name} roster` : "Across all teams"}
            </p>
          </div>
        </DashboardCard>

        <DashboardCard accent="emerald">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Sessions
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
              <Dumbbell size={16} />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold sm:text-3xl">
              {
                selectedTeamId === "ALL"
                  ? sessions.length
                  : sessions.filter((s) => s.squad === activeSquad?.name).length
              }
            </span>
            <p className="mt-1 text-xs text-muted-foreground">Scheduled</p>
          </div>
        </DashboardCard>

        <DashboardCard accent="emerald">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Avg readiness
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
              <HeartPulse size={16} />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold sm:text-3xl">
              {avgFitness !== null ? `${avgFitness}%` : "No data"}
            </span>
            <p className="mt-1 text-xs text-muted-foreground">
              {assessedAthletes.length} of {totalAthletes} assessed
            </p>
            {avgFitness !== null && <StatBar percent={avgFitness} className="bg-indigo-500 mt-1" />}
          </div>
        </DashboardCard>

        <DashboardCard accent="rose">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Needs attention
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/15 text-rose-400">
              <AlertTriangle size={16} />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold sm:text-3xl text-rose-500">
              {injuredOrCritical.length}
            </span>
            <p className="mt-1 text-xs text-muted-foreground">Athletes flagged</p>
          </div>
        </DashboardCard>
      </div>

      {/* Readiness trend & Next session */}
      <div className="grid gap-6 lg:grid-cols-3">
        <DashboardCard className="lg:col-span-2" accent="emerald" hover={false}>
          <SectionHeading
            title="Team readiness"
            subtitle={`Trend for ${activeSquad ? activeSquad.name : "all teams"}`}
          />

          <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-muted/20 py-14 text-center">
            <Activity size={24} className="text-muted-foreground" />
            <p className="mt-3 text-sm font-semibold text-foreground">Not tracked yet</p>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              A readiness trend will show up here once athletes have been assessed
              regularly over time.
            </p>
          </div>
        </DashboardCard>

        <DashboardCard accent="emerald" hover={false}>
          <SectionHeading
            title="Next session"
            subtitle="Upcoming schedule"
          />

          <div className="mt-4 space-y-4">
            {nextSession ? (
              <div className="rounded-xl border border-border/70 bg-muted/20 p-4">
                <h3 className="text-base font-bold text-foreground">
                  {nextSession.title}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {nextSession.focus}
                </p>

                <div className="mt-4 space-y-2 text-xs text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Clock size={14} className="text-primary" />
                    <span>{nextSession.time}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users size={14} className="text-primary" />
                    <span>{nextSession.attendeesCount} athletes</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar size={14} className="text-primary" />
                    <span>{nextSession.pitch}</span>
                  </div>
                </div>

                <div className="mt-5">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full justify-center"
                    onClick={() => navigate("/coach/training")}
                  >
                    Manage sessions
                  </Button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border/80 p-6 text-center">
                <p className="text-sm font-semibold text-foreground">No sessions scheduled</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Schedule your first session to see it here.
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  className="mt-4"
                  onClick={() => navigate("/coach/training")}
                >
                  Schedule session
                </Button>
              </div>
            )}
          </div>
        </DashboardCard>
      </div>

      {/* AI Squad Intelligence */}
      <CoachAIInsightsCard
        squadName={activeSquad ? activeSquad.name : "All teams"}
        athletes={scopedAthletes}
      />

      {/* Attention Table */}
      <DashboardCard accent="rose">
        <SectionHeading
          title="Athletes needing attention"
          subtitle={`For ${activeSquad ? activeSquad.name : "all teams"}`}
        />

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border/60 text-muted-foreground">
                <th className="pb-3 font-semibold">Athlete</th>
                <th className="pb-3 font-semibold">Position</th>
                <th className="pb-3 font-semibold">Readiness</th>
                <th className="pb-3 font-semibold">Status</th>
                <th className="pb-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-muted-foreground animate-pulse">
                    Loading...
                  </td>
                </tr>
              ) : attentionList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-muted-foreground">
                    {totalAthletes === 0 && activeSquad ? (
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          No athletes on {activeSquad.name}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Share team code {activeSquad.inviteCode || "with athletes"} so they can join.
                        </p>
                        {activeSquad.inviteCode && (
                          <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-primary/30 bg-primary/5 px-2.5 py-1 font-mono text-xs font-bold text-primary">
                            <Key size={12} />
                            <span>{activeSquad.inviteCode}</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      "No athletes currently need attention."
                    )}
                  </td>
                </tr>
              ) : (
                attentionList.map((athlete) => {
                  const isCritical = athlete.status === "Critical";

                  return (
                    <tr key={athlete.id} className="group hover:bg-muted/30">
                      <td className="py-3 font-semibold text-foreground">
                        {athlete.name}
                      </td>
                      <td className="py-3 text-muted-foreground">
                        {athlete.position}
                      </td>
                      <td className="py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold font-mono">
                            {athlete.fitnessScore}%
                          </span>
                          <div className="w-16">
                            <StatBar
                              percent={athlete.fitnessScore}
                              className={isCritical ? "bg-rose-500" : "bg-amber-500"}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                            isCritical
                              ? "border border-rose-500/20 bg-rose-500/10 text-rose-500"
                              : "border border-amber-500/20 bg-amber-500/10 text-amber-500"
                          }`}
                        >
                          <AlertTriangle size={11} />
                          {athlete.status}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => navigate(`/coach/athletes/${athlete.id}`)}
                          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                        >
                          <span>View</span>
                          <ChevronRight size={13} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </DashboardCard>
    </PageContainer>
  );
}