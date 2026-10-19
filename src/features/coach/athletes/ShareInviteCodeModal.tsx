import { useState } from "react";
import { X, Key, Copy, Check, Shield } from "lucide-react";
import Button from "@/components/ui/Button";
import type { TeamSquadDoc } from "@/services/firebase/coach";

/**
 * Replaces the old "Invite Athlete" modal, which collected a name/email and
 * called createAthleteInvitation — but nothing in this app ever sends that
 * invitation by email, and there was no athlete-side screen to accept one.
 * It reported success and then did nothing.
 *
 * Athletes can only join a team themselves, using the team's own invite
 * code (see firestore.rules / services/firebase/coach.ts createTeamSquad) —
 * that's the one flow that's actually wired up end to end, by design: a
 * coach can never add an athlete without the athlete's own action.
 */
type ShareInviteCodeModalProps = {
  isOpen: boolean;
  onClose: () => void;
  teams: TeamSquadDoc[];
};

export default function ShareInviteCodeModal({
  isOpen,
  onClose,
  teams,
}: ShareInviteCodeModalProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopy = (code: string, teamId: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(teamId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-border/80 bg-card p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Key size={16} />
            </div>
            <h3 className="text-base font-bold text-foreground">
              Share your team code
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-muted-foreground hover:bg-muted/40 hover:text-foreground"
          >
            <X size={16} />
          </button>
        </div>

        <p className="mt-3 text-xs text-muted-foreground">
          Athletes join a team themselves, using the code below. Send it to them any way you
          like — text, email, or just say it out loud.
        </p>

        <div className="mt-4 space-y-2.5">
          {teams.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              Create a team first to get an invite code.
            </p>
          ) : (
            teams.map((team) => (
              <div
                key={team.id}
                className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/20 px-3.5 py-3"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Shield size={14} className="shrink-0 text-primary" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {team.name}
                    </p>
                    <p className="font-mono text-xs font-bold tracking-widest text-primary">
                      {team.inviteCode || "Generating..."}
                    </p>
                  </div>
                </div>

                {team.inviteCode && (
                  <button
                    type="button"
                    onClick={() => handleCopy(team.inviteCode!, team.id!)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-primary transition hover:bg-primary/10"
                  >
                    {copiedId === team.id ? (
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
                )}
              </div>
            ))
          )}
        </div>

        <div className="mt-5 flex justify-end pt-2 border-t border-border/40">
          <Button variant="outline" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}