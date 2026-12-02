import type { FormEvent } from "react";
import { useState } from "react";
import {
  Briefcase,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldAlert,
  ShieldCheck,
  User,
} from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import {
  registerUser,
  loginWithGoogle,
  getRoleDashboardPath,
} from "@/services/firebase/auth";
import { createUserProfile, type UserRole } from "@/services/firebase/users";
import { useAuth } from "@/app/providers/useAuth";
import { CONTACT_EMAIL } from "@/config/site";

/*
 * Only athletes can self-register. Coach and manager accounts are created by
 * AthletiCore (see the Firestore rules), so the account role is fixed here and
 * can never be changed by anything the user clicks.
 */
const ACCOUNT_ROLE: UserRole = "athlete";

// Address that receives coach/manager access requests (set in config/site.ts).
const REQUEST_ACCESS_EMAIL = CONTACT_EMAIL;

interface RoleMeta {
  role: UserRole;
  label: string;
  icon: typeof User;
  imageUrl: string;
  badge: string;
  title: string;
  description: string;
}

const ROLE_CONFIGS: Record<UserRole, RoleMeta> = {
  athlete: {
    role: "athlete",
    label: "Athlete",
    icon: User,
    imageUrl:
      "https://images.pexels.com/photos/37996702/pexels-photo-37996702.jpeg?auto=compress&cs=tinysrgb&w=1600",
    badge: "For athletes",
    title: "Create your athlete account.",
    description:
      "Log your training, see how well you recover and track your progress every week.",
  },
  coach: {
    role: "coach",
    label: "Coach",
    icon: ShieldCheck,
    imageUrl:
      "https://images.pexels.com/photos/32101180/pexels-photo-32101180.jpeg?auto=compress&cs=tinysrgb&w=1600",
    badge: "For coaches",
    title: "Look after your squad.",
    description:
      "See who is available and who needs rest, and plan training sessions for your team.",
  },
  manager: {
    role: "manager",
    label: "Manager",
    icon: Briefcase,
    imageUrl:
      "https://images.pexels.com/photos/31177169/pexels-photo-31177169.jpeg?auto=compress&cs=tinysrgb&w=1600",
    badge: "For managers",
    title: "See the whole club.",
    description:
      "Get an overview of your squads, their availability and their training.",
  },
};

