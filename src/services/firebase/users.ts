import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "./firebase";

/* --------------------------------
   Types
-------------------------------- */

export type UserRole = "athlete" | "coach" | "manager";

export interface UserProfile {
  name: string;
  email: string;
  role: UserRole;
  createdAt?: any;

  // Profile attributes
  age?: number;
  height?: number;
  weight?: number;
  position?: string;
  category?: "FWD" | "MID" | "DEF" | "GK";
  team?: string;
  teamId?: string;
  teamName?: string;
  dominantFoot?: string;
  location?: string;
  phone?: string;
  bio?: string;

  // Training & Biometric preferences
  trainingLevel?: string;
  primaryGoal?: string;
  trainingDays?: string[];
  sessionDuration?: number;
  recoveryTracking?: boolean;
  fatigueAlertThreshold?: number;

  // Notification preferences
  trainingReminders?: boolean;
  performanceUpdates?: boolean;
  emailNotifications?: boolean;

  // Appearance preference
  appearance?: "Dark" | "Light" | "System";

  // Dynamic index signature for custom coach/athlete preferences
  coachIds?: string[];
  [key: string]: any;
}

/* --------------------------------
   Create User Profile
-------------------------------- */

export async function createUserProfile(
  uid: string,
  name: string,
  email: string,
  role: UserRole = "athlete"
): Promise<void> {
  const userRef = doc(db, "users", uid);

  const existingProfile = await getDoc(userRef);

  // Don't overwrite an existing profile
  if (existingProfile.exists()) {
    return;
  }

  // The security rules accept exactly these four fields at registration
  // (name, email, role, createdAt) and only role "athlete". Do not add more.
  // Email is lowercased so it matches the email in the sign-in token.
  await setDoc(userRef, {
    name,
    email: email.trim().toLowerCase(),
    role,
    createdAt: serverTimestamp(),
  });
}

/* --------------------------------
   Get User Profile
-------------------------------- */

export async function getUserProfile(
  uid: string
): Promise<UserProfile | null> {
  const userRef = doc(db, "users", uid);

  const snapshot = await getDoc(userRef);

  if (!snapshot.exists()) {
    return null;
  }

  return snapshot.data() as UserProfile;
}

/* --------------------------------
   Update User Profile (own profile)
-------------------------------- */

// Fields a user must never write to their own profile from the client.
// The Firestore rules enforce this too; stripping them here just avoids
// "permission denied" errors when a settings form sends the whole profile.
// Coach-owned fields (clearance, protocolNote, coachNotes) are set by the
// coach through a separate function, not this one.
const BLOCKED_FIELDS = new Set([
  "role",
  "email",
  "coachIds",
  "teamId",
  "teamName",
  "clearance",
  "protocolNote",
  "coachNotes",
  "createdAt",
]);

export async function updateUserProfile(
  uid: string,
  data: Partial<UserProfile>
): Promise<void> {
  const safeData: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(data)) {
    if (BLOCKED_FIELDS.has(key)) continue;
    // updateDoc throws on undefined values (common with optional form fields)
    if (value === undefined) continue;
    safeData[key] = value;
  }

  if (Object.keys(safeData).length === 0) return;

  const userRef = doc(db, "users", uid);
  await updateDoc(userRef, safeData);
}

export async function getUserRole(
  uid: string
): Promise<UserRole | null> {
  const profile = await getUserProfile(uid);

  if (
    profile?.role === "athlete" ||
    profile?.role === "coach" ||
    profile?.role === "manager"
  ) {
    return profile.role;
  }

  return null;
}