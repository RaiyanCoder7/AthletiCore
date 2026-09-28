import {
  collection,
  query,
  where,
  getDoc,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  arrayUnion,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";
import { db, auth } from "./firebase";

export interface CoachAthlete {
  id: string;
  name: string;
  email?: string;
  position?: string;
  category?: "FWD" | "MID" | "DEF" | "GK";
  teamId?: string;
  teamName?: string;
  fitnessScore: number;
  status: "Critical" | "Monitor" | "Optimal";
  availability: "Available" | "Questionable" | "Out";
  clearance?: "Full Clearance" | "Conditional" | "Sidelined";
  age?: number;
  height?: string | number;
  weight?: string | number;
  restingHR?: string | number;
  maxVelocity?: string | number;
  metrics?: {
    speed: number;
    strength: number;
    endurance: number;
    agility: number;
  };
  notes?: Array<{
    id: string;
    date: string;
    text: string;
    author: string;
  }>;
  lastActive?: string;
}

export interface CoachTrainingDoc {
  id?: string;
  title: string;
  squad: string;
  focus: "Conditioning" | "Tactical" | "Recovery" | "Strength";
  intensity: "High" | "Moderate" | "Low";
  date: string;
  time: string;
  duration: string;
  pitch: string;
  coachId: string;
  attendeesCount: number;
  maxSquadSize: number;
  status: "Scheduled" | "In Progress" | "Completed";
  attendance?: Record<string, "Present" | "Late" | "Excused" | "Absent">;
  createdAt?: any;
}

export interface TeamSquadDoc {
  id?: string;
  name: string;
  division: string;
  athleteCount: number;
  avgReadiness: number;
  formation: string;
  homeGround: string;
  coachId: string;
  inviteCode?: string;
  athleteIds?: string[];
  nextFixture?: {
    opponent: string;
    date: string;
    competition: string;
  };
  createdAt?: any;
}

export interface AthleteGoalDoc {
  id: string;
  title: string;
  category?: string;
  targetDate?: string;
  progress: number;
  status: "In Progress" | "Completed" | "Pending Review";
  notes?: string;
}

export interface AthleteAchievementDoc {
  id: string;
  title: string;
  description?: string;
  dateEarned?: string;
  category?: "Speed" | "Endurance" | "Matchday" | "Milestone" | "Discipline";
}

/* --------------------------------------------------------------------------
   ATHLETES
-------------------------------------------------------------------------- */
export function subscribeToAthletes(
  callback: (athletes: CoachAthlete[]) => void,
  onError?: (err: Error) => void
) {
  const coachId = auth.currentUser?.uid;

  if (!coachId) {
    const error = new Error("You must be signed in as a coach.");
    onError?.(error);
    return () => {};
  }

  // IMPORTANT: access is scoped to athletes explicitly connected to this coach.
  // Firestore rules must enforce the same relationship server-side.
  const q = query(
    collection(db, "users"),
    where("role", "==", "athlete"),
    where("coachIds", "array-contains", coachId)
  );

  return onSnapshot(
    q,
    (snap) => {
      const athletes: CoachAthlete[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        const fitnessScore = Number(d.fitnessScore ?? d.readinessScore ?? 0);
        let status: "Critical" | "Monitor" | "Optimal" = "Optimal";
        if (fitnessScore < 65) status = "Critical";
        else if (fitnessScore < 75) status = "Monitor";

        return {
          id: docSnap.id,
          name: d.name || "Athlete",
          email: d.email,
          position: d.position || "Flex",
          category: d.category || "MID",
          teamId: d.teamId,
          teamName: d.teamName,
          fitnessScore,
          status: d.status || status,
          clearance:
            d.clearance ||
            (status === "Critical"
              ? "Sidelined"
              : status === "Monitor"
              ? "Conditional"
              : "Full Clearance"),
          availability:
            d.availability ||
            (status === "Critical"
              ? "Out"
              : status === "Monitor"
              ? "Questionable"
              : "Available"),
          age: d.age,
          height: d.height != null ? `${d.height} cm` : undefined,
          weight: d.weight != null ? `${d.weight} kg` : undefined,
          restingHR: d.restingHR != null ? `${d.restingHR} bpm` : undefined,
          maxVelocity: d.maxVelocity != null ? `${d.maxVelocity} km/h` : undefined,
          metrics: {
            speed: Number(d.metrics?.speed ?? 0),
            strength: Number(d.metrics?.strength ?? 0),
            endurance: Number(d.metrics?.endurance ?? 0),
            agility: Number(d.metrics?.agility ?? 0),
          },
          notes: d.notes || [],
          lastActive: d.lastActive,
        };
      });

      callback(athletes);
    },
    (err) => {
      onError?.(err);
      if (!onError) console.error("subscribeToAthletes error:", err);
    }
  );
}

