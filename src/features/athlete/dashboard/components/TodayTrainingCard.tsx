import { useEffect, useState } from "react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import {
  EmptyState,
  ListSkeleton,
  MatchRow,
  StatusTag,
} from "@/components/ui/MatchList";

import { auth } from "@/services/firebase/firebase";
import { getTrainingSessions } from "@/services/firebase/training";
import type { TrainingSession } from "@/services/firebase/training";

export default function TodayTrainingCard() {
  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadTodayTraining = async () => {
      const user = auth.currentUser;

      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const data = await getTrainingSessions(user.uid);

        const today = new Date();

        const todayString = [
          today.getFullYear(),
          String(today.getMonth() + 1).padStart(2, "0"),
          String(today.getDate()).padStart(2, "0"),
        ].join("-");

        const todaySessions = data.filter(
          (session) =>
            session.date === todayString && session.status !== "Rest"
        );

        setSessions(todaySessions);
      } catch (error) {
        console.error("Failed to load today's training:", error);
      } finally {
        setLoading(false);
      }
    };

    loadTodayTraining();
  }, []);

  return (
    <DashboardCard accent="emerald">
      <SectionHeading
        title="Today's training"
        subtitle="Your scheduled workouts for today"
      />

      {loading ? (
        <ListSkeleton />
      ) : sessions.length === 0 ? (
        <EmptyState
          title="No training scheduled today"
          text="Rest up, or plan a session to keep your week on track."
          to="/training"
          cta="Plan a session"
        />
      ) : (
        <ul className="divide-y divide-border">
          {sessions.map((session) => (
            <MatchRow
              key={session.id}
              lead={session.time}
              title={session.workout}
              subtitle={[session.type, session.duration]
                .filter(Boolean)
                .join(", ")}
              tag={
                <StatusTag tone={session.status === "Completed" ? "done" : "next"}>
                  {session.status}
                </StatusTag>
              }
            />
          ))}
        </ul>
      )}
    </DashboardCard>
  );
}