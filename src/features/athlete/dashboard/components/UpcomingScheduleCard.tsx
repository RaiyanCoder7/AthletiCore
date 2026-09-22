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

export default function UpcomingScheduleCard() {
  const [schedule, setSchedule] = useState<TrainingSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSchedule = async () => {
      const user = auth.currentUser;

      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const sessions = await getTrainingSessions(user.uid);

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const upcomingSessions = sessions
          .filter((session) => {
            const sessionDate = new Date(`${session.date}T00:00:00`);

            return (
              sessionDate >= today &&
              session.status !== "Completed" &&
              session.status !== "Rest"
            );
          })
          .sort((a, b) => {
            const dateComparison = a.date.localeCompare(b.date);
            if (dateComparison !== 0) return dateComparison;
            return a.time.localeCompare(b.time);
          })
          .slice(0, 3);

        setSchedule(upcomingSessions);
      } catch (error) {
        console.error("Failed to load upcoming schedule:", error);
      } finally {
        setLoading(false);
      }
    };

    loadSchedule();
  }, []);

  return (
    <DashboardCard accent="emerald">
      <SectionHeading
        title="Upcoming schedule"
        subtitle="Your next training sessions"
      />

      {loading ? (
        <ListSkeleton />
      ) : schedule.length === 0 ? (
        <EmptyState
          title="No upcoming sessions"
          text="Plan your next session so you always know what is coming."
          to="/training"
          cta="Plan a session"
        />
      ) : (
        <ul className="divide-y divide-border">
          {schedule.map((item) => (
            <MatchRow
              key={item.id}
              lead={item.day}
              leadNote={item.time}
              title={item.workout}
              subtitle={item.type}
              tag={item.duration ? <StatusTag>{item.duration}</StatusTag> : undefined}
            />
          ))}
        </ul>
      )}
    </DashboardCard>
  );
}