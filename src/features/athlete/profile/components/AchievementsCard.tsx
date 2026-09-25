import { useEffect, useState } from "react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import Button from "@/components/ui/Button";

import {
  Trophy,
  Medal,
  Award,
  Star,
  Plus,
  Pencil,
  Trash2,
  X,
  Check,
} from "lucide-react";

import { auth } from "@/services/firebase/firebase";

import {
  createAthleteAchievement,
  updateAthleteAchievement,
  deleteAthleteAchievement,
  getAthleteAchievements,
  type AthleteAchievement,
} from "@/services/firebase/profile";

const emptyForm = {
  title: "",
  description: "",
  type: "trophy" as AthleteAchievement["type"],
  date: "",
};

const iconMap = {
  trophy: Trophy,
  medal: Medal,
  award: Award,
  star: Star,
};

const inputClass =
  "w-full border border-border bg-muted/20 px-4 py-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-[#22C55E] focus:ring-1 focus:ring-[#22C55E]";
const labelClass = "mb-1.5 block text-sm font-semibold text-muted-foreground";

export default function AchievementsCard() {
  const [achievements, setAchievements] = useState<AthleteAchievement[]>([]);

  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAchievement, setEditingAchievement] =
    useState<AthleteAchievement | null>(null);

  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const loadAchievements = async () => {
    const user = auth.currentUser;

    if (!user) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const data = await getAthleteAchievements(user.uid);
      setAchievements(data);
    } catch (error) {
      console.error("Failed to load achievements:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      void loadAchievements();
    }, 0);

    return () => clearTimeout(timeoutId);
  }, []);

  const openAddModal = () => {
    setEditingAchievement(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEditModal = (achievement: AthleteAchievement) => {
    setEditingAchievement(achievement);
    setForm({
      title: achievement.title ?? "",
      description: achievement.description ?? "",
      type: achievement.type ?? "trophy",
      date: achievement.date ?? "",
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingAchievement(null);
    setForm(emptyForm);
  };

  const handleSave = async () => {
    const user = auth.currentUser;
    if (!user) return;

    if (!form.title.trim()) {
      alert("Please enter an achievement title.");
      return;
    }

    try {
      setSaving(true);

      const data = {
        title: form.title.trim(),
        description: form.description.trim(),
        type: form.type,
        date: form.date,
      };

      if (editingAchievement) {
        await updateAthleteAchievement(user.uid, editingAchievement.id, data);
      } else {
        await createAthleteAchievement(user.uid, data);
      }

      await loadAchievements();
      closeModal();
    } catch (error) {
      console.error("Failed to save achievement:", error);
      alert("Failed to save achievement. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (achievementId: string) => {
    const user = auth.currentUser;
    if (!user) return;

    const confirmed = window.confirm("Delete this achievement?");
    if (!confirmed) return;

    try {
      await deleteAthleteAchievement(user.uid, achievementId);
      setAchievements((current) =>
        current.filter((achievement) => achievement.id !== achievementId)
      );
    } catch (error) {
      console.error("Failed to delete achievement:", error);
      alert("Failed to delete achievement. Please try again.");
    }
  };

  return (
    <>
      <DashboardCard accent="emerald">
        <div className="flex items-start justify-between gap-4">
          <SectionHeading title="Achievements" subtitle="Your career highlights" />

          <Button variant="primary" size="sm" onClick={openAddModal}>
            <Plus size={16} />
            <span>Add</span>
          </Button>
        </div>

        <div className="mt-4">
          {loading ? (
            <div className="border border-dashed border-border p-8 text-center">
              <p className="text-sm text-muted-foreground">Loading achievements...</p>
            </div>
          ) : achievements.length === 0 ? (
            <div className="border border-dashed border-border p-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]">
                <Trophy size={22} />
              </div>
              <h4 className="mt-4 text-base font-bold text-foreground">No achievements yet</h4>
              <p className="mt-1 text-sm text-muted-foreground">
                Add your achievements to build your profile.
              </p>
              <div className="mt-5 flex justify-center">
                <Button variant="primary" size="sm" onClick={openAddModal}>
                  Add your first achievement
                </Button>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {achievements.map((achievement) => {
                const Icon = iconMap[achievement.type ?? "trophy"] ?? Trophy;

                return (
                  <li key={achievement.id} className="flex items-center justify-between gap-4 py-4">
                    <div className="flex min-w-0 items-center gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]">
                        <Icon size={19} />
                      </div>

                      <div className="min-w-0">
                        <h4 className="text-base font-bold text-foreground">
                          {achievement.title}
                        </h4>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          {achievement.description || "Achievement unlocked"}
                        </p>
                        {achievement.date && (
                          <p className="mt-0.5 text-xs text-muted-foreground/70">
                            {achievement.date}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(achievement)}
                        aria-label="Edit achievement"
                        className="p-2 text-muted-foreground transition hover:bg-muted/60 hover:text-foreground"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(achievement.id)}
                        aria-label="Delete achievement"
                        className="p-2 text-muted-foreground transition hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </li>
                );
              })}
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
                  {editingAchievement ? "Edit achievement" : "Add achievement"}
                </h3>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {editingAchievement ? "Update the details." : "Add it to your profile."}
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
                <label className={labelClass}>Title</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. University Championship Winner"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe the achievement..."
                  rows={3}
                  className={`${inputClass} resize-none`}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Type</label>
                  <select
                    value={form.type}
                    onChange={(e) =>
                      setForm({ ...form, type: e.target.value as AthleteAchievement["type"] })
                    }
                    className={inputClass}
                  >
                    <option value="trophy">Trophy</option>
                    <option value="medal">Medal</option>
                    <option value="award">Award</option>
                    <option value="star">Star</option>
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
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-border pt-4">
              <Button variant="outline" size="sm" onClick={closeModal} disabled={saving}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleSave} disabled={saving}>
                <Check size={16} />
                <span>{saving ? "Saving..." : "Save achievement"}</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}