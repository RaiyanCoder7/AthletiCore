import { createContext } from "react";
import type { User } from "firebase/auth";

import type { UserRole } from "@/services/firebase/users";

/*
 * The shared auth context object and its types live in their own file so that
 * AuthProvider.tsx only exports a component (required by the Vite/React
 * fast-refresh lint rule).
 */

export type AuthStatus = "loading" | "signed-out" | "no-profile" | "ready";

export interface AuthState {
  status: AuthStatus;
  user: User | null;
  role: UserRole | null;
}

export interface AuthContextValue extends AuthState {
  /**
   * Load the role from Firestore again. Call this right after creating a
   * profile (registration) so the app picks up the new profile.
   */
  refresh: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);