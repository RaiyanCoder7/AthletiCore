import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, User } from "lucide-react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";

import { auth } from "@/services/firebase/firebase";
import { getUserProfile } from "@/services/firebase/users";

interface PersonalInfo {
  age?: number;
  height?: number;
  weight?: number;
  position?: string;
  teamName?: string;
  dominantFoot?: string;
}

interface PersonalInfoCardProps {
  profileVersion: number;
}

export default function PersonalInfoCard({
  profileVersion,
}: PersonalInfoCardProps) {
  const [profile, setProfile] = useState<PersonalInfo | null>(null);

  useEffect(() => {
    let isMounted = true;
    const loadProfile = async () => {
      const user = auth.currentUser;
      if (!user) return;

      try {
        const data = await getUserProfile(user.uid);
        if (data && isMounted) {
          setProfile(data as PersonalInfo);
        }
      } catch (err) {
        console.error("Failed to load personal info profile:", err);
      }
    };

    loadProfile();
    return () => {
      isMounted = false;
    };
  }, [profileVersion]);

  // Only teamName is trusted here: it can only ever be set by the verified
  // "join a team by code" flow (see EditProfileModal / JoinTeamModal). The
  // old `team` free-text field is no longer written to by any form, but a
  // profile saved before that fix could still have a stale value in it —
  // reading it here would show an unverified name with a "verified" badge.
  const squadName = profile?.teamName || null;

  const personalInfo = [
    { label: "Age", value: profile?.age ? `${profile.age} years` : "Not set" },
    { label: "Height", value: profile?.height ? `${profile.height} cm` : "Not set" },
    { label: "Weight", value: profile?.weight ? `${profile.weight} kg` : "Not set" },
    { label: "Position", value: profile?.position || "Not set" },
    { label: "Team", value: squadName || "Not set", isSquad: true },
    { label: "Dominant foot", value: profile?.dominantFoot || "Not set" },
  ];

  return (
    <DashboardCard accent="emerald">
      <SectionHeading
        title="Personal information"
        subtitle="Your basic details and team"
        action={
          <div className="flex h-10 w-10 items-center justify-center border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]">
            <User size={18} />
          </div>
        }
      />

      <dl className="mt-6 divide-y divide-border">
        {personalInfo.map((item) => {
          const isUnset = item.value === "Not set";

          return (
            <div key={item.label} className="flex items-center justify-between py-3">
              <dt className="text-sm text-muted-foreground">{item.label}</dt>

              <dd>
                {item.isSquad ? (
                  isUnset ? (
                    <span className="inline-flex items-center gap-1.5 border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-xs font-bold text-amber-600 dark:text-amber-400">
                      <AlertCircle size={12} /> No team yet
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 border border-emerald-600/40 bg-emerald-500/10 px-2 py-1 text-xs font-bold text-emerald-700 dark:border-[#22C55E]/50 dark:text-[#22C55E]">
                      <CheckCircle2 size={12} /> {item.value}
                    </span>
                  )
                ) : (
                  <span
                    className={
                      isUnset
                        ? "text-sm italic text-muted-foreground/70"
                        : "text-sm font-bold text-foreground"
                    }
                  >
                    {item.value}
                  </span>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </DashboardCard>
  );
}