export async function getCoachAthleteDetail(
  athleteId: string
): Promise<CoachAthlete | null> {
  const coachId = auth.currentUser?.uid;
  if (!coachId) throw new Error("You must be signed in as a coach.");

  const snap = await getDoc(doc(db, "users", athleteId));
  if (!snap.exists()) return null;
  const d = snap.data();
  const fitnessScore = d.fitnessScore ?? d.readinessScore ?? 85;
  let status: "Critical" | "Monitor" | "Optimal" = "Optimal";
  if (fitnessScore < 65) status = "Critical";
  else if (fitnessScore < 75) status = "Monitor";

  return {
    id: snap.id,
    name: d.name || "Athlete",
    email: d.email,
    position: d.position || "Center Midfielder",
    category: d.category || "MID",
    teamId: d.teamId,
    teamName: d.teamName,
    fitnessScore,
    status: d.status || status,
    clearance: d.clearance || "Full Clearance",
    availability: d.availability || "Available",
    age: d.age || 20,
    height: d.height ? `${d.height} cm` : "178 cm",
    weight: d.weight ? `${d.weight} kg` : "72 kg",
    restingHR: d.restingHR ? `${d.restingHR} bpm` : "54 bpm",
    maxVelocity: d.maxVelocity ? `${d.maxVelocity} km/h` : "32.4 km/h",
    metrics: {
      speed: d.metrics?.speed ?? 88,
      strength: d.metrics?.strength ?? 82,
      endurance: d.metrics?.endurance ?? 85,
      agility: d.metrics?.agility ?? 90,
    },
    notes: d.notes || [],
    lastActive: d.lastActive || "Active Today",
  };
}

export function subscribeToAthleteGoals(
  athleteId: string,
  callback: (goals: AthleteGoalDoc[]) => void,
  onError?: (err: Error) => void
) {
  const q = collection(db, "users", athleteId, "goals");
  return onSnapshot(
    q,
    (snap) => {
      const goals: AthleteGoalDoc[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        const progress = Number(d.progress ?? 0);

        // The athlete's Goals page (services/firebase/goals.ts) stores goals
        // as name/type/deadline/description with status "Active" or
        // "Completed". Read those, and still accept the older coach-side
        // field names, so both kinds of goal display correctly here.
        const status: AthleteGoalDoc["status"] =
          d.status === "Completed" || progress >= 100
            ? "Completed"
            : d.status === "Pending Review"
            ? "Pending Review"
            : "In Progress";

        return {
          id: docSnap.id,
          title: d.name || d.title || "Untitled goal",
          category: d.type || d.category,
          targetDate: d.deadline || d.targetDate,
          progress,
          status,
          notes: d.description || d.notes,
        };
      });
      callback(goals);
    },
    (err) => (onError ? onError(err) : console.error("subscribeToAthleteGoals error:", err))
  );
}

export function subscribeToAthleteAchievements(
  athleteId: string,
  callback: (achievements: AthleteAchievementDoc[]) => void,
  onError?: (err: Error) => void
) {
  const q = collection(db, "users", athleteId, "achievements");
  return onSnapshot(
    q,
    (snap) => {
      const achievements: AthleteAchievementDoc[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          title: d.title || "Unlocked Award",
          description: d.description,
          dateEarned: d.dateEarned,
          category: d.category || "Milestone",
        };
      });
      callback(achievements);
    },
    (err) => (onError ? onError(err) : console.error("subscribeToAthleteAchievements error:", err))
  );
}

export async function addAthleteCoachNote(
  athleteId: string,
  note: { text: string; author: string }
) {
  const payload = {
    id: `note-${Date.now()}`,
    date: new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
    text: note.text,
    author: note.author,
  };
  await updateDoc(doc(db, "users", athleteId), { notes: arrayUnion(payload) });
  return payload;
}

export async function createAthleteRosterEntry() {
  throw new Error(
    "Roster accounts cannot be created from the coach client. Ask the athlete to register and join the squad with the team's invite code."
  );
}

export async function createAthleteInvitation(
  teamId: string,
  email: string
) {
  const coachId = auth.currentUser?.uid;
  if (!coachId) throw new Error("You must be signed in as a coach.");

  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) throw new Error("Athlete email is required.");

  const teamSnap = await getDoc(doc(db, "teams", teamId));
  if (!teamSnap.exists() || teamSnap.data().coachId !== coachId) {
    throw new Error("You do not have permission to invite athletes to this squad.");
  }

  const invitationRef = await addDoc(
    collection(db, "teams", teamId, "invitations"),
    {
      email: normalizedEmail,
      status: "pending",
      invitedBy: coachId,
      createdAt: serverTimestamp(),
    }
  );

  return invitationRef.id;
}

