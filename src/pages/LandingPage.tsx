import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  Briefcase,
  CalendarDays,
  ClipboardList,
  Lock,
  Mail,
  Menu,
  Plus,
  ShieldCheck,
  Sparkles,
  Target,
  User,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";

import { CONTACT_EMAIL } from "@/config/site";

/* =========================================================
   Design notes
   - Brand kept from the app: near-black pitch background, green accent.
   - Type: Archivo. Headlines use its width axis (wide and heavy, like kit
     lettering); body text uses normal width.
   - The one memorable element is the interactive product preview in the
     hero. Everything else stays quiet.
   - Motion: one entrance sequence in the hero and the tab swap. Both are
     disabled for people who prefer reduced motion.
   ========================================================= */

const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&display=swap');

html { scroll-behavior: smooth; }

.ac-root { font-family: 'Archivo', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif; }
.ac-display { font-stretch: 116%; font-weight: 800; letter-spacing: -0.025em; }
.ac-tnum { font-variant-numeric: tabular-nums; }

.ac-root a:focus-visible,
.ac-root button:focus-visible,
.ac-root summary:focus-visible {
  outline: 2px solid #4ADE80;
  outline-offset: 3px;
  border-radius: 8px;
}

@keyframes ac-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes ac-swap { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
.ac-rise { animation: ac-rise .7s cubic-bezier(.2,.7,.2,1) both; }
.ac-swap { animation: ac-swap .35s ease both; }
.ac-d1 { animation-delay: .05s; }
.ac-d2 { animation-delay: .15s; }
.ac-d3 { animation-delay: .28s; }
.ac-d4 { animation-delay: .42s; }

@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .ac-rise, .ac-swap { animation: none; }
}
`;

/* --------------------------------
   Shared styles and content
-------------------------------- */

const BTN_PRIMARY =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-[#22C55E] px-5 py-3 text-sm font-semibold text-black transition hover:bg-[#4ADE80]";
const BTN_SECONDARY =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/4 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/8";

const NAV_LINKS = [
  { label: "Product", href: "#product" },
  { label: "Features", href: "#features" },
  { label: "Roles", href: "#roles" },
  { label: "About", href: "#about" },
  { label: "FAQ", href: "#faq" },
];

type PreviewRole = "athlete" | "coach" | "manager";

const PREVIEW_TABS: { id: PreviewRole; label: string; icon: LucideIcon }[] = [
  { id: "athlete", label: "Athlete", icon: User },
  { id: "coach", label: "Coach", icon: Users },
  { id: "manager", label: "Manager", icon: Briefcase },
];

const FACTS: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: Lock,
    title: "Your data stays yours",
    text: "Only you and the coaches you are connected to can see your training and recovery data.",
  },
  {
    icon: ShieldCheck,
    title: "Invite-only coach accounts",
    text: "Coach and manager accounts are set up by our team, so athletes know who they are sharing with.",
  },
  {
    icon: Mail,
    title: "Verified email addresses",
    text: "We send a confirmation link when you register, so invitations reach the right person.",
  },
];

interface RoleColumn {
  id: string;
  label: string;
  icon: LucideIcon;
  summary: string;
  bullets: string[];
  ctaLabel: string;
  ctaTo: string;
  inviteOnly?: boolean;
  earlyAccess?: boolean;
}

const ROLE_COLUMNS: RoleColumn[] = [
  {
    id: "for-athletes",
    label: "Athletes",
    icon: User,
    summary: "A home for your training, recovery and goals.",
    bullets: [
      "Log training sessions and recovery",
      "Set goals and see your progress",
      "See the sessions your coach plans",
      "Keep your profile and history in one place",
    ],
    ctaLabel: "Create athlete account",
    ctaTo: "/register",
  },
  {
    id: "for-coaches",
    label: "Coaches",
    icon: Users,
    summary: "A clear view of every athlete connected to you.",
    bullets: [
      "See the athletes who have connected with you",
      "Plan training sessions for a team",
      "Keep availability and clearance up to date",
      "Create teams and invite athletes by email",
    ],
    ctaLabel: "Request coach access",
    ctaTo: "/register?role=coach",
    inviteOnly: true,
  },
  {
    id: "for-managers",
    label: "Managers",
    icon: Briefcase,
    summary: "The bigger picture across squads.",
    bullets: [
      "A club-wide overview of squads",
      "Availability and workload at a glance",
      "Oversight of teams and coaches",
    ],
    ctaLabel: "Request manager access",
    ctaTo: "/register?role=manager",
    inviteOnly: true,
    earlyAccess: true,
  },
];

const STEPS = [
  { title: "Create your account", text: "Sign up with your email or a Google account." },
  { title: "Verify your email", text: "Click the link we send to confirm the address is yours." },
  { title: "Set up your profile", text: "Add your details, position and goals." },
  { title: "Connect with your coach", text: "Accept your coach's team invitation to share your data with them." },
];

const FAQS = [
  {
    q: "Who can create an account?",
    a: "Anyone can sign up as an athlete with an email address or a Google account. Coach and manager accounts are set up by our team, so request access and we will get in touch.",
  },
  {
    q: "Who can see my data?",
    a: "You can. A coach can see it only if you have connected with them. Other athletes cannot see it.",
  },
  {
    q: "Why do I need to verify my email?",
    a: "It confirms the address is yours. Team invitations are matched to your verified email, so a coach's invitation only reaches you.",
  },
  {
    q: "How do I get help?",
    a: "Use the Contact link in the footer and we will reply as soon as we can.",
  },
];

/* --------------------------------
   Small building blocks
-------------------------------- */

function SampleTag({ label = "Sample data" }: { label?: string }) {
  return (
    <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[11px] font-medium text-neutral-400">
      {label}
    </span>
  );
}

const STATUS_STYLES: Record<string, string> = {
  Available: "bg-emerald-400/10 text-emerald-300",
  Limited: "bg-amber-400/10 text-amber-300",
  Out: "bg-rose-400/10 text-rose-300",
};

function StatusPill({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
        STATUS_STYLES[status] ?? "bg-white/10 text-neutral-300"
      }`}
    >
      {status}
    </span>
  );
}

