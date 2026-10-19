import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Shield,
  Users,
  Trophy,
  Calendar,
  Activity,
  Plus,
  Trash2,
  Clock,
  MapPin,
  X,
  ArrowLeft,
  Key,
  Copy,
  Check,
  CheckCircle2,
  ShieldAlert,
} from "lucide-react";

import PageContainer from "@/components/layout/PageContainer";
import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import StatBar from "@/components/ui/StatBar";
import Button from "@/components/ui/Button";

import { auth } from "@/services/firebase/firebase";
import { getUserProfile } from "@/services/firebase/users";
import {
  subscribeToTeamProfile,
  subscribeToTeamMatches,
  scheduleTeamMatch,
  updateTeamRoster,
  recordMatchResult,
} from "@/services/firebase/teams";
import {
  subscribeToAthletes,
  subscribeToTrainingSessions,
} from "@/services/firebase/coach";
import type {
  DetailedTeamProfile,
  TeamMatchFixture,
} from "@/services/firebase/teams";
import type { CoachAthlete, CoachTrainingDoc } from "@/services/firebase/coach";

export default function TeamHubPage() {
  const { teamId } = useParams<{ teamId: string }>();
  const navigate = useNavigate();

  const [team, setTeam] = useState<DetailedTeamProfile | null>(null);
  const [matches, setMatches] = useState<TeamMatchFixture[]>([]);
  const [allAthletes, setAllAthletes] = useState<CoachAthlete[]>([]);
  const [sessions, setSessions] = useState<CoachTrainingDoc[]>([]);
  const [loading, setLoading] = useState(true);
  // The viewing coach's own name, used for "Head Coach" display. See the
  // note on DetailedTeamProfile.headCoachName — that field is never
  // actually populated by team creation, so it can't be trusted. Anyone
  // who can load this page IS the real owning coach (enforced by the
  // Firestore rules), so showing their own name here is accurate.
  const [coachDisplayName, setCoachDisplayName] = useState("Head Coach");

  const [activeTab, setActiveTab] = useState<
    "roster" | "performance" | "fixtures" | "training"
  >("roster");

  const [copiedCode, setCopiedCode] = useState(false);

  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [opponent, setOpponent] = useState("");
  const [venue, setVenue] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [competition, setCompetition] =
    useState<TeamMatchFixture["competition"]>("League");
  const [isHome, setIsHome] = useState(true);
  const [isSubmittingMatch, setIsSubmittingMatch] = useState(false);

  const [isResultModalOpen, setIsResultModalOpen] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState<TeamMatchFixture | null>(null);
  const [teamScore, setTeamScore] = useState<number>(0);
  const [opponentScore, setOpponentScore] = useState<number>(0);
  const [matchNotes, setMatchNotes] = useState("");
  const [isSubmittingResult, setIsSubmittingResult] = useState(false);

  useEffect(() => {
    const user = auth.currentUser;
    if (user) {
      getUserProfile(user.uid).then((p) => {
        if (p?.name) setCoachDisplayName(p.name);
      });
    }
  }, []);

  useEffect(() => {
    if (!teamId) return;

    const unsubTeam = subscribeToTeamProfile(teamId, (data) => {
      setTeam(data);
      setLoading(false);
    });
    const unsubMatches = subscribeToTeamMatches(teamId, (data) => setMatches(data));
    const unsubAthletes = subscribeToAthletes((data) => setAllAthletes(data));
    const unsubSessions = subscribeToTrainingSessions((data) => setSessions(data));

    return () => {
      unsubTeam();
      unsubMatches();
      unsubAthletes();
      unsubSessions();
    };
  }, [teamId]);

  const roster = useMemo(() => {
    if (!team) return [];
    return allAthletes.filter((a) => (team.athleteIds || []).includes(a.id));
  }, [team, allAthletes]);

  // Real squad readiness: the average of athletes who actually have a
  // fitness score on record. Excludes "Not Assessed" athletes from the
  // average rather than silently treating their missing score as 0 or any
  // other fabricated number.
  const assessedRoster = roster.filter((a) => a.status !== "Not Assessed");
  const squadReadiness =
    assessedRoster.length > 0
      ? Math.round(
          assessedRoster.reduce((acc, a) => acc + a.fitnessScore, 0) / assessedRoster.length
        )
      : null;

  const criticalCount = roster.filter((a) => a.status === "Critical").length;

  const teamSessions = useMemo(() => {
    if (!team) return [];
    return sessions.filter((s) => s.teamId === team.id || s.squad === team.name);
  }, [team, sessions]);

  const handleCopyCode = () => {
    if (!team?.inviteCode) return;
    navigator.clipboard.writeText(team.inviteCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleRemoveAthlete = async (athleteId: string, athleteName: string) => {
    if (!team) return;

    const confirmed = window.confirm(
      `Remove ${athleteName} from ${team.name}? They will need a new invite code to rejoin.`
    );
    if (!confirmed) return;

    try {
      await updateTeamRoster(team.id, athleteId, "remove");
    } catch (err) {
      console.error("Failed to remove athlete from roster:", err);
      alert("Unable to remove this athlete. Please try again.");
    }
  };

  const handleScheduleMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!team || !opponent.trim()) return;

    setIsSubmittingMatch(true);
    try {
      await scheduleTeamMatch(team.id, {
        opponent: opponent.trim(),
        venue: venue.trim() || team.homeGround || "Home",
        date: date || new Date().toISOString().split("T")[0],
        time: time || "19:00",
        competition,
        isHome,
        status: "Upcoming",
      });

      setOpponent("");
      setVenue("");
      setDate("");
      setTime("");
      setIsScheduleOpen(false);
    } catch (err) {
      console.error("Failed to schedule fixture:", err);
    } finally {
      setIsSubmittingMatch(false);
    }
  };

  const handleOpenResultModal = (match: TeamMatchFixture) => {
    setSelectedMatch(match);
    setTeamScore(match.score?.team ?? 0);
    setOpponentScore(match.score?.opponent ?? 0);
    setMatchNotes(match.notes || "");
    setIsResultModalOpen(true);
  };

  const handleRecordResult = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!team || !selectedMatch?.id) return;

    setIsSubmittingResult(true);
    try {
      await recordMatchResult(team.id, selectedMatch.id, {
        teamScore: Number(teamScore),
        opponentScore: Number(opponentScore),
        notes: matchNotes.trim(),
      });
      setIsResultModalOpen(false);
      setSelectedMatch(null);
    } catch (err) {
      console.error("Failed to record match outcome:", err);
    } finally {
      setIsSubmittingResult(false);
    }
  };

  if (loading) {
    return (
      <PageContainer>
        <div className="flex h-64 items-center justify-center text-xs text-muted-foreground animate-pulse">
          Loading team...
        </div>
      </PageContainer>
    );
  }

  if (!team) {
    return (
      <PageContainer>
        <div className="rounded-2xl border border-dashed border-border/80 p-12 text-center">
          <p className="text-sm font-semibold text-foreground">Team not found.</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/coach/teams")}
            className="mt-4 gap-1.5"
          >
            <ArrowLeft size={13} />
            <span>Back to teams</span>
          </Button>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <div>
        <button
          type="button"
          onClick={() => navigate("/coach/teams")}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft size={13} />
          <span>Back to teams</span>
        </button>
      </div>

      {/* Header Banner */}
      <DashboardCard accent="emerald">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-5">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20 text-primary">
              {team.logoUrl ? (
                <img
                  src={team.logoUrl}
                  alt={team.name}
                  className="h-16 w-16 object-contain rounded-xl"
                />
              ) : (
                <Shield size={36} />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
                  {team.name}
                </h1>
                <span className="rounded-md border border-primary/20 bg-primary/10 px-2 py-0.5 font-mono text-xs font-bold text-primary">
                  {team.division}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground max-w-xl">
                {team.description || "Managed on AthletiCore."}
              </p>
              <div className="mt-2 flex flex-wrap gap-4 font-mono text-xs text-muted-foreground">
                <span>
                  Coach: <strong className="text-foreground">{coachDisplayName}</strong>
                </span>
                <span>
                  Home: <strong className="text-foreground">{team.homeGround || "Not set"}</strong>
                </span>
                <span>
                  Roster: <strong className="text-foreground">{roster.length} athletes</strong>
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-border/70 bg-card px-4 py-2 text-center font-mono">
              <span className="block text-[10px] uppercase text-muted-foreground">Readiness</span>
              <span className="text-xl font-bold text-emerald-500">
                {squadReadiness !== null ? `${squadReadiness}%` : "—"}
              </span>
            </div>
            <div className="rounded-xl border border-border/70 bg-card px-4 py-2 text-center font-mono">
              <span className="block text-[10px] uppercase text-muted-foreground">Win rate</span>
              <span className="text-xl font-bold text-foreground">
                {team.stats?.winRatePercent ?? 0}%
              </span>
            </div>
          </div>
        </div>

        {/* Invite code bar — the only way athletes join this team */}
        {team.inviteCode && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-dashed border-primary/30 bg-primary/5 px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <Key size={14} className="text-primary" />
              <span className="text-xs text-muted-foreground">Invite code — athletes join using this:</span>
              <span className="font-mono text-sm font-bold tracking-widest text-primary">
                {team.inviteCode}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-primary transition hover:bg-primary/10"
            >
              {copiedCode ? (
                <>
                  <Check size={12} className="text-emerald-500" />
                  <span className="text-emerald-500">Copied</span>
                </>
              ) : (
                <>
                  <Copy size={12} />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        )}
      </DashboardCard>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-border/60 pb-3">
        {(
          [
            { id: "roster", label: `Roster (${roster.length})`, icon: Users },
            { id: "performance", label: "Performance", icon: Activity },
            { id: "fixtures", label: `Fixtures (${matches.length})`, icon: Trophy },
            { id: "training", label: `Training (${teamSessions.length})`, icon: Calendar },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB: ROSTER */}
      {activeTab === "roster" && (
        <DashboardCard accent="emerald" hover={false}>
          <SectionHeading
            title="Roster"
            subtitle="Athletes who have joined using your team code"
          />

          <div className="mt-4 divide-y divide-border/40">
            {roster.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                No athletes have joined yet. Share your invite code above — athletes join
                themselves by entering it on their own account.
              </div>
            ) : (
              roster.map((athlete) => (
                <div
                  key={athlete.id}
                  className="py-3 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 font-mono text-xs font-bold text-primary">
                      {athlete.name[0]}
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">{athlete.name}</p>
                      <p className="text-[10px] text-muted-foreground font-mono">
                        {athlete.position}
                        {athlete.age ? ` • Age ${athlete.age}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right font-mono hidden sm:block">
                      <span className="block text-[10px] text-muted-foreground">Readiness</span>
                      <span className="font-bold text-foreground">
                        {athlete.status === "Not Assessed" ? "—" : `${athlete.fitnessScore}%`}
                      </span>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate(`/coach/athletes/${athlete.id}`)}
                      className="text-xs"
                    >
                      View
                    </Button>

                    <button
                      type="button"
                      title="Remove from team"
                      onClick={() => handleRemoveAthlete(athlete.id, athlete.name)}
                      className="text-muted-foreground hover:text-rose-500 transition-colors p-1"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </DashboardCard>
      )}

      {/* TAB: PERFORMANCE */}
      {activeTab === "performance" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-2">
            <DashboardCard accent="emerald">
              <span className="text-xs text-muted-foreground">Squad readiness</span>
              <div className="mt-2 flex items-baseline justify-between font-mono">
                <span className="text-2xl font-bold">
                  {squadReadiness !== null ? `${squadReadiness}%` : "No data yet"}
                </span>
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">
                {assessedRoster.length} of {roster.length} athletes assessed
              </p>
              {squadReadiness !== null && <StatBar percent={squadReadiness} className="mt-2" />}
            </DashboardCard>

            <DashboardCard accent="emerald">
              <span className="text-xs text-muted-foreground">Needs attention</span>
              <div className="mt-2 flex items-baseline justify-between font-mono">
                <span className={`text-2xl font-bold ${criticalCount > 0 ? "text-rose-500" : "text-foreground"}`}>
                  {criticalCount}
                </span>
                {criticalCount > 0 && <ShieldAlert size={18} className="text-rose-500" />}
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">Athletes flagged critical</p>
            </DashboardCard>
          </div>

          <DashboardCard accent="emerald" hover={false}>
            <SectionHeading
              title="Performance trends"
              subtitle="Match-by-match pace and fatigue tracking"
            />
            <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-muted/20 py-12 text-center">
              <Activity size={24} className="text-muted-foreground" />
              <p className="mt-3 text-sm font-semibold text-foreground">Not tracked yet</p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                Match-by-match performance trends will appear here once results are being
                recorded regularly.
              </p>
            </div>
          </DashboardCard>
        </div>
      )}

      {/* TAB: FIXTURES */}
      {activeTab === "fixtures" && (
        <DashboardCard accent="emerald" hover={false}>
          <div className="flex items-center justify-between pb-3 border-b border-border/60">
            <SectionHeading
              title="Fixtures"
              subtitle="Scheduled and completed matches"
            />
            <Button
              size="sm"
              variant="primary"
              onClick={() => setIsScheduleOpen(true)}
              className="gap-1.5"
            >
              <Plus size={14} />
              <span>Schedule match</span>
            </Button>
          </div>

          <div className="mt-4 space-y-3">
            {matches.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                No matches scheduled for {team.name}.
              </div>
            ) : (
              matches.map((match) => (
                <div
                  key={match.id}
                  className="rounded-xl border border-border/70 bg-card p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted/40 font-bold text-foreground text-xs font-mono">
                      {match.isHome ? "VS" : "@"}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-foreground text-sm">{match.opponent}</h4>
                        <span className="rounded-md border border-border/60 bg-muted/30 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                          {match.competition}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold ${
                            match.status === "Completed"
                              ? "border border-emerald-500/20 bg-emerald-500/10 text-emerald-500"
                              : "border border-blue-500/20 bg-blue-500/10 text-blue-500"
                          }`}
                        >
                          {match.status}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar size={12} /> {match.date}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock size={12} /> {match.time}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin size={12} /> {match.venue}
                        </span>
                      </div>
                      {match.notes && (
                        <p className="mt-1 text-[11px] text-muted-foreground/80 italic">
                          &quot;{match.notes}&quot;
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center">
                    {match.status === "Completed" && match.score ? (
                      <div className="font-mono text-base font-bold text-foreground bg-muted/30 px-3 py-1 rounded-xl border border-border/60">
                        {match.score.team} - {match.score.opponent}
                      </div>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleOpenResultModal(match)}
                        className="text-xs gap-1.5"
                      >
                        <CheckCircle2 size={13} />
                        <span>Record result</span>
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </DashboardCard>
      )}

      {/* TAB: TRAINING */}
      {activeTab === "training" && (
        <DashboardCard accent="emerald" hover={false}>
          <SectionHeading
            title="Training"
            subtitle={`Sessions scheduled for ${team.name}`}
          />
          <div className="mt-4 divide-y divide-border/40">
            {teamSessions.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                No sessions scheduled for this team yet.
              </div>
            ) : (
              teamSessions.map((session) => (
                <div key={session.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-foreground">{session.title}</p>
                    <p className="text-muted-foreground">
                      {session.focus} • {session.duration} • {session.pitch}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 font-mono">
                    <span>{session.date}</span>
                    <span className="rounded-md border border-primary/20 bg-primary/10 px-2 py-0.5 text-primary font-semibold">
                      {session.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </DashboardCard>
      )}

      {/* Schedule Match Modal */}
      {isScheduleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-border/80 bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h3 className="text-sm font-bold text-foreground">Schedule match</h3>
              <button
                type="button"
                onClick={() => setIsScheduleOpen(false)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted/40"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleScheduleMatch} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-mono text-[11px] uppercase text-muted-foreground mb-1">
                  Opponent
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Riverside FC"
                  value={opponent}
                  onChange={(e) => setOpponent(e.target.value)}
                  className="w-full rounded-xl border border-border/80 bg-muted/20 px-3.5 py-2 text-foreground focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[11px] uppercase text-muted-foreground mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full rounded-xl border border-border/80 bg-muted/20 px-3 py-2 text-foreground focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] uppercase text-muted-foreground mb-1">
                    Kickoff time
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 19:30"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full rounded-xl border border-border/80 bg-muted/20 px-3.5 py-2 text-foreground focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[11px] uppercase text-muted-foreground mb-1">
                    Competition
                  </label>
                  <select
                    value={competition}
                    onChange={(e) => setCompetition(e.target.value as any)}
                    className="w-full rounded-xl border border-border/80 bg-muted/20 px-3 py-2 text-foreground focus:outline-none"
                  >
                    <option value="League">League</option>
                    <option value="Cup">Cup</option>
                    <option value="Friendly">Friendly</option>
                    <option value="Playoffs">Playoffs</option>
                  </select>
                </div>
                <div>
                  <label className="block font-mono text-[11px] uppercase text-muted-foreground mb-1">
                    Venue
                  </label>
                  <select
                    value={isHome ? "home" : "away"}
                    onChange={(e) => setIsHome(e.target.value === "home")}
                    className="w-full rounded-xl border border-border/80 bg-muted/20 px-3 py-2 text-foreground focus:outline-none"
                  >
                    <option value="home">Home</option>
                    <option value="away">Away</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-mono text-[11px] uppercase text-muted-foreground mb-1">
                  Location
                </label>
                <input
                  type="text"
                  placeholder={team.homeGround || "Home ground"}
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  className="w-full rounded-xl border border-border/80 bg-muted/20 px-3.5 py-2 text-foreground focus:outline-none"
                />
              </div>

              <div className="mt-5 flex justify-end gap-2 pt-2 border-t border-border/40">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsScheduleOpen(false)}
                  disabled={isSubmittingMatch}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isSubmittingMatch || !opponent.trim()}
                >
                  {isSubmittingMatch ? "Scheduling..." : "Confirm match"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Match Result Modal */}
      {isResultModalOpen && selectedMatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-border/80 bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div>
                <h3 className="text-sm font-bold text-foreground">Record result</h3>
                <p className="text-[11px] text-muted-foreground">vs {selectedMatch.opponent}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsResultModalOpen(false)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted/40"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleRecordResult} className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[11px] uppercase text-muted-foreground mb-1">
                    {team.name}
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={teamScore}
                    onChange={(e) => setTeamScore(Number(e.target.value))}
                    className="w-full rounded-xl border border-border/80 bg-muted/20 px-3.5 py-2 text-foreground focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] uppercase text-muted-foreground mb-1">
                    {selectedMatch.opponent}
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={opponentScore}
                    onChange={(e) => setOpponentScore(Number(e.target.value))}
                    className="w-full rounded-xl border border-border/80 bg-muted/20 px-3.5 py-2 text-foreground focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono text-[11px] uppercase text-muted-foreground mb-1">
                  Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="Key moments, standout performances..."
                  value={matchNotes}
                  onChange={(e) => setMatchNotes(e.target.value)}
                  className="w-full rounded-xl border border-border/80 bg-muted/20 p-2.5 text-foreground focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border/40">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsResultModalOpen(false)}
                  disabled={isSubmittingResult}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isSubmittingResult}
                >
                  {isSubmittingResult ? "Saving..." : "Save"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PageContainer>
  );
}