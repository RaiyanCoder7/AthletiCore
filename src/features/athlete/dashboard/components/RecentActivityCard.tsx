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

interface ActivityItem {
  id: string;
  workout: string;
  when: string;
  kind: "completed" | "upcoming";
}

export default function RecentActivityCard() {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadRecentActivity = async () => {
      const user = auth.currentUser;

      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const sessions = await getTrainingSessions(user.uid);

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const recentActivities: ActivityItem[] = [];

        // Completed workouts
        const completedSessions = sessions
          .filter((session) => session.status === "Completed")
          .sort((a, b) => b.date.localeCompare(a.date))
          .slice(0, 2);

        completedSessions.forEach((session) => {
          recentActivities.push({
            id: `completed-${session.id}`,
            workout: session.workout,
            when: formatActivityDate(session.date),
            kind: "completed",
          });
        });

        // Upcoming workout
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
          .slice(0, 1);

        upcomingSessions.forEach((session) => {
          recentActivities.push({
            id: `upcoming-${session.id}`,
            workout: session.workout,
            when: formatActivityDate(session.date),
            kind: "upcoming",
          });
        });

        // Keep a maximum of 3 items
        setActivities(recentActivities.slice(0, 3));
      } catch (error) {
        console.error("Failed to load recent activity:", error);
      } finally {
        setLoading(false);
      }
    };

    loadRecentActivity();
  }, []);

  return (
    <DashboardCard accent="emerald">
      <SectionHeading
        title="Recent activity"
        subtitle="Your latest sessions and what is next"
      />

      {loading ? (
        <ListSkeleton />
      ) : activities.length === 0 ? (
        <EmptyState
          title="No activity yet"
          text="Log your first session and it will show up here."
          to="/training"
          cta="Log a session"
        />
      ) : (
        <ul className="divide-y divide-border">
          {activities.map((activity) => (
            <MatchRow
              key={activity.id}
              lead={activity.when}
              title={activity.workout}
              tag={
                <StatusTag tone={activity.kind === "completed" ? "done" : "next"}>
                  {activity.kind === "completed" ? "Completed" : "Up next"}
                </StatusTag>
              }
            />
          ))}
        </ul>
      )}
    </DashboardCard>
  );
}

/* --------------------------------
   Date Formatting
-------------------------------- */

function formatActivityDate(dateString: string) {
  const date = new Date(`${dateString}T00:00:00`);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.getTime() === today.getTime()) return "Today";
  if (date.getTime() === yesterday.getTime()) return "Yesterday";

  const difference = today.getTime() - date.getTime();
  const days = Math.floor(difference / (1000 * 60 * 60 * 24));

  if (days > 0 && days < 7) return `${days} days ago`;

  return date.toLocaleDateString("en-US", { day: "numeric", month: "short" });
}