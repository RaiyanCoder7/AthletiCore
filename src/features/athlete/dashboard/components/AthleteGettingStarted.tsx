import { useEffect, useState } from "react";

import GettingStartedCard, { type ChecklistStep } from "@/components/ui/GettingStartedCard";
import { useAuth } from "@/app/providers/useAuth";
import { getUserProfile } from "@/services/firebase/users";
import { getGoals } from "@/services/firebase/goals";
import { getTrainingSessions } from "@/services/firebase/training";
import { getLatestPerformanceTest } from "@/services/firebase/performance";

interface Progress {
  joinedTeam: boolean;
  hasGoal: boolean;
  hasSession: boolean;
  hasTest: boolean;
}

/**
 * The athlete's checklist. It works out what is done by looking at the
 * athlete's real data, so it can never show progress that did not happen.
 * A step that fails to load simply shows as not done.
 */
export default function AthleteGettingStarted() {
  const { user } = useAuth();
  const uid = user?.uid;

  // null while loading, so nothing flashes on screen first.
  const [progress, setProgress] = useState<Progress | null>(null);

  useEffect(() => {
    if (!uid) return;

    let active = true;

    const load = async () => {
      const [profile, goals, sessions, test] = await Promise.allSettled([
        getUserProfile(uid),
        getGoals(uid),
        getTrainingSessions(uid),
        getLatestPerformanceTest(uid),
      ]);

      if (!active) return;

      setProgress({
        joinedTeam: profile.status === "fulfilled" && Boolean(profile.value?.teamId),
        hasGoal: goals.status === "fulfilled" && goals.value.length > 0,
        hasSession: sessions.status === "fulfilled" && sessions.value.length > 0,
        hasTest: test.status === "fulfilled" && Boolean(test.value),
      });
    };

    void load();

    return () => {
      active = false;
    };
  }, [uid]);

  if (!uid || !progress) return null;

  const steps: ChecklistStep[] = [
    {
      id: "team",
      title: "Join your coach's team",
      description:
        "Ask your coach for the team code, then enter it on your profile. You'll see the sessions they plan.",
      done: progress.joinedTeam,
      to: "/profile",
      actionLabel: "Enter team code",
    },
    {
      id: "goal",
      title: "Set your first goal",
      description: "Pick something to work towards, like a sprint time or sessions per week.",
      done: progress.hasGoal,
      to: "/goals",
      actionLabel: "Set a goal",
    },
    {
      id: "session",
      title: "Add a training session",
      description: "Log what you do so you can see your week at a glance.",
      done: progress.hasSession,
      to: "/training",
      actionLabel: "Add session",
    },
    {
      id: "test",
      title: "Record a performance test",
      description: "This unlocks AI insights on what to work on next.",
      done: progress.hasTest,
      to: "/analytics",
      actionLabel: "Record test",
    },
  ];

  return (
    <GettingStartedCard
      title="Get started"
      subtitle="A few steps to get the most out of AthletiCore"
      steps={steps}
      storageKey={`athleticore_getting_started_athlete_${uid}`}
    />
  );
}