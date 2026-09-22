import { useContext } from "react";

import { AuthContext, type AuthContextValue } from "./AuthContext";

/** Read who is signed in and their role. Must be used inside <AuthProvider>. */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>.");
  }
  return context;
}