function Stat({
  label,
  value,
  note,
  tone = "text-white",
}: {
  label: string;
  value: string;
  note?: string;
  tone?: string;
}) {
  return (
    <div className="rounded-xl border border-white/8 bg-white/3 p-4">
      <p className="text-xs text-neutral-400">{label}</p>
      <p className={`ac-tnum mt-1 text-2xl font-bold ${tone}`}>{value}</p>
      {note && <p className="mt-0.5 text-[11px] text-neutral-500">{note}</p>}
    </div>
  );
}

function ProgressRow({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-neutral-300">{label}</span>
        <span className="ac-tnum text-neutral-400">{value}%</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-[#22C55E]"
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function Ring({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className="grid size-16 place-items-center rounded-full"
        style={{
          background: `conic-gradient(#22C55E ${value}%, rgba(255,255,255,0.08) 0)`,
        }}
      >
        <div className="ac-tnum grid size-12 place-items-center rounded-full bg-[#0B1017] text-xs font-bold text-white">
          {value}%
        </div>
      </div>
      <span className="text-[11px] text-neutral-400">{label}</span>
    </div>
  );
}

/* --------------------------------
   Product preview (sample data)
-------------------------------- */

const LOAD_BARS = [
  { day: "Mon", value: 55 },
  { day: "Tue", value: 72 },
  { day: "Wed", value: 40, today: true },
  { day: "Thu", value: 88 },
  { day: "Fri", value: 64 },
  { day: "Sat", value: 30 },
  { day: "Sun", value: 12 },
];

function AthletePreview() {
  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-8">
        <div>
          <p className="text-lg font-bold text-white">Good morning, Alex</p>
          <p className="text-sm text-neutral-400">
            Speed and agility is on your plan for today.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Stat label="Fitness" value="87" note="Up 3 this week" tone="text-[#22C55E]" />
          <Stat label="Recovery" value="82" note="Up 5 this week" tone="text-cyan-300" />
          <Stat label="Training load" value="6.4" note="Out of 10" />
        </div>

        <div className="rounded-xl border border-white/8 bg-white/3 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-white">Training load this week</p>
            <p className="text-xs text-neutral-400">Today is highlighted</p>
          </div>
          <div className="mt-4 flex h-36 items-end gap-2 sm:gap-3">
            {LOAD_BARS.map((bar) => (
              <div key={bar.day} className="flex h-full flex-1 flex-col justify-end gap-2">
                <div
                  className={`rounded-t-md ${
                    bar.today ? "bg-[#22C55E]" : "bg-[#22C55E]/25"
                  }`}
                  style={{ height: `${bar.value}%` }}
                />
                <span className="text-center text-[11px] text-neutral-400">{bar.day}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-4 lg:col-span-4">
        <div className="rounded-xl border border-[#22C55E]/25 bg-[#22C55E]/8 p-4">
          <p className="text-xs text-neutral-400">Today</p>
          <p className="mt-1 text-base font-bold text-white">Speed and agility</p>
          <p className="text-sm text-neutral-400">60 minutes on the training ground</p>
          <div className="mt-3 rounded-lg bg-[#22C55E] py-2 text-center text-sm font-semibold text-black">
            Start session
          </div>
        </div>

        <div className="space-y-4 rounded-xl border border-white/8 bg-white/3 p-4">
          <p className="text-sm font-semibold text-white">Goals</p>
          <ProgressRow label="30m sprint under 4.2s" value={70} />
          <ProgressRow label="4 sessions per week" value={80} />
          <ProgressRow label="Recovery score above 80" value={90} />
        </div>
      </div>
    </div>
  );
}

const SQUAD = [
  { name: "Jamie Carter", pos: "MID", status: "Available", load: 64, seen: "2 hours ago" },
  { name: "Sam Okafor", pos: "FWD", status: "Limited", load: 82, seen: "Today" },
  { name: "Riley Chen", pos: "DEF", status: "Available", load: 51, seen: "Today" },
  { name: "Noa Silva", pos: "GK", status: "Available", load: 43, seen: "Yesterday" },
  { name: "Devon Price", pos: "FWD", status: "Out", load: 0, seen: "3 days ago" },
  { name: "Mika Tan", pos: "MID", status: "Available", load: 70, seen: "1 hour ago" },
];

function CoachPreview() {
  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-lg font-bold text-white">First team squad</p>
            <p className="text-sm text-neutral-400">18 athletes connected to you</p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-emerald-400/10 px-2.5 py-1 font-semibold text-emerald-300">15 available</span>
            <span className="rounded-full bg-amber-400/10 px-2.5 py-1 font-semibold text-amber-300">2 limited</span>
            <span className="rounded-full bg-rose-400/10 px-2.5 py-1 font-semibold text-rose-300">1 out</span>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-white/8">
          <div className="grid grid-cols-[1.4fr_1fr_1fr] gap-3 border-b border-white/8 bg-white/3 px-4 py-2.5 text-xs text-neutral-400 sm:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <span>Athlete</span>
            <span>Availability</span>
            <span>Load</span>
            <span className="hidden sm:block">Last active</span>
          </div>
          {SQUAD.map((row) => (
            <div
              key={row.name}
              className="grid grid-cols-[1.4fr_1fr_1fr] items-center gap-3 border-b border-white/5 px-4 py-3 text-sm last:border-b-0 sm:grid-cols-[1.4fr_1fr_1fr_1fr]"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-white">{row.name}</p>
                <p className="text-[11px] text-neutral-500">{row.pos}</p>
              </div>
              <div><StatusPill status={row.status} /></div>
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-full max-w-16 overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full rounded-full ${row.load > 75 ? "bg-amber-400" : "bg-[#22C55E]"}`}
                    style={{ width: `${row.load}%` }}
                  />
                </div>
                <span className="ac-tnum text-xs text-neutral-400">{row.load}</span>
              </div>
              <span className="hidden text-xs text-neutral-400 sm:block">{row.seen}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4 lg:col-span-4">
        <div className="rounded-xl border border-white/8 bg-white/3 p-4">
          <p className="text-sm font-semibold text-white">Needs attention</p>
          <ul className="mt-3 space-y-3 text-sm">
            <li>
              <p className="font-medium text-white">Sam Okafor</p>
              <p className="text-xs text-neutral-400">Training load is high this week. Consider a lighter session.</p>
            </li>
            <li>
              <p className="font-medium text-white">Devon Price</p>
              <p className="text-xs text-neutral-400">Marked as out. Review clearance before Saturday.</p>
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-white/8 bg-white/3 p-4">
          <p className="text-sm font-semibold text-white">Next session</p>
          <p className="mt-1 text-sm text-neutral-300">Small-sided games</p>
          <p className="text-xs text-neutral-400">Thursday, 90 minutes, whole squad</p>
        </div>
      </div>
    </div>
  );
}

const SQUADS = [
  { name: "First team", value: 92 },
  { name: "Under 21", value: 84 },
  { name: "Academy", value: 78 },
];

function ManagerPreview() {
  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-8">
        <div>
          <p className="text-lg font-bold text-white">Club overview</p>
          <p className="text-sm text-neutral-400">Three squads, this week</p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Stat label="Squads" value="3" />
          <Stat label="Availability" value="85%" tone="text-[#22C55E]" />
          <Stat label="Sessions" value="23" note="This week" />
        </div>

        <div className="space-y-4 rounded-xl border border-white/8 bg-white/3 p-4">
          <p className="text-sm font-semibold text-white">Availability by squad</p>
          {SQUADS.map((squad) => (
            <ProgressRow key={squad.name} label={squad.name} value={squad.value} />
          ))}
        </div>
      </div>

      <div className="space-y-4 lg:col-span-4">
        <div className="rounded-xl border border-white/8 bg-white/3 p-4">
          <p className="text-sm font-semibold text-white">Coming up</p>
          <ul className="mt-3 space-y-3 text-sm">
            <li className="flex items-center justify-between gap-3">
              <span className="text-neutral-200">First team vs Riverside</span>
              <span className="text-xs text-neutral-400">Sat</span>
            </li>
            <li className="flex items-center justify-between gap-3">
              <span className="text-neutral-200">Under 21 vs Northgate</span>
              <span className="text-xs text-neutral-400">Sun</span>
            </li>
            <li className="flex items-center justify-between gap-3">
              <span className="text-neutral-200">Academy trial day</span>
              <span className="text-xs text-neutral-400">Next Tue</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function ProductPreview() {
  const [tab, setTab] = useState<PreviewRole>("athlete");

  return (
    <div className="mx-auto w-full max-w-6xl">
      <div
        role="tablist"
        aria-label="Preview Athleticore by role"
        className="mx-auto mb-5 flex w-fit gap-1 rounded-full border border-white/10 bg-white/4 p-1"
      >
        {PREVIEW_TABS.map((item) => {
          const Icon = item.icon;
          const selected = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`preview-tab-${item.id}`}
              aria-selected={selected}
              aria-controls="preview-panel"
              onClick={() => setTab(item.id)}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                selected
                  ? "bg-[#22C55E] text-black"
                  : "text-neutral-300 hover:bg-white/8 hover:text-white"
              }`}
            >
              <Icon size={15} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0B1017] shadow-[0_40px_120px_-40px_rgba(34,197,94,0.25)]">
        <div className="flex items-center justify-between border-b border-white/8 bg-white/3 px-4 py-3">
          <div className="flex gap-1.5" aria-hidden="true">
            <span className="size-2.5 rounded-full bg-white/15" />
            <span className="size-2.5 rounded-full bg-white/15" />
            <span className="size-2.5 rounded-full bg-white/15" />
          </div>
          <SampleTag />
        </div>

        <div
          key={tab}
          id="preview-panel"
          role="tabpanel"
          aria-labelledby={`preview-tab-${tab}`}
          className="ac-swap min-h-112 p-4 sm:p-6"
        >
          {tab === "athlete" && <AthletePreview />}
          {tab === "coach" && <CoachPreview />}
          {tab === "manager" && <ManagerPreview />}
        </div>
      </div>
    </div>
  );
}

/* --------------------------------
   Feature visuals (sample data)
-------------------------------- */

const PAIRS = [
  { load: 55, rec: 70 },
  { load: 72, rec: 58 },
  { load: 40, rec: 82 },
  { load: 88, rec: 45 },
  { load: 64, rec: 66 },
  { load: 30, rec: 90 },
  { load: 12, rec: 95 },
];

function PitchLines() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1200 720"
      preserveAspectRatio="xMidYMin slice"
      fill="none"
      stroke="white"
      strokeWidth="1.5"
      className="pointer-events-none absolute inset-x-0 top-0 h-180 w-full opacity-[0.07] mask-[linear-gradient(to_bottom,black_25%,transparent_90%)]"
    >
      <rect x="60" y="40" width="1080" height="640" rx="4" />
      <line x1="600" y1="40" x2="600" y2="680" />
      <circle cx="600" cy="360" r="110" />
      <circle cx="600" cy="360" r="4" fill="white" />
      <rect x="60" y="210" width="170" height="300" />
      <rect x="60" y="290" width="70" height="140" />
      <rect x="970" y="210" width="170" height="300" />
      <rect x="1070" y="290" width="70" height="140" />
    </svg>
  );
}

/* --------------------------------
   Page
-------------------------------- */

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  // Close the mobile menu with the Escape key.
  useEffect(() => {
    if (!menuOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const year = new Date().getFullYear();

  const contactHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${CONTACT_EMAIL}&su=${encodeURIComponent(
    "Athleticore enquiry"
  )}`;

  return (
    <div className="ac-root min-h-screen bg-[#070B0E] text-neutral-100 selection:bg-[#4ADE80] selection:text-black">
      <style>{STYLES}</style>

      {/* =========================================================
          NAVIGATION
         ========================================================= */}
      <header className="sticky top-0 z-50 border-b border-white/8 bg-[#070B0E]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-lg border border-[#22C55E]/40 bg-[#22C55E]/10">
              <img
                src="/favicon.svg"
                alt=""
                className="size-6 object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </span>
            <span className="text-xl font-extrabold tracking-tight text-white">
              Athleti<span className="text-[#22C55E]">core</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-medium text-neutral-400 lg:flex">
            {NAV_LINKS.map((link) => (
              <a key={link.label} href={link.href} className="transition hover:text-white">
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="hidden rounded-lg px-4 py-2 text-sm font-semibold text-neutral-200 transition hover:text-white sm:inline-flex"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="hidden rounded-lg bg-[#22C55E] px-4 py-2 text-sm font-semibold text-black transition hover:bg-[#4ADE80] sm:inline-flex"
            >
              Get started
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              className="flex size-10 items-center justify-center rounded-lg border border-white/15 bg-white/4 text-white transition hover:bg-white/8 lg:hidden"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div id="mobile-menu" className="border-t border-white/8 bg-[#070B0E] lg:hidden">
            <nav className="mx-auto flex max-w-7xl flex-col px-6 py-3">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={closeMenu}
                  className="rounded-lg px-2 py-3 text-sm font-medium text-neutral-300 transition hover:bg-white/4 hover:text-white"
                >
                  {link.label}
                </a>
              ))}
            </nav>
            <div className="mx-auto flex max-w-7xl gap-3 px-6 pb-5 sm:hidden">
              <Link
                to="/login"
                onClick={closeMenu}
                className="flex-1 rounded-lg border border-white/15 bg-white/4 px-5 py-3 text-center text-sm font-semibold text-white"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                onClick={closeMenu}
                className="flex-1 rounded-lg bg-[#22C55E] px-5 py-3 text-center text-sm font-semibold text-black"
              >
                Get started
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* =========================================================
          HERO: headline, then the product itself
         ========================================================= */}
      <section id="product" className="relative scroll-mt-20 overflow-hidden pb-20 pt-16 sm:pt-24 lg:pb-28">
        <PitchLines />

        <div className="relative mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-4xl text-center">
            <h1 className="ac-display ac-rise ac-d1 text-balance text-[clamp(2.25rem,6vw,4.5rem)] leading-[1.03] text-white">
              Every athlete&apos;s training, recovery and progress, in one place.
            </h1>

            <p className="ac-rise ac-d2 mx-auto mt-6 max-w-2xl text-pretty text-base leading-relaxed text-neutral-400 sm:text-lg">
              Athleticore gives athletes a home for their data and gives coaches a clear view of the squad, from daily recovery to the weekly training plan.
            </p>

            <div className="ac-rise ac-d3 mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to="/register" className={BTN_PRIMARY}>
                Create athlete account
              </Link>
              <a href="#features" className={BTN_SECONDARY}>
                See what&apos;s inside
              </a>
            </div>

            <p className="ac-rise ac-d3 mt-4 text-sm text-neutral-400">
              Coach or manager?{" "}
              <Link
                to="/register?role=coach"
                className="font-semibold text-[#22C55E] underline-offset-4 hover:underline"
              >
                Request access
              </Link>
            </p>
          </div>

          <div className="ac-rise ac-d4 mt-14 sm:mt-16">
            <ProductPreview />
          </div>
        </div>
      </section>

      {/* =========================================================
          ABOUT AND TRUST
         ========================================================= */}
      <section id="about" className="scroll-mt-20 border-t border-white/8 bg-[#090D12] py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="max-w-3xl">
            <h2 className="ac-display text-balance text-3xl text-white sm:text-4xl">
              One picture for the whole squad.
            </h2>
            <p className="mt-4 max-w-2xl text-pretty leading-relaxed text-neutral-400">
              Athleticore brings training load, recovery, goals and match data into one place, so athletes and the people who support them work from the same information instead of scattered spreadsheets and chat threads.
            </p>
          </div>

          <dl className="mt-12 grid gap-10 md:grid-cols-3 md:gap-0 md:divide-x md:divide-white/8">
            {FACTS.map((fact) => {
              const Icon = fact.icon;
              return (
                <div key={fact.title} className="md:px-8 md:first:pl-0 md:last:pr-0">
                  <Icon size={20} className="text-[#22C55E]" />
                  <dt className="mt-4 font-semibold text-white">{fact.title}</dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-neutral-400">{fact.text}</dd>
                </div>
              );
            })}
          </dl>
        </div>
      </section>

      {/* =========================================================
          FEATURES
         ========================================================= */}
      <section id="features" className="scroll-mt-20 border-t border-white/8 py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="ac-display text-balance text-3xl text-white sm:text-4xl">
              Everything a training week needs.
            </h2>
            <p className="mt-4 text-pretty leading-relaxed text-neutral-400">
              Log the work, watch recovery, plan the next session and keep the coach in the loop.
            </p>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {/* Training and recovery */}
            <div className="rounded-2xl border border-white/8 bg-white/2 p-6 md:col-span-2">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <Activity size={20} className="text-[#22C55E]" />
                  <h3 className="mt-4 text-lg font-bold text-white">Training and recovery, side by side</h3>
                  <p className="mt-1.5 max-w-md text-sm leading-relaxed text-neutral-400">
                    See how hard you worked and how well you bounced back, so the next session matches how you feel.
                  </p>
                </div>
                <SampleTag />
              </div>

              <div className="mt-6 flex h-32 items-end gap-3" aria-hidden="true">
                {PAIRS.map((pair, index) => (
                  <div key={index} className="flex h-full flex-1 items-end gap-1">
                    <div className="flex-1 rounded-t bg-[#22C55E]" style={{ height: `${pair.load}%` }} />
                    <div className="flex-1 rounded-t bg-cyan-400/70" style={{ height: `${pair.rec}%` }} />
                  </div>
                ))}
              </div>
              <div className="mt-3 flex gap-4 text-xs text-neutral-400">
                <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#22C55E]" /> Training load</span>
                <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-cyan-400/70" /> Recovery</span>
              </div>
            </div>

            {/* Goals and calendar */}
            <div className="rounded-2xl border border-white/8 bg-white/2 p-6">
              <Target size={20} className="text-[#22C55E]" />
              <h3 className="mt-4 text-lg font-bold text-white">Goals and calendar</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-neutral-400">
                Set targets, plan your week and see progress at a glance.
              </p>
              <div className="mt-6 flex justify-between" aria-hidden="true">
                <Ring value={70} label="Sprint" />
                <Ring value={80} label="Sessions" />
                <Ring value={90} label="Recovery" />
              </div>
            </div>

            {/* Coach planner */}
            <div className="rounded-2xl border border-white/8 bg-white/2 p-6">
              <ClipboardList size={20} className="text-[#22C55E]" />
              <h3 className="mt-4 text-lg font-bold text-white">Sessions planned by your coach</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-neutral-400">
                Coaches build sessions for a team and athletes see them on their own dashboard.
              </p>
              <ul className="mt-5 space-y-2 text-sm" aria-hidden="true">
                {[
                  ["Speed and agility", "Mon"],
                  ["Strength", "Wed"],
                  ["Small-sided games", "Thu"],
                ].map(([name, day]) => (
                  <li key={name} className="flex items-center justify-between rounded-lg border border-white/8 bg-white/3 px-3 py-2">
                    <span className="text-neutral-200">{name}</span>
                    <span className="text-xs text-neutral-400">{day}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* AI insights */}
            <div className="rounded-2xl border border-white/8 bg-white/2 p-6 md:col-span-2">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <Sparkles size={20} className="text-[#22C55E]" />
                  <h3 className="mt-4 text-lg font-bold text-white">Insights that explain the numbers</h3>
                  <p className="mt-1.5 max-w-md text-sm leading-relaxed text-neutral-400">
                    AI looks at your training, recovery and goals and suggests what to change next.
                  </p>
                </div>
                <SampleTag label="Sample insight" />
              </div>

              <div className="mt-6 rounded-xl border border-[#22C55E]/25 bg-[#22C55E]/8 p-4">
                <p className="text-sm font-semibold text-white">Sprint speed is up 8% this month</p>
                <p className="mt-1 text-sm leading-relaxed text-neutral-300">
                  Adding two more speed sessions per week should help you keep that progress.
                </p>
              </div>
            </div>
          </div>

          {/* Slim row: team hub, and what is not built yet */}
          <div className="mt-4 grid gap-px overflow-hidden rounded-2xl border border-white/8 bg-white/8 md:grid-cols-2">
            <div className="flex items-start gap-4 bg-[#070B0E] p-6">
              <Users size={20} className="mt-0.5 shrink-0 text-[#22C55E]" />
              <div>
                <h3 className="font-bold text-white">Team hub</h3>
                <p className="mt-1 text-sm leading-relaxed text-neutral-400">
                  Create teams, invite athletes by email and keep the squad in one place.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4 bg-[#070B0E] p-6">
              <CalendarDays size={20} className="mt-0.5 shrink-0 text-neutral-500" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-white">Scouting and trials</h3>
                  <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                    Coming soon
                  </span>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-neutral-400">
                  Find trial opportunities and get noticed by clubs.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          ROLES (also the access section)
         ========================================================= */}
      <section id="roles" className="scroll-mt-20 border-t border-white/8 bg-[#090D12] py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="ac-display text-balance text-3xl text-white sm:text-4xl">
              Different jobs, one platform.
            </h2>
            <p className="mt-4 text-pretty leading-relaxed text-neutral-400">
              Anyone can start as an athlete. Coaches and managers join by request so athletes always know who they share their data with.
            </p>
          </div>

          <div className="mt-12 grid gap-12 md:grid-cols-3 md:gap-0 md:divide-x md:divide-white/8">
            {ROLE_COLUMNS.map((role) => {
              const Icon = role.icon;
              return (
                <div
                  key={role.id}
                  id={role.id}
                  className="flex scroll-mt-24 flex-col md:px-8 md:first:pl-0 md:last:pr-0"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-9 items-center justify-center rounded-lg border border-[#22C55E]/25 bg-[#22C55E]/10 text-[#22C55E]">
                      <Icon size={18} />
                    </span>
                    <h3 className="text-lg font-bold text-white">{role.label}</h3>
                    {role.inviteOnly && (
                      <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[11px] font-medium text-neutral-300">
                        Invite-only
                      </span>
                    )}
                    {role.earlyAccess && (
                      <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                        Early access
                      </span>
                    )}
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-neutral-300">{role.summary}</p>

                  <ul className="mt-5 flex-1 space-y-2.5 text-sm text-neutral-400">
                    {role.bullets.map((bullet) => (
                      <li key={bullet} className="flex items-start gap-2.5">
                        <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[#22C55E]" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    to={role.ctaTo}
                    className={`mt-8 ${role.inviteOnly ? BTN_SECONDARY : BTN_PRIMARY}`}
                  >
                    {role.ctaLabel}
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================
          HOW IT WORKS (a real sequence, so it is numbered)
         ========================================================= */}
      <section className="border-t border-white/8 py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="ac-display text-balance text-3xl text-white sm:text-4xl">
              From sign-up to your first shared session.
            </h2>
          </div>

          <ol className="mt-12 grid gap-10 md:grid-cols-4 md:gap-6">
            {STEPS.map((step, index) => (
              <li key={step.title} className="relative">
                {index < STEPS.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute left-12 right-0 top-5 hidden h-px bg-white/10 md:block"
                  />
                )}
                <span className="ac-tnum relative flex size-10 items-center justify-center rounded-full border border-[#22C55E]/50 bg-[#070B0E] text-sm font-bold text-[#22C55E]">
                  {index + 1}
                </span>
                <h3 className="mt-4 font-semibold text-white">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-neutral-400">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* =========================================================
          FAQ
         ========================================================= */}
      <section id="faq" className="scroll-mt-20 border-t border-white/8 bg-[#090D12] py-20 lg:py-24">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-4">
            <h2 className="ac-display text-balance text-3xl text-white sm:text-4xl">
              Questions, answered.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-neutral-400">
              Something missing?{" "}
              <a
                href={contactHref}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#22C55E] underline-offset-4 hover:underline"
              >
                Contact us
              </a>
              .
            </p>
          </div>

          <div className="divide-y divide-white/8 border-y border-white/8 lg:col-span-8">
            {FAQS.map((item) => (
              <details key={item.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-left font-semibold text-white [&::-webkit-details-marker]:hidden">
                  <span>{item.q}</span>
                  <Plus
                    size={18}
                    className="shrink-0 text-neutral-400 transition-transform group-open:rotate-45"
                  />
                </summary>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-neutral-400">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================
          FINAL CALL TO ACTION
         ========================================================= */}
      <section className="border-t border-white/8 py-20 lg:py-24">
        <div className="mx-auto max-w-3xl px-6 text-center lg:px-8">
          <h2 className="ac-display text-balance text-3xl text-white sm:text-4xl">
            Bring training, recovery and coaching together.
          </h2>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/register" className={BTN_PRIMARY}>
              Create athlete account
            </Link>
            <Link to="/register?role=coach" className={BTN_SECONDARY}>
              Request coach access
            </Link>
          </div>
        </div>
      </section>

      {/* =========================================================
          FOOTER
         ========================================================= */}
      <footer className="border-t border-white/8 bg-[#070B0E] pt-14 pb-8">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-lg border border-[#22C55E]/40 bg-[#22C55E]/10">
                  <img
                    src="/favicon.svg"
                    alt=""
                    className="size-5 object-contain"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                </span>
                <span className="text-lg font-extrabold tracking-tight text-white">
                  Athleti<span className="text-[#22C55E]">core</span>
                </span>
              </div>
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-neutral-400">
                Training, recovery and coaching for athletes and the people who support them.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
              <div>
                <p className="text-sm font-semibold text-white">Product</p>
                <ul className="mt-4 space-y-2.5 text-sm text-neutral-400">
                  <li><a href="#product" className="hover:text-white">Overview</a></li>
                  <li><a href="#features" className="hover:text-white">Features</a></li>
                  <li><a href="#roles" className="hover:text-white">Roles</a></li>
                  <li><a href="#faq" className="hover:text-white">FAQ</a></li>
                </ul>
              </div>

              <div>
                <p className="text-sm font-semibold text-white">Get started</p>
                <ul className="mt-4 space-y-2.5 text-sm text-neutral-400">
                  <li><Link to="/register" className="hover:text-white">Create athlete account</Link></li>
                  <li><Link to="/register?role=coach" className="hover:text-white">Request coach access</Link></li>
                  <li><Link to="/register?role=manager" className="hover:text-white">Request manager access</Link></li>
                  <li><Link to="/login" className="hover:text-white">Sign in</Link></li>
                </ul>
              </div>

              <div>
                <p className="text-sm font-semibold text-white">Company</p>
                <ul className="mt-4 space-y-2.5 text-sm text-neutral-400">
                  <li><a href="#about" className="hover:text-white">About</a></li>
                  <li><Link to="/privacy" className="hover:text-white">Privacy Policy</Link></li>
                  <li><Link to="/terms" className="hover:text-white">Terms</Link></li>
                  <li>
                    <a href={contactHref} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                      Contact
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <p className="mt-12 border-t border-white/8 pt-6 text-xs text-neutral-500">
            &copy; {year} Athleticore. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}