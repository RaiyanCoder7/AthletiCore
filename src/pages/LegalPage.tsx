import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

import { CONTACT_EMAIL } from "@/config/site";

const PAGES = {
  privacy: {
    title: "Privacy Policy",
    intro:
      "Our full Privacy Policy is being finalised. It will explain what information Athleticore collects (such as your profile, training and recovery data), how it is used, who can see it, and how you can access or delete it.",
  },
  terms: {
    title: "Terms of Service",
    intro:
      "Our full Terms of Service are being finalised. They will explain the rules for using Athleticore, including account types, acceptable use and responsibilities.",
  },
} as const;

/*
 * PLACEHOLDER. Replace the text above with your real policy before launch
 * (and before publishing Google sign-in, which requires a privacy policy URL).
 */
export default function LegalPage({ type }: { type: keyof typeof PAGES }) {
  const page = PAGES[type];

  const contactHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${CONTACT_EMAIL}&su=${encodeURIComponent(
    `Athleticore ${page.title} question`
  )}`;

  return (
    <div className="min-h-screen bg-[#070B0E] px-6 py-16 font-sans text-neutral-100">
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-bold text-[#22C55E] transition hover:gap-3"
        >
          <ArrowLeft size={14} />
          <span>Back to home</span>
        </Link>

        <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
          {page.title}
        </h1>

        <p className="text-sm leading-relaxed text-neutral-400">{page.intro}</p>

        <p className="text-sm leading-relaxed text-neutral-400">
          In the meantime, if you have any questions about how your data is
          handled,{" "}
          <a
            href={contactHref}
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-[#22C55E] underline-offset-4 hover:underline"
          >
            contact us
          </a>
          .
        </p>
      </div>
    </div>
  );
}