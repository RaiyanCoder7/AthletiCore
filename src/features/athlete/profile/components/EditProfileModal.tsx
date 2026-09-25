import { useEffect, useState } from "react";
import { X, Lock, Check } from "lucide-react";

import Button from "@/components/ui/Button";
import { auth } from "@/services/firebase/firebase";
import { getUserProfile, updateUserProfile } from "@/services/firebase/users";

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
}

interface ProfileForm {
  name: string;
  age: string;
  height: string;
  weight: string;
  position: string;
  dominantFoot: string;
  location: string;
}

const emptyForm: ProfileForm = {
  name: "",
  age: "",
  height: "",
  weight: "",
  position: "",
  dominantFoot: "",
  location: "",
};

const inputClass =
  "w-full border border-border bg-muted/20 px-4 py-3 text-sm text-foreground outline-none transition focus:border-[#22C55E] focus:ring-1 focus:ring-[#22C55E]";
const labelClass = "mb-1.5 block text-sm font-semibold text-muted-foreground";

export default function EditProfileModal({
  isOpen,
  onClose,
  onSaved,
}: EditProfileModalProps) {
  const [form, setForm] = useState<ProfileForm>(emptyForm);
  // The squad name is display-only here — it can only change via the
  // verified "Join a team" code flow, never through this form. See the
  // bug note below on why it must never be sent from this component.
  const [currentSquad, setCurrentSquad] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;

    const loadProfile = async () => {
      const user = auth.currentUser;
      if (!user) return;

      try {
        const profile = await getUserProfile(user.uid);

        if (profile) {
          setForm({
            name: String(profile.name ?? ""),
            age: profile.age ? String(profile.age) : "",
            height: profile.height ? String(profile.height) : "",
            weight: profile.weight ? String(profile.weight) : "",
            position: String(profile.position ?? ""),
            dominantFoot: String(profile.dominantFoot ?? ""),
            location: String(profile.location ?? ""),
          });
          setCurrentSquad(profile.teamName || null);
        }
      } catch (err) {
        console.error("Failed to load profile:", err);
        setError("Unable to load profile.");
      }
    };

    loadProfile();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const user = auth.currentUser;
    if (!user) {
      setError("You must be logged in.");
      return;
    }

    let category: "FWD" | "MID" | "DEF" | "GK" = "MID";
    if (form.position === "Striker" || form.position === "Winger") {
      category = "FWD";
    } else if (form.position === "Defender") {
      category = "DEF";
    } else if (form.position === "Goalkeeper") {
      category = "GK";
    }

    try {
      setLoading(true);
      setError("");

      // BUG FIX: this used to also send `team: form.team.trim()` from a
      // freely-editable text input, even though the UI labeled it
      // "read-only, join via code." That let an athlete set any team name
      // they liked, which then displayed with a "verified" checkmark
      // elsewhere in the profile — with zero real connection to an actual
      // team or coach. Team membership now only ever changes through the
      // verified "Join a team" code flow, never through this form.
      await updateUserProfile(user.uid, {
        name: form.name.trim(),
        age: form.age ? Number(form.age) : 20,
        height: form.height ? Number(form.height) : 180,
        weight: form.weight ? Number(form.weight) : 75,
        position: form.position || "Midfielder",
        category,
        dominantFoot: form.dominantFoot || "Right",
        location: form.location.trim(),
      });

      onSaved();
      onClose();
    } catch (err) {
      console.error("Failed to update profile:", err);
      setError("Unable to save profile. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
      <div className="w-full max-w-2xl border border-border bg-card">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <div>
            <h2 className="text-lg font-black text-foreground">Edit profile</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Update your details and personal information
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 text-muted-foreground transition hover:bg-muted/40 hover:text-foreground"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="max-h-[70vh] overflow-y-auto p-6">
          {error && (
            <div className="mb-5 border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-400">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {/* Name */}
            <div className="sm:col-span-2">
              <label className={labelClass}>Full name</label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                className={inputClass}
              />
            </div>

            {/* Age */}
            <div>
              <label className={labelClass}>Age</label>
              <input
                name="age"
                type="number"
                min="1"
                max="100"
                value={form.age}
                onChange={handleChange}
                required
                className={inputClass}
              />
            </div>

            {/* Height */}
            <div>
              <label className={labelClass}>Height (cm)</label>
              <input
                name="height"
                type="number"
                min="50"
                max="250"
                value={form.height}
                onChange={handleChange}
                required
                className={inputClass}
              />
            </div>

            {/* Weight */}
            <div>
              <label className={labelClass}>Weight (kg)</label>
              <input
                name="weight"
                type="number"
                min="20"
                max="300"
                value={form.weight}
                onChange={handleChange}
                required
                className={inputClass}
              />
            </div>

            {/* Position */}
            <div>
              <label className={labelClass}>Position</label>
              <select
                name="position"
                value={form.position}
                onChange={handleChange}
                required
                className={inputClass}
              >
                <option value="">Select position</option>
                <option value="Goalkeeper">Goalkeeper</option>
                <option value="Defender">Defender</option>
                <option value="Midfielder">Midfielder</option>
                <option value="Winger">Winger</option>
                <option value="Striker">Striker</option>
              </select>
            </div>

            {/* Current squad — read-only display, not an editable field */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className={labelClass + " mb-0"}>Current team</span>
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Lock size={12} /> Join with a code
                </span>
              </div>

              <div className="flex items-center border border-dashed border-border bg-muted/10 px-4 py-3 text-sm">
                {currentSquad ? (
                  <span className="font-bold text-foreground">{currentSquad}</span>
                ) : (
                  <span className="italic text-muted-foreground">
                    Not on a team yet — use &quot;Join a team&quot; on your profile
                  </span>
                )}
              </div>
            </div>

            {/* Dominant Foot */}
            <div>
              <label className={labelClass}>Dominant foot</label>
              <select
                name="dominantFoot"
                value={form.dominantFoot}
                onChange={handleChange}
                required
                className={inputClass}
              >
                <option value="">Select foot</option>
                <option value="Right">Right</option>
                <option value="Left">Left</option>
                <option value="Both">Both</option>
              </select>
            </div>

            {/* Location */}
            <div>
              <label className={labelClass}>Location</label>
              <input
                name="location"
                value={form.location}
                onChange={handleChange}
                required
                placeholder="City, Country"
                className={inputClass}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="mt-8 flex justify-end gap-2 border-t border-border pt-5">
            <Button variant="outline" size="sm" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" disabled={loading}>
              <Check size={16} />
              <span>{loading ? "Saving..." : "Save changes"}</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}