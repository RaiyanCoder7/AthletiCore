import { MapPin, Shield, Pencil, Users, KeyRound } from "lucide-react";
import { useEffect, useState } from "react";

import DashboardCard from "@/components/ui/DashboardCard";
import Button from "@/components/ui/Button";

import { auth } from "@/services/firebase/firebase";
import { getUserProfile } from "@/services/firebase/users";

import EditProfileModal from "./EditProfileModal";
import JoinTeamModal from "./JoinTeamModal";

interface UserProfile {
  name?: string;
  email?: string;
  role?: string;
  position?: string;
  location?: string;
  teamId?: string;
  teamName?: string;
}

interface ProfileHeaderProps {
  onSaved: () => void;
}

// Cut bottom-right corner, matching the hero banner and buttons elsewhere.
const CUT_CORNER =
  "[clip-path:polygon(0_0,100%_0,100%_calc(100%_-_10px),calc(100%_-_10px)_100%,0_100%)]";

export default function ProfileHeader({ onSaved }: ProfileHeaderProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isJoinOpen, setIsJoinOpen] = useState(false);

  const loadProfile = async () => {
    const user = auth.currentUser;
    if (!user) return;

    const data = await getUserProfile(user.uid);
    if (data) {
      setProfile(data as UserProfile);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const name = profile?.name || auth.currentUser?.displayName || "Athlete";

  // Show a clear "not set" state instead of a made-up real-looking value.
  const position = profile?.position?.trim();
  const location = profile?.location?.trim();
  const squad = profile?.teamName || null;

  const initial = name.charAt(0).toUpperCase();

  return (
    <>
      <DashboardCard accent="emerald">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: avatar + core info */}
          <div className="flex items-center gap-6">
            {/* Avatar: square with a cut corner, brand green */}
            <div
              className={`flex h-24 w-24 shrink-0 items-center justify-center bg-[#22C55E] text-3xl font-black text-black sm:h-28 sm:w-28 ${CUT_CORNER}`}
            >
              {initial}
            </div>

            {/* Info */}
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
                  {name}
                </h1>

                {squad ? (
                  <span className="inline-flex items-center gap-1.5 border border-emerald-600/40 bg-emerald-500/10 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-emerald-700 dark:border-[#22C55E]/50 dark:text-[#22C55E]">
                    {squad}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 border border-border px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    No team yet
                  </span>
                )}
              </div>

              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <Shield size={15} className="shrink-0 text-[#22C55E]" />
                  <span className={position ? "" : "italic text-muted-foreground/70"}>
                    {position || "Position not set"}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <MapPin size={15} className="shrink-0 text-[#22C55E]" />
                  <span className={location ? "" : "italic text-muted-foreground/70"}>
                    {location || "Location not set"}
                  </span>
                </div>

                {squad && (
                  <div className="flex items-center gap-1.5">
                    <Users size={15} className="shrink-0 text-[#22C55E]" />
                    <span>{squad}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right: actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant={squad ? "outline" : "primary"}
              size="sm"
              onClick={() => setIsJoinOpen(true)}
            >
              <KeyRound size={15} />
              <span>{squad ? "Switch team" : "Join a team"}</span>
            </Button>

            <Button variant="outline" size="sm" onClick={() => setIsEditOpen(true)}>
              <Pencil size={15} />
              <span>Edit profile</span>
            </Button>
          </div>
        </div>
      </DashboardCard>

      {/* Edit Profile Modal */}
      <EditProfileModal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        onSaved={() => {
          loadProfile();
          onSaved();
        }}
      />

      {/* Join Team Code Modal */}
      <JoinTeamModal
        isOpen={isJoinOpen}
        onClose={() => setIsJoinOpen(false)}
        onSuccess={() => {
          loadProfile();
          onSaved();
        }}
      />
    </>
  );
}