import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  KeyRound,
  Loader2,
  LogOut,
  ShieldCheck,
  Trash2,
} from "lucide-react";

import { EmailAuthProvider, deleteUser, reauthenticateWithCredential, signOut, updatePassword } from "firebase/auth";
import { collection, deleteDoc, doc, getDocs } from "firebase/firestore";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import Button from "@/components/ui/Button";

import { auth, db } from "@/services/firebase/firebase";

// All seven athlete subcollections, per firestore.rules. The previous
// version only listed three of these, so performanceTests, recoveryEntries,
// achievements and matches were silently left behind as orphaned documents
// after "permanent" account deletion — data nobody could delete afterward,
// since the account that owned it no longer exists.
const ATHLETE_SUBCOLLECTIONS = [
  "goals",
  "trainingSessions",
  "performanceTests",
  "calendarEvents",
  "recoveryEntries",
  "achievements",
  "matches",
];

const inputClass =
  "w-full border border-border bg-muted/20 px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-[#22C55E] focus:ring-1 focus:ring-[#22C55E]";
const labelClass = "mb-1.5 block text-sm font-semibold text-muted-foreground";

export default function AccountSecurity() {
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const clearMessages = () => {
    setMessage("");
    setError("");
  };

  const handleChangePassword = async () => {
    const user = auth.currentUser;

    clearMessages();

    if (!user) {
      setError("You must be logged in.");
      return;
    }

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Please fill in all password fields.");
      return;
    }

    if (newPassword.length < 6) {
      setError("New password must contain at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    if (!user.email) {
      setError("Unable to change password for this account.");
      return;
    }

    try {
      setLoading(true);

      const credential = EmailAuthProvider.credential(user.email, currentPassword);

      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswordForm(false);

      setMessage("Password changed.");
    } catch (err: any) {
      console.error("Failed to change password:", err);

      if (err.code === "auth/invalid-credential") {
        setError("Current password is incorrect.");
      } else if (err.code === "auth/too-many-requests") {
        setError("Too many attempts. Please try again later.");
      } else {
        setError("Unable to change password. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    clearMessages();

    try {
      setLoading(true);
      await signOut(auth);
    } catch (err) {
      console.error("Failed to log out:", err);
      setError("Unable to log out. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const deleteSubcollection = async (uid: string, collectionName: string) => {
    const collectionRef = collection(db, "users", uid, collectionName);
    const snapshot = await getDocs(collectionRef);
    await Promise.all(snapshot.docs.map((document) => deleteDoc(document.ref)));
  };

  const handleDeleteAccount = async () => {
    const user = auth.currentUser;

    clearMessages();

    if (!user) {
      setError("You must be logged in.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to permanently delete your account? Your profile and all training, recovery, goal and calendar data will also be deleted. This action cannot be undone."
    );

    if (!confirmed) return;

    try {
      setDeleting(true);
      const uid = user.uid;

      // BUG FIX: this used to delete the Firestore profile and data FIRST,
      // then the Auth account last. If deleteUser failed (Firebase
      // requires a recent sign-in for this, and throws
      // "auth/requires-recent-login" otherwise), the person was left with
      // a broken account: the Auth login still existed, but their
      // Firestore profile was already gone — and logging back in always
      // signs out anyone with no profile, so there was no way to retry.
      // Deleting the Auth account FIRST means if this step fails, nothing
      // else has been touched yet, and the person can simply sign in again
      // and retry.
      await deleteUser(user);

      await Promise.all(
        ATHLETE_SUBCOLLECTIONS.map((name) => deleteSubcollection(uid, name))
      );
      await deleteDoc(doc(db, "users", uid));
    } catch (err: any) {
      console.error("Failed to delete account:", err);

      if (err.code === "auth/requires-recent-login") {
        setError("For security, please log out, log in again, and then delete your account.");
      } else {
        setError("Unable to delete your account. Please try again.");
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section>
      <SectionHeading title="Account and security" subtitle="Manage your password and account security" />

      <DashboardCard accent="emerald" className="mt-6">
        {message && (
          <div className="mb-5 flex items-start gap-3 border border-[#22C55E]/30 bg-[#22C55E]/10 px-4 py-3 text-sm text-emerald-700 dark:text-[#22C55E]">
            <CheckCircle2 className="mt-0.5 shrink-0" size={16} />
            <span>{message}</span>
          </div>
        )}

        {error && (
          <div className="mb-5 flex items-start gap-3 border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-400">
            <AlertCircle className="mt-0.5 shrink-0" size={16} />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-4">
          {/* Change password */}
          <div className="border border-border bg-muted/10">
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                clearMessages();
                setShowPasswordForm((current) => !current);
              }}
              className="flex w-full items-center gap-4 p-5 text-left transition hover:bg-muted/30 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]">
                <KeyRound size={20} />
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="text-base font-bold text-foreground">Change password</h3>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Update your password regularly to keep your account secure.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#22C55E]">{showPasswordForm ? "Close" : "Change"}</span>
                <ChevronDown
                  size={16}
                  className={`text-muted-foreground transition-transform ${showPasswordForm ? "rotate-180" : ""}`}
                />
              </div>
            </button>

            {showPasswordForm && (
              <div className="border-t border-border p-5">
                <div className="mb-4">
                  <h4 className="text-sm font-bold text-foreground">Update password</h4>
                  <p className="text-sm text-muted-foreground">Enter your current password and a new one.</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className={labelClass}>Current password</label>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current password"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>New password</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Confirm new password</label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                      className={inputClass}
                    />
                  </div>

                  <div className="flex justify-end pt-1">
                    <Button variant="primary" size="sm" onClick={handleChangePassword} disabled={loading}>
                      {loading ? (
                        <>
                          <Loader2 size={16} className="animate-spin" />
                          <span>Updating...</span>
                        </>
                      ) : (
                        <span>Update password</span>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Protection status */}
          <div className="flex items-center gap-4 border border-[#22C55E]/30 bg-[#22C55E]/5 p-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]">
              <ShieldCheck size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-base font-bold text-foreground">Account protection</h3>
              <p className="mt-0.5 text-sm text-muted-foreground">Your account is secured by Firebase Authentication.</p>
            </div>
            <span className="inline-flex items-center border border-[#22C55E]/30 bg-[#22C55E]/10 px-2.5 py-1 text-xs font-bold text-[#22C55E]">
              Protected
            </span>
          </div>

          {/* Log out */}
          <button
            type="button"
            disabled={loading}
            onClick={handleLogout}
            className="flex w-full items-center gap-4 border border-border bg-muted/10 p-5 text-left transition hover:bg-muted/30 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-border bg-muted/40 text-muted-foreground">
              <LogOut size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-base font-bold text-foreground">Log out</h3>
              <p className="mt-0.5 text-sm text-muted-foreground">Sign out of your account on this device.</p>
            </div>
          </button>

          {/* Danger zone */}
          <div className="border-t border-rose-500/30 pt-6">
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
              Danger zone
            </p>

            <button
              type="button"
              disabled={deleting}
              onClick={handleDeleteAccount}
              className="flex w-full items-center gap-4 border border-rose-500/30 bg-rose-500/5 p-5 text-left transition hover:bg-rose-500/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400">
                <Trash2 size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-bold text-rose-700 dark:text-rose-400">
                  {deleting ? "Deleting..." : "Delete account"}
                </h3>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Permanently delete your account and all your data.
                </p>
              </div>
            </button>
          </div>
        </div>
      </DashboardCard>
    </section>
  );
}