export async function updateAthleteWorkload(
  athleteId: string,
  payload: {
    fitnessScore?: number;
    clearance: "Full Clearance" | "Conditional" | "Sidelined";
    workloadCapPercent: number;
    protocolNote?: string;
    coachName: string;
  }
) {
  const updates: Record<string, any> = {
    clearance: payload.clearance,
    workloadCapPercent: payload.workloadCapPercent,
    status:
      payload.clearance === "Sidelined"
        ? "Critical"
        : payload.clearance === "Conditional"
        ? "Monitor"
        : "Optimal",
    availability:
      payload.clearance === "Sidelined"
        ? "Out"
        : payload.clearance === "Conditional"
        ? "Questionable"
        : "Available",
  };
  if (typeof payload.fitnessScore === "number")
    updates.fitnessScore = payload.fitnessScore;

  await updateDoc(doc(db, "users", athleteId), updates);

  if (payload.protocolNote?.trim()) {
    await addAthleteCoachNote(athleteId, {
      text: `[Workload ${payload.workloadCapPercent}% • ${payload.clearance}]: ${payload.protocolNote.trim()}`,
      author: payload.coachName,
    });
  }
}

/* --------------------------------------------------------------------------
   TEAMS & INVITE CODES
-------------------------------------------------------------------------- */
export function generateTeamCode(teamName: string): string {
  const prefix = teamName
    .replace(/[^a-zA-Z]/g, "")
    .slice(0, 3)
    .toUpperCase()
    .padEnd(3, "X");
  const randomNum = Math.floor(100 + Math.random() * 900);
  return `${prefix}-${randomNum}`;
}

export function subscribeToTeams(
  callback: (teams: TeamSquadDoc[]) => void,
  onError?: (err: Error) => void
) {
  const coachId = auth.currentUser?.uid;

  if (!coachId) {
    const error = new Error("You must be signed in as a coach.");
    onError?.(error);
    return () => {};
  }

  const q = query(collection(db, "teams"), where("coachId", "==", coachId));

  return onSnapshot(
    q,
    (snap) => {
      const teams = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<TeamSquadDoc, "id">),
      }));
      callback(teams);
    },
    (err) => {
      onError?.(err);
      if (!onError) console.error("subscribeToTeams error:", err);
    }
  );
}

const MAX_CODE_ATTEMPTS = 8;

/**
 * Creates a team, then creates a matching teamCodes/{code} pointer document
 * (see firestore.rules) so athletes can look the team up by code.
 *
 * These are two sequential writes, not one atomic batch. That is deliberate:
 * Firestore security rules' get()/exists() calls inside a batch or
 * transaction are not guaranteed to see the OTHER writes in that same
 * batch, so a rule that checks "does this team exist and match" can behave
 * unpredictably if the team and its code are created in the same atomic
 * write. Creating the team first (and only then the code, once the team
 * write has actually committed) keeps the rule's get() checks reliable. If
 * the second write fails, the team exists but has no working code yet —
 * harmless, and safely retried by calling this again or generating a new
 * code for it.
 */
export async function createTeamSquad(
  team: Omit<TeamSquadDoc, "id" | "coachId" | "createdAt" | "inviteCode">
) {
  const coachId = auth.currentUser?.uid;
  if (!coachId) throw new Error("You must be signed in as a coach.");

  const docRef = await addDoc(collection(db, "teams"), {
    ...team,
    coachId,
    inviteCode: "",
    athleteIds: team.athleteIds || [],
    createdAt: serverTimestamp(),
  });

  let lastError: unknown = null;

  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
    const code = generateTeamCode(team.name);

    try {
      // Fails if this exact code already belongs to another team — there is
      // no "update" rule for teamCodes, so an existing document can't be
      // overwritten. That failure just means: try a different code.
      await setDoc(doc(db, "teamCodes", code), {
        teamId: docRef.id,
        teamName: team.name,
        coachId,
      });

      await updateDoc(doc(db, "teams", docRef.id), { inviteCode: code });
      return docRef.id;
    } catch (err) {
      lastError = err;
      // try again with a new random code
    }
  }

  throw (
    lastError ??
    new Error("Could not generate a unique team code. Please try again.")
  );
}

export async function joinTeamWithCode(athleteId: string, inviteCode: string) {
  const currentUid = auth.currentUser?.uid;
  if (!currentUid || currentUid !== athleteId) {
    throw new Error("You can only join a squad for your own account.");
  }

  const code = inviteCode.trim().toUpperCase();

  // A single get() by exact document path — this is what makes the code
  // actually required: there is no way to list/browse this collection to
  // find a valid code, unlike a filtered query on the teams collection.
  const codeSnap = await getDoc(doc(db, "teamCodes", code));

  if (!codeSnap.exists()) {
    throw new Error("Invalid team invite code. Please check with your coach.");
  }

  const { teamId, teamName, coachId } = codeSnap.data() as {
    teamId: string;
    teamName: string;
    coachId: string;
  };

  if (!teamId || !coachId) {
    throw new Error("This team code is not set up correctly. Please ask your coach for a new one.");
  }

  // The security rules independently re-verify teamName/coachId against the
  // real team document before allowing either write below, so a stale or
  // tampered code document can't be used to forge a connection.
  await updateDoc(doc(db, "teams", teamId), {
    athleteIds: arrayUnion(athleteId),
  });

  await updateDoc(doc(db, "users", athleteId), {
    teamId,
    teamName: teamName || "Team",
    coachIds: arrayUnion(coachId),
  });

  return { teamId, teamName };
}

