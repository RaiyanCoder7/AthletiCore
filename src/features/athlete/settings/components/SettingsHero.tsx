import { useEffect, useState } from "react";
import { ShieldCheck, Sliders, UserRound, Award } from "lucide-react";
import { auth } from "@/services/firebase/firebase";
import { getUserProfile } from "@/services/firebase/users";

export default function SettingsHero() {
  const [role, setRole] = useState<"athlete" | "coach" | "manager">("athlete");
  const [position, setPosition] = useState<string>("");

  useEffect(() => {
    let isMounted = true;
    const fetchProfile = async () => {
      const user = auth.currentUser;
      if (!user) return;

      try {
        const profile = await getUserProfile(user.uid);
        if (isMounted && profile) {
          const userRole = (profile.role?.toLowerCase() || "athlete") as
            | "athlete"
            | "coach"
            | "manager";
          setRole(userRole);
          setPosition(profile.position || (userRole === "coach" ? "Coach" : "Athlete"));
        }
      } catch (err) {
        console.error("Failed to load user profile for SettingsHero:", err);
      }
    };

    fetchProfile();
    return () => {
      isMounted = false;
    };
  }, []);

  const isCoach = role === "coach";

  return (
    <section className="relative overflow-hidden border border-border border-l-4 border-l-[#22C55E] bg-card p-6 sm:p-8">
      <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 border border-[#22C55E]/30 bg-[#22C55E]/10 px-2.5 py-1 text-xs font-bold text-[#22C55E]">
            <Sliders size={13} />
            <span>{isCoach ? "Coach settings" : "Account settings"}</span>
          </div>

          <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl lg:text-4xl">
            {isCoach ? "Set up your squad and account." : "Set up your account."}
          </h1>

          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
            {isCoach
              ? "Manage your profile, default training settings, notifications and account security."
              : "Manage your profile, training preferences, notifications and account security."}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-px border border-border bg-border lg:w-100">
          <div className="bg-card p-4">
            <div className="flex h-9 w-9 items-center justify-center border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]">
              {isCoach ? <Award size={17} /> : <UserRound size={17} />}
            </div>
            <p className="mt-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {isCoach ? "Role" : "Profile"}
            </p>
            <p className="mt-0.5 truncate text-sm font-bold text-foreground">
              {position || (isCoach ? "Coach" : "Athlete")}
            </p>
          </div>

          <div className="bg-card p-4">
            <div className="flex h-9 w-9 items-center justify-center border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]">
              <ShieldCheck size={17} />
            </div>
            <p className="mt-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Security
            </p>
            <p className="mt-0.5 text-sm font-bold text-foreground">Protected</p>
          </div>
        </div>
      </div>
    </section>
  );
}