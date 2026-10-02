import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, ChevronDown, Loader2, Mail, Phone, Save, Shield, UserRound } from "lucide-react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import Button from "@/components/ui/Button";

import { auth } from "@/services/firebase/firebase";
import { getUserProfile, updateUserProfile } from "@/services/firebase/users";

export default function ProfileSettings() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<"athlete" | "coach" | "manager">("athlete");
  const [position, setPosition] = useState("");
  const [bio, setBio] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      const user = auth.currentUser;

      if (!user) {
        if (isMounted) {
          setError("You must be logged in to view your profile.");
          setLoading(false);
        }
        return;
      }

      try {
        const profile = await getUserProfile(user.uid);

        if (!isMounted) return;

        if (profile) {
          const userRole = (profile.role?.toLowerCase() || "athlete") as "athlete" | "coach" | "manager";
          setRole(userRole);
          setName(profile.name || user.displayName || "");
          setEmail(profile.email || user.email || "");
          setPhone(profile.phone || "");
          setPosition(profile.position || (userRole === "coach" ? "Head Coach" : "Athlete"));
          setBio(profile.bio || "");
        } else {
          setName(user.displayName || "");
          setEmail(user.email || "");
          setPosition("Athlete");
        }
      } catch (err) {
        console.error("Failed to load profile:", err);
        if (isMounted) {
          setError("Unable to load your profile. Please try again.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSave = async () => {
    const user = auth.currentUser;

    if (!user) {
      setError("You must be logged in to save your profile.");
      return;
    }

    if (!name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      // "role" used to be passed here too, with a comment claiming it
      // "preserves the role in Firestore" — but updateUserProfile already
      // strips role from every update (and the security rules block it
      // regardless), so it was a dead parameter doing nothing. Removed for
      // clarity; the role genuinely never changes through this form.
      await updateUserProfile(user.uid, {
        name: name.trim(),
        position,
        phone: phone.trim(),
        bio: bio.trim(),
      });

      setSuccess("Profile updated.");
    } catch (err) {
      console.error("Failed to update profile:", err);
      setError("Unable to save your profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const isCoach = role === "coach";

  return (
    <section>
      <SectionHeading title="Profile" subtitle="Update your personal details" />

      <DashboardCard accent="emerald" className="mt-6">
        {error && (
          <div className="mb-5 flex items-start gap-3 border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-400">
            <AlertCircle className="mt-0.5 shrink-0" size={16} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-5 flex items-start gap-3 border border-[#22C55E]/30 bg-[#22C55E]/10 px-4 py-3 text-sm text-emerald-700 dark:text-[#22C55E]">
            <CheckCircle2 className="mt-0.5 shrink-0" size={16} />
            <span>{success}</span>
          </div>
        )}

        {loading ? (
          <div className="space-y-6">
            <div className="grid gap-5 md:grid-cols-2">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="space-y-2">
                  <div className="h-3.5 w-24 animate-pulse bg-muted/50" />
                  <div className="h-11 w-full animate-pulse bg-muted/30" />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-muted-foreground">
                  Full name <span className="text-rose-600 dark:text-rose-400">*</span>
                </label>
                <div className="relative">
                  <UserRound size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/70" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    disabled={saving}
                    className="w-full border border-border bg-muted/20 py-3 pl-10 pr-4 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-[#22C55E] focus:ring-1 focus:ring-[#22C55E] disabled:opacity-50"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="block text-sm font-semibold text-muted-foreground">Email</label>
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Shield size={11} />
                    Managed by login
                  </span>
                </div>
                <div className="relative">
                  <Mail size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/50" />
                  <input
                    type="email"
                    value={email}
                    disabled
                    className="w-full cursor-not-allowed border border-border bg-muted/10 py-3 pl-10 pr-4 text-sm text-muted-foreground outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-muted-foreground">Phone</label>
                <div className="relative">
                  <Phone size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/70" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. +91 98765 43210"
                    disabled={saving}
                    className="w-full border border-border bg-muted/20 py-3 pl-10 pr-4 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-[#22C55E] focus:ring-1 focus:ring-[#22C55E] disabled:opacity-50"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="block text-sm font-semibold text-muted-foreground">
                    {isCoach ? "Role" : "Position"}
                  </label>
                  <span className="inline-flex items-center gap-1 border border-[#22C55E]/30 bg-[#22C55E]/10 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-[#22C55E]">
                    <Shield size={10} />
                    {role}
                  </span>
                </div>

                <div className="relative">
                  <select
                    value={position}
                    onChange={(e) => setPosition(e.target.value)}
                    disabled={saving}
                    className="w-full appearance-none border border-border bg-muted/20 py-3 pl-4 pr-10 text-sm text-foreground outline-none transition focus:border-[#22C55E] focus:ring-1 focus:ring-[#22C55E] disabled:opacity-50"
                  >
                    {isCoach ? (
                      <>
                        <option value="Head Coach">Head Coach</option>
                        <option value="Assistant Coach">Assistant Coach</option>
                        <option value="Tactical Analyst">Tactical Analyst</option>
                        <option value="Conditioning Coach">Conditioning Coach</option>
                        <option value="Goalkeeping Coach">Goalkeeping Coach</option>
                      </>
                    ) : (
                      <>
                        <option value="Athlete">Athlete</option>
                        <option value="Goalkeeper">Goalkeeper</option>
                        <option value="Defender">Defender</option>
                        <option value="Midfielder">Midfielder</option>
                        <option value="Forward">Forward</option>
                      </>
                    )}
                  </select>
                  <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/70" />
                </div>
              </div>
            </div>

            <div className="mt-5">
              <label className="mb-1.5 block text-sm font-semibold text-muted-foreground">Bio</label>
              <textarea
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                disabled={saving}
                placeholder={
                  isCoach
                    ? "Coaching background, licenses, or focus areas..."
                    : "Tell us about your athletic journey or current goals..."
                }
                className="w-full resize-none border border-border bg-muted/20 p-4 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-[#22C55E] focus:ring-1 focus:ring-[#22C55E] disabled:opacity-50"
              />
            </div>

            <div className="mt-6 flex justify-end border-t border-border pt-5">
              <Button variant="primary" size="sm" onClick={handleSave} disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    <span>Save</span>
                  </>
                )}
              </Button>
            </div>
          </>
        )}
      </DashboardCard>
    </section>
  );
}