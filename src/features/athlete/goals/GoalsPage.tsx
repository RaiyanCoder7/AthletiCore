import { useCallback, useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";

import GoalsHero from "./components/GoalsHero";
import GoalStatsGrid from "./components/GoalStatsGrid";
import ActiveGoals from "./components/ActiveGoals";
import CompletedGoals from "./components/CompletedGoals";
import CreateGoalCard from "./components/CreateGoalCard";

import { auth } from "@/services/firebase/firebase";
import { getGoals } from "@/services/firebase/goals";
import type { Goal } from "@/services/firebase/goals";

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([]);
  // Starts true so the first load shows the loading state. It is never set
  // back to true on a refresh, so creating or updating a goal no longer
  // flashes every section back to "Loading..." — the existing goals stay on
  // screen until the new data arrives.
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const loadGoals = useCallback(async () => {
    const user = auth.currentUser;

    if (!user) {
      setGoals([]);
      setLoading(false);
      return;
    }

    try {
      setLoadError(false);
      const data = await getGoals(user.uid);
      setGoals(data);
    } catch (error) {
      console.error("Failed to load goals:", error);
      // Without this, a failed load looks exactly like "you have no goals".
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadGoals);
  }, [loadGoals]);

  return (
    <div className="space-y-8">
      <GoalsHero goals={goals} />

      {loadError && (
        <div className="flex items-start gap-3 border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-400">
          <AlertCircle className="mt-0.5 shrink-0" size={16} />
          <span>
            We couldn&apos;t load your goals. Check your connection and refresh the page.
          </span>
        </div>
      )}

      <GoalStatsGrid goals={goals} loading={loading} />

      <ActiveGoals goals={goals} loading={loading} onUpdated={loadGoals} />

      <CompletedGoals goals={goals} loading={loading} />

      <div id="create-goal">
        <CreateGoalCard onCreated={loadGoals} />
      </div>
    </div>
  );
}