export default function RegisterPage() {
  const navigate = useNavigate();
  const { refresh } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // Which tab is being looked at. This only changes the artwork and the panel
  // on the right; it never changes the role that gets saved.
  // Links such as /register?role=coach open the matching tab.
  const [searchParams] = useSearchParams();
  const requestedRole = searchParams.get("role");
  const [viewRole, setViewRole] = useState<UserRole>(
    requestedRole === "coach" || requestedRole === "manager"
      ? requestedRole
      : "athlete"
  );
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  // AthletiCore is for people aged 18 and over for now (see the Terms).
  const [confirmedAdult, setConfirmedAdult] = useState(false);

  const isAthleteView = viewRole === "athlete";

  /* Password Complexity Rules */
  const passwordRules = {
    length: password.length >= 8 && password.length <= 16,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(password),
  };

  const isPasswordValid =
    passwordRules.length &&
    passwordRules.hasUpper &&
    passwordRules.hasLower &&
    passwordRules.hasNumber &&
    passwordRules.hasSpecial;

  const passedCriteriaCount = Object.values(passwordRules).filter(Boolean).length;

  function handleSelectRole(next: UserRole) {
    setError("");
    setViewRole(next);
  }

  /* Email / Password Registration */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (!isPasswordValid) {
      setError(
        "Password must be 8-16 characters and include an uppercase letter, lowercase letter, number, and symbol."
      );
      return;
    }

    if (!confirmedAdult) {
      setError("Please confirm you are 18 or over and agree to the Terms and Privacy Policy.");
      return;
    }

    setLoading(true);

    try {
      const { profile } = await registerUser(
        name.trim(),
        email.trim(),
        password,
        ACCOUNT_ROLE
      );
      // The profile was created after the login, so reload the shared auth
      // state before moving on.
      await refresh();
      navigate(getRoleDashboardPath(profile.role));
    } catch (err: any) {
      console.error("Registration failed:", err);

      if (err?.code === "auth/email-already-in-use") {
        setError("An account already exists with this email.");
      } else if (err?.code === "auth/invalid-email") {
        setError("Please enter a valid email address.");
      } else if (err?.code === "auth/weak-password") {
        setError("This password is too weak. Please choose a stronger one.");
      } else if (err?.code === "auth/network-request-failed") {
        setError("No internet connection. Please check your network and try again.");
      } else {
        setError("Unable to create account. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  /* Google Registration */
  async function handleGoogleRegister() {
    setError("");

    if (!confirmedAdult) {
      setError("Please tick the box to confirm you are 18 or over before continuing with Google.");
      return;
    }

    setLoading(true);

    try {
      const { user, profile, isNewUser } = await loginWithGoogle();

      if (isNewUser || !profile) {
        await createUserProfile(
          user.uid,
          user.displayName || "New User",
          user.email || "",
          ACCOUNT_ROLE
        );
        await refresh();
        navigate(getRoleDashboardPath(ACCOUNT_ROLE));
        return;
      }

      navigate(getRoleDashboardPath(profile.role));
    } catch (err: any) {
      console.error("Google registration failed:", err);

      if (err?.code === "auth/popup-closed-by-user") {
        setError("Google sign up was cancelled.");
      } else if (err?.code === "auth/popup-blocked") {
        setError("Your browser blocked the Google window. Please allow pop-ups and try again.");
      } else if (err?.code === "auth/account-exists-with-different-credential") {
        setError(
          "An account already exists with this email using another sign-in method."
        );
      } else if (err?.code === "auth/network-request-failed") {
        setError("No internet connection. Please check your network and try again.");
      } else {
        setError("Unable to create your Google account. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  const activeRoleData = ROLE_CONFIGS[viewRole];

  const requestSubject = encodeURIComponent(
    `AthletiCore ${activeRoleData.label} access request`
  );
  const requestBody = encodeURIComponent(
    `Hi,\n\nI'd like to request a ${activeRoleData.label.toLowerCase()} account on AthletiCore.\n\nName:\nOrganisation / team:\nEmail I will sign in with:\n`
  );
  // Gmail compose opens reliably in a browser tab; plain mailto: does nothing
  // when the computer has no default mail app.
  const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${REQUEST_ACCESS_EMAIL}&su=${requestSubject}&body=${requestBody}`;
  const mailtoHref = `mailto:${REQUEST_ACCESS_EMAIL}?subject=${requestSubject}&body=${requestBody}`;

  return (
    <div className="flex min-h-screen w-full bg-[#070B0E] font-sans text-neutral-100 selection:bg-[#4ADE80] selection:text-black">
      
      {/* =========================================================
          LEFT HALF: DYNAMIC FULLSCREEN PERSONA ARTWORK
         ========================================================= */}
      <div className="relative hidden lg:flex lg:w-1/2 flex-col justify-end overflow-hidden bg-black p-12">
        
        {/* Render stacked background images for smooth cross-fading */}
        {(Object.keys(ROLE_CONFIGS) as UserRole[]).map((r) => {
          const config = ROLE_CONFIGS[r];
          const isCurrent = viewRole === r;
          return (
            <img
              key={r}
              src={config.imageUrl}
              alt={config.label}
              referrerPolicy="no-referrer"
              crossOrigin="anonymous"
              className={`absolute inset-0 h-full w-full object-cover object-center transition-all duration-700 ease-in-out ${
                isCurrent ? "opacity-100 scale-100" : "opacity-0 scale-105 pointer-events-none"
              }`}
            />
          );
        })}

        {/* Ambient Vignettes */}
        <div className="absolute inset-0 bg-linear-to-r from-black/40 via-transparent to-[#070B0E]" />
        <div className="absolute inset-0 bg-linear-to-t from-[#070B0E] via-[#070B0E]/50 to-black/40" />

        {/* Role message */}
        <div className="relative z-10 space-y-3 max-w-lg">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#22C55E]/30 bg-[#22C55E]/10 px-3.5 py-1 text-[11px] font-mono font-bold text-[#22C55E] backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-[#22C55E] animate-pulse" />
            <span>{activeRoleData.badge}</span>
          </div>
          <h2 className="text-3xl font-black text-white tracking-tight sm:text-4xl transition-all duration-300">
            {activeRoleData.title}
          </h2>
          <p className="text-sm text-neutral-300 leading-relaxed transition-all duration-300">
            {activeRoleData.description}
          </p>
        </div>
      </div>

      {/* =========================================================
          RIGHT HALF: FULLSCREEN REGISTRATION ARENA
         ========================================================= */}
      <div className="flex w-full lg:w-1/2 flex-col justify-center px-6 py-12 sm:px-12 md:px-20 lg:px-24">
        <div className="mx-auto w-full max-w-md space-y-6">
          
          {/* Header */}
          <div className="space-y-1 text-center lg:text-left">
            <div className="flex items-center justify-center lg:justify-start gap-2.5">
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
                Register
              </h1>
              <span className="text-2xl sm:text-3xl">⚡</span>
            </div>
            <p className="text-sm text-neutral-400">
              {isAthleteView
                ? "Create your athlete account and start tracking your performance."
                : `${activeRoleData.label} accounts are invite-only.`}
            </p>
          </div>

          {/* Role Switcher (every tab is clickable; only athletes can self-register) */}
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-neutral-400">Account type</p>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(ROLE_CONFIGS) as UserRole[]).map((r) => {
                const conf = ROLE_CONFIGS[r];
                const Icon = conf.icon;
                const isSelected = viewRole === r;

                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleSelectRole(r)}
                    disabled={loading}
                    aria-pressed={isSelected}
                    className={`flex items-center justify-center gap-2 rounded-2xl border py-3 text-sm font-bold transition-all disabled:opacity-50 ${
                      isSelected
                        ? "border-[#22C55E] bg-[#22C55E]/15 text-[#22C55E] shadow-sm shadow-[#22C55E]/20"
                        : "border-white/10 bg-[#0B1017] text-neutral-400 hover:border-white/20 hover:text-white"
                    }`}
                  >
                    <Icon size={14} />
                    <span>{conf.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {isAthleteView ? (
            <>
              {/* Error Notice */}
              {error && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-400">
                  <ShieldAlert size={16} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4">

                {/* Full Name */}
                <div className="relative">
                  <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500">
                    <User size={16} />
                  </div>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    required
                    disabled={loading}
                    className="h-12 w-full rounded-2xl border border-white/10 bg-[#0B1017] pl-11 pr-4 text-sm text-white placeholder:text-neutral-500 focus:border-[#22C55E] focus:outline-none transition disabled:opacity-50"
                  />
                </div>

                {/* Email Field */}
                <div className="relative">
                  <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500 font-mono text-sm">
                    @
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                    required
                    disabled={loading}
                    className="h-12 w-full rounded-2xl border border-white/10 bg-[#0B1017] pl-11 pr-4 text-sm text-white placeholder:text-neutral-500 focus:border-[#22C55E] focus:outline-none transition disabled:opacity-50"
                  />
                </div>

                {/* Password Field */}
                <div className="relative">
                  <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500">
                    <Lock size={16} />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    required
                    disabled={loading}
                    className={`h-12 w-full rounded-2xl border bg-[#0B1017] pl-11 pr-11 text-sm text-white placeholder:text-neutral-500 focus:outline-none transition disabled:opacity-50 ${
                      password.length > 0 && !isPasswordValid
                        ? "border-amber-500/60 focus:border-amber-500"
                        : password.length > 0 && isPasswordValid
                        ? "border-[#22C55E]/60 focus:border-[#22C55E]"
                        : "border-white/10 focus:border-[#22C55E]"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    disabled={loading}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-neutral-500 hover:text-white transition"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                {/* Password strength */}
                {password.length > 0 && (
                  <div className="space-y-1.5 rounded-2xl border border-white/10 bg-black/50 p-3 text-xs">
                    <div className="flex items-center justify-between font-bold">
                      <span className="text-neutral-400">Password strength</span>
                      <span className={isPasswordValid ? "text-[#22C55E]" : "text-amber-400"}>
                        {passedCriteriaCount <= 2 ? "Weak" : passedCriteriaCount <= 4 ? "Okay" : "Strong"}
                      </span>
                    </div>
                    
                    <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-full transition-all duration-300 ${
                          passedCriteriaCount <= 2
                            ? "w-1/3 bg-rose-500"
                            : passedCriteriaCount <= 4
                            ? "w-2/3 bg-amber-400"
                            : "w-full bg-[#22C55E]"
                        }`}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-1 pt-1 text-xs">
                      <div className={passwordRules.length ? "text-[#22C55E]" : "text-neutral-400"}>
                        {passwordRules.length ? "✓" : "×"} 8–16 characters
                      </div>
                      <div className={passwordRules.hasUpper ? "text-[#22C55E]" : "text-neutral-400"}>
                        {passwordRules.hasUpper ? "✓" : "×"} 1 uppercase (A-Z)
                      </div>
                      <div className={passwordRules.hasLower ? "text-[#22C55E]" : "text-neutral-400"}>
                        {passwordRules.hasLower ? "✓" : "×"} 1 lowercase (a-z)
                      </div>
                      <div className={passwordRules.hasNumber ? "text-[#22C55E]" : "text-neutral-400"}>
                        {passwordRules.hasNumber ? "✓" : "×"} 1 number (0–9)
                      </div>
                      <div className={passwordRules.hasSpecial ? "text-[#22C55E]" : "text-neutral-400"}>
                        {passwordRules.hasSpecial ? "✓" : "×"} 1 symbol (! @ # $ ...)
                      </div>
                    </div>
                  </div>
                )}

                {/* Adults only, and agreement to the legal pages */}
                <label className="flex items-start gap-3 text-sm leading-relaxed text-neutral-300">
                  <input
                    type="checkbox"
                    checked={confirmedAdult}
                    onChange={(e) => setConfirmedAdult(e.target.checked)}
                    disabled={loading}
                    className="mt-1 size-4 shrink-0 accent-[#22C55E]"
                  />
                  <span>
                    I am 18 or over, and I agree to the{" "}
                    <Link to="/terms" target="_blank" className="font-semibold text-[#22C55E] underline-offset-4 hover:underline">
                      Terms of Service
                    </Link>{" "}
                    and{" "}
                    <Link to="/privacy" target="_blank" className="font-semibold text-[#22C55E] underline-offset-4 hover:underline">
                      Privacy Policy
                    </Link>
                    .
                  </span>
                </label>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading || !isPasswordValid || !confirmedAdult}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#22C55E] text-sm font-black uppercase tracking-wider text-black shadow-lg shadow-[#22C55E]/20 transition hover:bg-[#16A34A] active:scale-[0.99] disabled:opacity-40"
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>Creating your account...</span>
                    </>
                  ) : (
                    <span>Create account</span>
                  )}
                </button>

              </form>

              {/* Divider */}
              <div className="relative flex items-center justify-center">
                <div className="h-px w-full bg-white/10" />
                <span className="absolute bg-[#070B0E] px-3 font-mono text-[11px] text-neutral-500">
                  Or
                </span>
              </div>

              {/* Google SSO */}
              <div className="flex items-center justify-center">
                <button
                  type="button"
                  onClick={handleGoogleRegister}
                  disabled={loading}
                  aria-label="Continue with Google"
                  className="flex h-12 w-14 items-center justify-center rounded-2xl border border-white/10 bg-[#0B1017] transition hover:bg-white/4 hover:border-white/20 active:scale-95 disabled:opacity-50"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M21.35 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h5.24a4.48 4.48 0 0 1-1.94 2.94v2.45h3.14c1.84-1.69 2.91-4.18 2.91-7.42Z" />
                    <path fill="#34A853" d="M12 21.5c2.63 0 4.84-.87 6.45-2.36l-3.14-2.45c-.87.58-1.98.92-3.31.92-2.54 0-4.69-1.72-5.46-4.03H3.3v2.53A9.75 9.75 0 0 0 12 21.5Z" />
                    <path fill="#FBBC05" d="M6.54 13.58A5.85 5.85 0 0 1 6.23 12c0-.55.1-1.08.31-1.58V7.89H3.3A9.5 9.5 0 0 0 2.25 12c0 1.48.35 2.88 1.05 4.11l3.24-2.53Z" />
                    <path fill="#EA4335" d="M12 6.39c1.43 0 2.71.49 3.72 1.46l2.79-2.79C16.84 3.49 14.63 2.5 12 2.5a9.75 9.75 0 0 0-8.7 5.39l3.24 2.53C7.31 8.11 9.46 6.39 12 6.39Z" />
                  </svg>
                </button>
              </div>
            </>
          ) : (
            /* Coach / Manager: invite-only panel instead of the sign-up form */
            <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0B1017] p-5">
              <div className="flex items-center gap-2 text-[#22C55E]">
                <ShieldCheck size={16} />
                <span className="text-xs font-bold">
                  Invite-only access
                </span>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-lg font-black tracking-tight text-white">
                  {activeRoleData.label} accounts are set up by AthletiCore
                </h3>
                <p className="text-sm leading-relaxed text-neutral-400">
                  To keep athlete data safe, {activeRoleData.label.toLowerCase()} access is
                  reviewed and enabled by our team. Send us a request and we&apos;ll get you
                  set up. Already invited? Just{" "}
                  <Link
                    to="/login"
                    className="font-bold text-[#22C55E] underline-offset-4 hover:underline"
                  >
                    sign in
                  </Link>
                  .
                </p>
              </div>

              <a
                href={gmailHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#22C55E] text-sm font-black uppercase tracking-wider text-black shadow-lg shadow-[#22C55E]/20 transition hover:bg-[#16A34A] active:scale-[0.99]"
              >
                <Mail size={16} />
                <span>Request access</span>
              </a>

              <p className="text-center text-xs text-neutral-400">
                Not using Gmail? Email us at{" "}
                <a
                  href={mailtoHref}
                  className="font-bold text-neutral-300 underline-offset-4 hover:underline"
                >
                  {REQUEST_ACCESS_EMAIL}
                </a>
              </p>

              <button
                type="button"
                onClick={() => handleSelectRole("athlete")}
                className="flex h-12 w-full items-center justify-center rounded-2xl border border-white/10 bg-transparent text-sm font-bold text-neutral-300 transition hover:border-white/20 hover:bg-white/4 hover:text-white"
              >
                Register as an athlete instead
              </button>
            </div>
          )}

          {/* Switch to Login */}
          <p className="text-center text-sm text-neutral-400">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-bold text-[#22C55E] underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
          </p>

        </div>
      </div>

    </div>
  );
}