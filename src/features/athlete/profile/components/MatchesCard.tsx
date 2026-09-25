import { useEffect, useState } from "react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import Button from "@/components/ui/Button";

import {
  Trophy,
  Plus,
  Pencil,
  Trash2,
  X,
  Check,
  CalendarDays,
} from "lucide-react";

import { auth } from "@/services/firebase/firebase";

import {
  createAthleteMatch,
  updateAthleteMatch,
  deleteAthleteMatch,
  getAthleteMatches,
  type AthleteMatch,
} from "@/services/firebase/profile";

const emptyForm = {
  opponent: "",
  result: "Win" as AthleteMatch["result"],
  date: "",
  competition: "",
};

// Win/draw/loss color is meaningful (a real result), so it stays distinct
// from the app's single green accent used everywhere else.
const RESULT_STYLES: Record<NonNullable<AthleteMatch["result"]>, string> = {
  Win: "border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:border-[#22C55E]/50 dark:text-[#22C55E]",
  Draw: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  Loss: "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400",
};

const inputClass =
  "w-full border border-border bg-muted/20 px-4 py-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-[#22C55E] focus:ring-1 focus:ring-[#22C55E]";
const labelClass = "mb-1.5 block text-sm font-semibold text-muted-foreground";

export default function MatchesCard() {
  const [matches, setMatches] = useState<AthleteMatch[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingMatch, setEditingMatch] = useState<AthleteMatch | null>(null);

  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const loadMatches = async () => {
    const user = auth.currentUser;

    if (!user) {
      setLoading(false);
      return;
    }

    try {
      const data = await getAthleteMatches(user.uid);
      setMatches(data);
    } catch (error) {
      console.error("Failed to load matches:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadMatches();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

  const openAddModal = () => {
    setEditingMatch(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEditModal = (match: AthleteMatch) => {
    setEditingMatch(match);
    setForm({
      opponent: match.opponent ?? "",
      result: match.result ?? "Win",
      date: match.date ?? "",
      competition: match.competition ?? "",
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingMatch(null);
    setForm(emptyForm);
  };

  const handleSave = async () => {
    const user = auth.currentUser;
    if (!user) return;

    if (!form.opponent.trim()) {
      alert("Please enter the opponent.");
      return;
    }

    try {
      setSaving(true);

      const data = {
        opponent: form.opponent.trim(),
        result: form.result,
        date: form.date,
        competition: form.competition.trim(),
      };

      if (editingMatch) {
        await updateAthleteMatch(user.uid, editingMatch.id, data);
      } else {
        await createAthleteMatch(user.uid, data);
      }

      await loadMatches();
      closeModal();
    } catch (error) {
      console.error("Failed to save match:", error);
      alert("Failed to save match. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (matchId: string) => {
    const user = auth.currentUser;
    if (!user) return;

    const confirmed = window.confirm("Delete this match?");
    if (!confirmed) return;

    try {
      await deleteAthleteMatch(user.uid, matchId);
      setMatches((current) => current.filter((match) => match.id !== matchId));
    } catch (error) {
      console.error("Failed to delete match:", error);
      alert("Failed to delete match. Please try again.");
    }
  };

  const wins = matches.filter((match) => match.result === "Win").length;
  const draws = matches.filter((match) => match.result === "Draw").length;
  const losses = matches.filter((match) => match.result === "Loss").length;

  return (
    <>
      <DashboardCard accent="emerald">
        <div className="flex items-start justify-between gap-4">
          <SectionHeading title="Matches" subtitle="Your match history and results" />

          <Button variant="primary" size="sm" onClick={openAddModal}>
            <Plus size={16} />
            <span>Add match</span>
          </Button>
        </div>

        {!loading && matches.length > 0 && (
          <div className="mt-4 grid grid-cols-3 gap-3">
            <div className="border border-border p-3.5">
              <p className="text-xs text-muted-foreground">Wins</p>
              <p className="mt-1 text-2xl font-black tabular-nums text-emerald-700 dark:text-[#22C55E]">
                {wins}
              </p>
            </div>
            <div className="border border-border p-3.5">
              <p className="text-xs text-muted-foreground">Draws</p>
              <p className="mt-1 text-2xl font-black tabular-nums text-amber-700 dark:text-amber-400">
                {draws}
              </p>
            </div>
            <div className="border border-border p-3.5">
              <p className="text-xs text-muted-foreground">Losses</p>
              <p className="mt-1 text-2xl font-black tabular-nums text-rose-700 dark:text-rose-400">
                {losses}
              </p>
            </div>
          </div>
        )}

        <div className="mt-4">
          {loading ? (
            <div className="border border-dashed border-border p-8 text-center">
              <p className="text-sm text-muted-foreground">Loading matches...</p>
            </div>
          ) : matches.length === 0 ? (
            <div className="border border-dashed border-border p-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]">
                <Trophy size={22} />
              </div>
              <h4 className="mt-4 text-base font-bold text-foreground">No matches yet</h4>
              <p className="mt-1 text-sm text-muted-foreground">
                Add your first match to start your history.
              </p>
              <div className="mt-5 flex justify-center">
                <Button variant="primary" size="sm" onClick={openAddModal}>
                  Add your first match
                </Button>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {matches.map((match) => (
                <li key={match.id} className="group flex items-center justify-between gap-4 py-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="truncate text-base font-bold text-foreground">
                        vs {match.opponent}
                      </h4>
                      <span
                        className={`border px-2 py-0.5 text-xs font-bold uppercase tracking-wide ${
                          RESULT_STYLES[match.result ?? "Win"]
                        }`}
                      >
                        {match.result}
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                      {match.competition && <span>{match.competition}</span>}
                      {match.date && (
                        <span className="flex items-center gap-1">
                          <CalendarDays size={13} />
                          {match.date}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(match)}
                      aria-label="Edit match"
                      className="p-2 text-muted-foreground transition hover:bg-muted/60 hover:text-foreground"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(match.id)}
                      aria-label="Delete match"
                      className="p-2 text-muted-foreground transition hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DashboardCard>

      {modalOpen && (
        <div className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg border border-border bg-card p-6">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-base font-black text-foreground">
                  {editingMatch ? "Edit match" : "Add match"}
                </h3>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {editingMatch ? "Update the details." : "Add a match to your history."}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close"
                className="p-1.5 text-muted-foreground transition hover:bg-muted/40 hover:text-foreground"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label className={labelClass}>Opponent</label>
                <input
                  type="text"
                  value={form.opponent}
                  onChange={(e) => setForm({ ...form, opponent: e.target.value })}
                  placeholder="e.g. Hyderabad FC"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Result</label>
                  <select
                    value={form.result}
                    onChange={(e) =>
                      setForm({ ...form, result: e.target.value as AthleteMatch["result"] })
                    }
                    className={inputClass}
                  >
                    <option value="Win">Win</option>
                    <option value="Draw">Draw</option>
                    <option value="Loss">Loss</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Date</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Competition</label>
                <input
                  type="text"
                  value={form.competition}
                  onChange={(e) => setForm({ ...form, competition: e.target.value })}
                  placeholder="e.g. University League"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-border pt-4">
              <Button variant="outline" size="sm" onClick={closeModal} disabled={saving}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleSave} disabled={saving}>
                <Check size={16} />
                <span>{saving ? "Saving..." : editingMatch ? "Update match" : "Save match"}</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}