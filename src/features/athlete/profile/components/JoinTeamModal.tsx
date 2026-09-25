import { useState } from "react";
import { KeyRound, Loader2, Users, X } from "lucide-react";
import Button from "@/components/ui/Button";
import { auth } from "@/services/firebase/firebase";
import { joinTeamWithCode } from "@/services/firebase/coach";

interface JoinTeamModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (teamName: string) => void;
}

export default function JoinTeamModal({
  isOpen,
  onClose,
  onSuccess,
}: JoinTeamModalProps) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const user = auth.currentUser;
    if (!user) return;

    setLoading(true);
    setError(null);

    try {
      const result = await joinTeamWithCode(user.uid, code);
      onSuccess(result.teamName);
      onClose();
    } catch (err: any) {
      setError(err?.message || "That code doesn't match a team. Please check with your coach.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div className="w-full max-w-sm border border-border bg-card p-6">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center border border-[#22C55E]/40 bg-[#22C55E]/10 text-[#22C55E]">
              <Users size={16} />
            </div>
            <h3 className="text-base font-black text-foreground">Join a team</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1 text-muted-foreground transition hover:bg-muted/40 hover:text-foreground"
          >
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="mt-3 border border-rose-500/25 bg-rose-500/10 p-2.5 text-sm text-rose-600 dark:text-rose-400">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="team-invite-code"
              className="mb-1.5 block text-sm font-semibold text-muted-foreground"
            >
              Team code
            </label>
            <div className="relative">
              <input
                id="team-invite-code"
                type="text"
                required
                maxLength={8}
                placeholder="e.g. SUP-342"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="w-full border border-border bg-muted/20 px-3.5 py-3 text-center text-lg font-black tracking-widest text-foreground uppercase placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-muted-foreground focus:border-[#22C55E] focus:outline-none focus:ring-1 focus:ring-[#22C55E]"
              />
              <KeyRound
                size={17}
                className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/50"
              />
            </div>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Ask your coach for your team's code.
            </p>
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={loading || !code.trim()}
            >
              {loading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Joining...</span>
                </>
              ) : (
                <span>Join team</span>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}