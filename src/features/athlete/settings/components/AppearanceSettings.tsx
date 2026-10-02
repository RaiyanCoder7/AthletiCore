import { useEffect, useState } from "react";
import { Check, CheckCircle2, Loader2, Monitor, Moon, Save, Sun } from "lucide-react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import Button from "@/components/ui/Button";

import { auth } from "@/services/firebase/firebase";
import { getUserProfile, updateUserProfile } from "@/services/firebase/users";
import { applyTheme, getStoredTheme, type Theme } from "@/services/theme";

const themes: { name: Theme; description: string; icon: typeof Moon }[] = [
  { name: "Dark", description: "Low-light, easier on the eyes at night", icon: Moon },
  { name: "Light", description: "Bright layout for daytime use", icon: Sun },
  { name: "System", description: "Matches your device's setting", icon: Monitor },
];

export default function AppearanceSettings() {
  const [selectedTheme, setSelectedTheme] = useState<Theme>(getStoredTheme());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadAppearance = async () => {
      const user = auth.currentUser;

      if (!user) {
        if (isMounted) setLoading(false);
        applyTheme(getStoredTheme());
        return;
      }

      try {
        const profile = await getUserProfile(user.uid);
        if (!isMounted) return;

        const savedTheme = profile?.appearance;

        if (savedTheme === "Dark" || savedTheme === "Light" || savedTheme === "System") {
          setSelectedTheme(savedTheme);
          applyTheme(savedTheme);
        } else {
          applyTheme(getStoredTheme());
        }
      } catch (error) {
        console.error("Failed to load appearance preference:", error);
        applyTheme(getStoredTheme());
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadAppearance();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleThemeSelect = (theme: Theme) => {
    setSelectedTheme(theme);
    setMessage("");
    applyTheme(theme);
    window.dispatchEvent(new CustomEvent("athleticore-theme-change", { detail: theme }));
  };

  const handleSave = async () => {
    const user = auth.currentUser;

    if (!user) {
      setMessage("You must be logged in to save settings.");
      return;
    }

    try {
      setSaving(true);
      setMessage("");

      await updateUserProfile(user.uid, { appearance: selectedTheme });

      applyTheme(selectedTheme);
      window.dispatchEvent(new CustomEvent("athleticore-theme-change", { detail: selectedTheme }));

      setMessage("Appearance saved.");
    } catch (error) {
      console.error("Failed to save appearance settings:", error);
      setMessage("Unable to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section>
      <SectionHeading title="Appearance" subtitle="Choose how Athleticore looks" />

      <DashboardCard accent="emerald" className="mt-6">
        {message && (
          <div className="mb-5 flex items-start gap-3 border border-[#22C55E]/30 bg-[#22C55E]/10 px-4 py-3 text-sm text-emerald-700 dark:text-[#22C55E]">
            <CheckCircle2 className="mt-0.5 shrink-0" size={16} />
            <span>{message}</span>
          </div>
        )}

        {loading ? (
          <div className="grid gap-4 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="h-40 animate-pulse border border-border bg-muted/10 p-5" />
            ))}
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-3">
              {themes.map((theme) => {
                const Icon = theme.icon;
                const isSelected = selectedTheme === theme.name;

                return (
                  <button
                    key={theme.name}
                    type="button"
                    onClick={() => handleThemeSelect(theme.name)}
                    className={`relative flex flex-col justify-between border p-5 text-left transition ${
                      isSelected ? "border-[#22C55E] bg-[#22C55E]/5" : "border-border bg-muted/10 hover:bg-muted/30"
                    }`}
                  >
                    {isSelected && (
                      <div className="absolute right-4 top-4 flex h-5 w-5 items-center justify-center bg-[#22C55E] text-black">
                        <Check size={13} strokeWidth={3} />
                      </div>
                    )}

                    <div>
                      <div
                        className={`flex h-10 w-10 items-center justify-center border ${
                          isSelected ? "border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]" : "border-border text-muted-foreground"
                        }`}
                      >
                        <Icon size={19} />
                      </div>

                      <h3 className="mt-4 text-base font-bold text-foreground">{theme.name}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{theme.description}</p>
                    </div>
                  </button>
                );
              })}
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