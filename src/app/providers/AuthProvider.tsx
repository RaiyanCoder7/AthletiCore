import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { onAuthStateChanged, type User } from "firebase/auth";

import { auth } from "@/services/firebase/firebase";
import { getUserRole } from "@/services/firebase/users";
import {
  AuthContext,
  type AuthContextValue,
  type AuthState,
} from "./AuthContext";

/*
 * One place that knows who is signed in and what their role is.
 * The login listener and the role lookup run once for the whole app, so route
 * guards and pages just read the result with useAuth() instead of each
 * fetching the role again.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    status: "loading",
    user: null,
    role: null,
  });

  // Ignore the result of an older lookup if a newer one has started.
  const latestRequest = useRef(0);

  const resolve = useCallback(async (user: User | null) => {
    const requestId = ++latestRequest.current;

    if (!user) {
      setState({ status: "signed-out", user: null, role: null });
      return;
    }

    try {
      const role = await getUserRole(user.uid);
      if (requestId !== latestRequest.current) return;

      setState(
        role
          ? { status: "ready", user, role }
          : { status: "no-profile", user, role: null }
      );
    } catch (error) {
      console.error("Could not load user role:", error);
      if (requestId !== latestRequest.current) return;
      setState({ status: "no-profile", user, role: null });
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        // Show the loading state while the role is fetched for a new sign-in,
        // but do not flicker if this is the same user we already have.
        setState((prev) =>
          prev.status === "ready" && prev.user?.uid === user.uid
            ? prev
            : { status: "loading", user, role: null }
        );
      }
      void resolve(user);
    });

    return unsubscribe;
  }, [resolve]);

  const refresh = useCallback(async () => {
    const user = auth.currentUser;
    if (user) {
      setState({ status: "loading", user, role: null });
    }
    await resolve(user);
  }, [resolve]);

  const value = useMemo<AuthContextValue>(
    () => ({ ...state, refresh }),
    [state, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}