/* --------------------------------------------------------------------------
   TRAINING SESSIONS & ATTENDANCE
-------------------------------------------------------------------------- */
export function subscribeToTrainingSessions(
  callback: (sessions: CoachTrainingDoc[]) => void,
  onError?: (err: Error) => void
) {
  const coachId = auth.currentUser?.uid;

  if (!coachId) {
    const error = new Error("You must be signed in as a coach.");
    onError?.(error);
    return () => {};
  }

  const q = query(
    collection(db, "training_sessions"),
    where("coachId", "==", coachId)
  );

  return onSnapshot(
    q,
    (snap) => {
      const items: CoachTrainingDoc[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CoachTrainingDoc, "id">),
      }));
      callback(items);
    },
    (err) => {
      onError?.(err);
      if (!onError) console.error("subscribeToTrainingSessions error:", err);
    }
  );
}

export async function createTrainingSessionDoc(
  session: Omit<CoachTrainingDoc, "id" | "coachId" | "createdAt">
) {
  const coachId = auth.currentUser?.uid;
  if (!coachId) throw new Error("You must be signed in as a coach.");
  const docRef = await addDoc(collection(db, "training_sessions"), {
    ...session,
    coachId,
    attendance: {},
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateSessionAttendance(
  sessionId: string,
  athleteId: string,
  status: "Present" | "Late" | "Excused" | "Absent"
) {
  await updateDoc(doc(db, "training_sessions", sessionId), {
    [`attendance.${athleteId}`]: status,
  });
}

export async function updateSessionStatus(
  sessionId: string,
  status: "Scheduled" | "In Progress" | "Completed"
) {
  await updateDoc(doc(db, "training_sessions", sessionId), { status });
}

/* --------------------------------------------------------------------------
   GOALS & ACHIEVEMENTS WRITE OPERATIONS
-------------------------------------------------------------------------- */
export async function addAthleteGoal(
  athleteId: string,
  goal: {
    title: string;
    category?: string;
    targetDate?: string;
    progress?: number;
    notes?: string;
  }
) {
  const colRef = collection(db, "users", athleteId, "goals");
  const progress = Math.min(Number(goal.progress ?? 0), 100);
  const isComplete = progress >= 100;

  // Written in the same shape as goals created on the athlete's own Goals
  // page (services/firebase/goals.ts). Before, this used different field
  // names and the status "In Progress", so a goal set by a coach never
  // appeared on the athlete's page (which only lists status "Active").
  // Coach goals are percentage-based, so current/target are expressed as
  // percentages.
  const docRef = await addDoc(colRef, {
    name: goal.title.trim(),
    type: goal.category || "Training",
    target: "100%",
    current: `${progress}%`,
    progress,
    deadline: goal.targetDate || "",
    description: goal.notes?.trim() || "",
    status: isComplete ? "Completed" : "Active",
    ...(isComplete ? { completedAt: serverTimestamp() } : {}),
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateAthleteGoalProgress(
  athleteId: string,
  goalId: string,
  progress: number
) {
  const goalRef = doc(db, "users", athleteId, "goals", goalId);
  const isComplete = progress >= 100;

  // Uses "Active"/"Completed" (not "In Progress"), matching the athlete's
  // Goals page. Before, a coach updating progress on an athlete's goal
  // flipped it to "In Progress", which made it disappear from the athlete's
  // Active goals list.
  await updateDoc(goalRef, {
    progress: Math.min(progress, 100),
    status: isComplete ? "Completed" : "Active",
    ...(isComplete ? { completedAt: serverTimestamp() } : {}),
    updatedAt: serverTimestamp(),
  });
}

export async function awardAthleteAchievement(
  athleteId: string,
  achievement: {
    title: string;
    description: string;
    category?: "Speed" | "Endurance" | "Matchday" | "Milestone" | "Discipline";
    dateEarned?: string;
  }
) {
  const colRef = collection(db, "users", athleteId, "achievements");
  const docRef = await addDoc(colRef, {
    title: achievement.title.trim(),
    description: achievement.description.trim(),
    category: achievement.category || "Milestone",
    dateEarned:
      achievement.dateEarned ||
      new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}