import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { auth } from "@/services/firebase/firebase";
import { getUserProfile } from "@/services/firebase/users";

interface UserProfile {
  name?: string;
  position?: string;
  team?: string;
}

// Cut bottom-right corner: a common sports-brand shape.
const CUT_CORNER =
  "[clip-path:polygon(0_0,100%_0,100%_calc(100%_-_12px),calc(100%_-_12px)_100%,0_100%)]";

export default function HeroSection() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    const loadProfile = async () => {
      const user = auth.currentUser;
      if (!user) return;

      try {
        const data = await getUserProfile(user.uid);
        setProfile(data as UserProfile | null);
      } catch (error) {
        console.error("Failed to load hero profile:", error);
      }
    };

    loadProfile();
  }, []);

  /* --------------------------------
      Greeting
  -------------------------------- */
  const currentHour = new Date().getHours();
  const greeting =
    currentHour < 12
      ? "Good morning"
      : currentHour < 17
      ? "Good afternoon"
      : "Good evening";

  const firstName = profile?.name?.trim().split(" ")[0] || "Athlete";

  return (
    <section className="relative isolate overflow-hidden border border-l-4 border-border border-l-[#22C55E] bg-[#070B0E] text-white">
      {/* Photo, darkened so the text stays readable */}
      <img
        src="https://images.pexels.com/photos/3621104/pexels-photo-3621104.jpeg?auto=compress&cs=tinysrgb&w=1600"
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        crossOrigin="anonymous"
        className="absolute inset-0 -z-20 h-full w-full object-cover object-[center_30%] opacity-45"
        onError={(e) => {
          e.currentTarget.style.display = "none";
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-r from-[#070B0E] via-[#070B0E]/75 to-transparent"
      />

      <div className="flex flex-col gap-8 px-6 py-10 sm:px-10 sm:py-14 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-[#22C55E]">
            {greeting}, {firstName}
          </p>

          <h1 className="mt-2 text-4xl font-black uppercase italic leading-[0.95] tracking-tight sm:text-6xl">
            Ready to train?
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-neutral-300">
            Log today&apos;s session, check your recovery and see how your week is
            shaping up.
          </p>

          {(profile?.position || profile?.team) && (
            <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold">
              {profile?.position && (
                <span className="border border-white/25 bg-white/5 px-2.5 py-1 text-neutral-200">
                  {profile.position}
                </span>
              )}
              {profile?.team && (
                <span className="border border-white/25 bg-white/5 px-2.5 py-1 text-neutral-200">
                  {profile.team}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/training")}
            className={`inline-flex items-center gap-2 bg-[#22C55E] px-7 py-3.5 text-sm font-black uppercase tracking-wide text-black transition hover:bg-[#4ADE80] ${CUT_CORNER}`}
          >
            <Play size={16} fill="currentColor" />
            <span>Start training</span>
          </button>

          <button
            type="button"
            onClick={() => {
              document
                .getElementById("dashboard-performance")
                ?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            className="inline-flex items-center gap-2 border border-white/30 px-7 py-3.5 text-sm font-bold uppercase tracking-wide text-white transition hover:bg-white/10"
          >
            View progress
          </button>
        </div>
      </div>
    </section>
  );
}