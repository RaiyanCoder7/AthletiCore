import { Navigate, Outlet } from "react-router-dom";

import { useAuth } from "@/app/providers/useAuth";
import { auth } from "@/services/firebase/firebase";
import { getRoleDashboardPath } from "@/services/firebase/auth";
import type { UserRole } from "@/services/firebase/users";

function ScreenLoader() {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-[#070B0E] text-neutral-400">
      <p className="animate-pulse font-mono text-xs uppercase tracking-widest text-[#22C55E]">
        Warming up your dashboard
      </p>
    </div>
  );
}

export default function ProtectedRoute({
  allowedRoles,
}: {
  allowedRoles?: UserRole[];
}) {
  const { status, user, role } = useAuth();

  // Someone has just signed in but the shared auth state has not caught up
  // yet. Wait instead of bouncing them back to the login page.
  const isCatchingUp =
    !!auth.currentUser && user?.uid !== auth.currentUser.uid;

  if (status === "loading" || isCatchingUp) {
    return <ScreenLoader />;
  }

  if (status === "signed-out") {
    return <Navigate to="/login" replace />;
  }

  // Signed in, but no valid application profile/role. Never silently treat
  // this as an athlete.
  if (status === "no-profile" || !role) {
    return <Navigate to="/login" replace />;
  }

  // Signed in, but this area belongs to a different role: send them home.
  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={getRoleDashboardPath(role)} replace />;
  }

  return <Outlet />;
}