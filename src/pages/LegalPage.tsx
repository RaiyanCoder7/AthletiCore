import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

import { CONTACT_EMAIL, LEGAL_LAST_UPDATED } from "@/config/site";

/*
 * DRAFT LEGAL TEXT. Written to match what AthletiCore actually does today,
 * in plain language because many readers are students. Have a lawyer review
 * it before launch, especially:
 *   - the "Young athletes" section (age and parental consent rules vary by country)
 *   - "Governing law" (name your real jurisdiction)
 *   - the AI section (it must match your AI provider's real terms)
 *   - the name of the legal entity that operates AthletiCore
 * Every statement here must stay true. If the product changes, change the text.
 */

type Block = { type: "p"; text: string } | { type: "ul"; items: string[] };

interface Section {
  id: string;
  heading: string;
  blocks: Block[];
}

interface LegalDoc {
  title: string;
  summary: string[];
  sections: Section[];
}

const p = (text: string): Block => ({ type: "p", text });
const ul = (...items: string[]): Block => ({ type: "ul", items });

const PRIVACY: LegalDoc = {
  title: "Privacy Policy",
  summary: [
    "We collect the details you give us and the training information you or your coach record, so the app can work.",
    "Your coach can see your data once you join their team with its invite code. Other athletes cannot.",
    "We do not sell your data, and we do not use it for advertising.",
    "Some features use a third-party AI service to produce suggestions.",
    "If you are under 18, a parent or guardian needs to be involved. See “Young athletes”.",
    "You can edit your profile, delete your account, or ask us questions at any time.",
  ],
  sections: [
    {
      id: "who-we-are",
      heading: "Who we are",
      blocks: [
        p(
          "AthletiCore (“we”, “us”) is a platform that helps athletes and coaches plan training, track progress and set goals. This policy explains what information we collect, how we use it, who can see it, and the choices you have. By using AthletiCore you agree to this policy."
        ),
      ],
    },
    {
      id: "what-we-collect",
      heading: "What we collect",
      blocks: [
        p("We collect only what is needed to run AthletiCore."),
        ul(
          "Account details: your name, email address and role (athlete or coach). Your password is handled by our sign-in provider and is never visible to us. If you sign in with Google, Google shares your name and email address with us.",
          "Profile details you choose to add, such as phone number, position, a short bio, age, height and weight.",
          "Training and performance records: training sessions, performance test results, goals, achievements, match records, calendar events, and recovery or readiness scores.",
          "Information your coach adds about you: notes and feedback, workload or clearance settings, attendance, goals and badges.",
          "Team details: the team you joined and the invite code you used.",
          "Basic technical information, such as your IP address and your device and browser type, which our infrastructure providers process to keep the service running and secure."
        ),
        p(
          "Some of this information, such as fitness, recovery and injury-related notes, can relate to your health. We treat it as sensitive. You decide what to record, so please add only what you are comfortable sharing with your coach."
        ),
      ],
    },
    {
      id: "how-we-use",
      heading: "How we use your information",
      blocks: [
        ul(
          "To provide AthletiCore: showing you your own data, and letting your coach plan sessions, track progress and support you.",
          "To keep accounts and the service secure, and to prevent misuse.",
          "To provide the AI suggestions and summaries you or your coach ask for.",
          "To answer your questions and support requests.",
          "To fix problems and improve the product, using information in a way that does not identify you wherever we can.",
          "To meet our legal obligations."
        ),
        p(
          "We do not sell your personal information. We do not use it to show you advertising, and we do not track you across other websites or apps."
        ),
      ],
    },
    {
      id: "who-can-see",
      heading: "Who can see your information",
      blocks: [
        p("Your information is private to you by default. It is shared only in these ways:"),
        ul(
          "You: you can see everything in your own account.",
          "Your coach: when you join a team using its invite code, that team's coach can view your profile, training sessions, performance results, goals, achievements and recovery data, and can add notes, goals, badges and workload settings for you. Only join a team if you want its coach to have this access. To end that access, ask your coach to remove you from the team, or contact us.",
          "Other athletes: other athletes on your team cannot see your profile or training data.",
          "Our service providers: companies that run parts of AthletiCore for us, including Google (Firebase) for sign-in and the database, and the AI provider described below. They may only use your information to provide their service to us.",
          "Our team: the people who operate AthletiCore may access information when needed to give support, keep the service secure or fix problems.",
          "Legal and safety: we may share information if the law requires it, or to protect someone's safety.",
          "Business changes: if AthletiCore is ever merged with or taken over by another company, your information may move with it. We will tell you before it is used under a different policy."
        ),
      ],
    },
    {
      id: "ai",
      heading: "AI features",
      blocks: [
        p(
          "Some features, such as training insights, performance summaries and squad analysis, are produced by an AI model. To create a result, we send the relevant information (for example scores, goals, readiness levels and training history) to a third-party AI service provider, which processes it and sends a response back."
        ),
        p("We only send information to the AI provider when you or your coach choose to use an AI feature."),
        p(
          "AI output can be wrong or incomplete. It is general information to support your decisions. It is not medical advice, and it does not replace the judgement of a coach or a qualified health professional."
        ),
      ],
    },
    {
      id: "young-athletes",
      heading: "Young athletes",
      blocks: [
        p(
          "AthletiCore is used by athletes of many ages, including school and college students. We take extra care with information about young people."
        ),
        ul(
          "You must be at least 13 years old to create an account.",
          "If you are under 18, a parent or guardian must know about and agree to your use of AthletiCore and to this policy. The age at which a young person can give consent alone depends on local law and can be as high as 18. Where the law requires it, we will ask for verified parental consent before we process a young person's information.",
          "Coaches, teachers and schools who add young athletes are responsible for having the permission of the athlete's parent or guardian, or of their school where that is appropriate.",
          "We do not use young people's information for advertising, behavioural tracking or marketing profiles.",
          "Parents and guardians can contact us at any time to see, correct or delete their child's information, or to withdraw their consent.",
          "If we learn that we hold information about a child under 13, or without a consent the law requires, we will delete it."
        ),
      ],
    },
    {
      id: "keeping-data",
      heading: "How long we keep your information",
      blocks: [
        p(
          "We keep your information while your account is active. You can delete your account at any time from Settings. This permanently deletes your profile and the training, goal, calendar, recovery, achievement and match records stored under it. Some copies may remain briefly in backups or logs before they are removed. Information that belongs to a coach's team, such as a session schedule or attendance record, may remain with that team."
        ),
      ],
    },
    {
      id: "your-choices",
      heading: "Your rights and choices",
      blocks: [
        ul(
          "Access and correct: you can view and edit most of your information in Profile and Settings. For anything else, contact us.",
          "Delete: you can delete your account from Settings, or ask us to do it.",
          "Get a copy: ask us and we will give you a copy of the information we hold about you.",
          "Withdraw consent or object: you can withdraw your consent or object to certain uses at any time. This may mean we can no longer provide some features.",
          "Complain: you can complain to us, and to your local data protection authority if you believe your rights have been breached."
        ),
        p(
          "Email us and we will reply within 30 days. For a child's account, a parent or guardian can make these requests."
        ),
      ],
    },
    {
      id: "security",
      heading: "Security",
      blocks: [
        p(
          "We protect your information with access rules that limit who can read or change it, encrypted connections, and the security measures of our infrastructure providers. No online service is completely secure. If you think someone has accessed your account without permission, change your password and contact us straight away. If a breach affects your information, we will tell you and the relevant authorities where the law requires it."
        ),
      ],
    },
    {
      id: "transfers",
      heading: "Where your information is stored",
      blocks: [
        p(
          "Our providers run servers in different countries, so your information may be stored or processed outside the country where you live. Where this happens, we rely on providers that apply appropriate protections."
        ),
      ],
    },
    {
      id: "changes",
      heading: "Changes to this policy",
      blocks: [
        p(
          "We may update this policy as AthletiCore grows. We will change the “Last updated” date, and for important changes we will tell you by email or in the app."
        ),
      ],
    },
    {
      id: "contact",
      heading: "Contact us",
      blocks: [
        p(
          `Questions, requests or complaints about privacy? Email us at ${CONTACT_EMAIL} or use the contact link at the bottom of this page.`
        ),
      ],
    },
  ],
};

const TERMS: LegalDoc = {
  title: "Terms of Service",
  summary: [
    "AthletiCore helps athletes and coaches plan training and track progress.",
    "You must be at least 13. If you are under 18, a parent or guardian must agree too.",
    "Keep your account secure and your information accurate.",
    "AthletiCore is not a medical service. Readiness scores, clearance settings and AI suggestions do not replace the judgement of a coach or a doctor.",
    "Be respectful, and never misuse other people's information.",
    "AthletiCore is free during early access. If we add paid plans, we will tell you first.",
  ],
  sections: [
    {
      id: "agreement",
      heading: "Agreement",
      blocks: [
        p(
          "These Terms of Service (“Terms”) are an agreement between you and AthletiCore (“we”, “us”). By creating an account or using AthletiCore you agree to these Terms and to our Privacy Policy. If you do not agree, please do not use AthletiCore."
        ),
        p("If you are under 18, your parent or guardian must also agree to these Terms on your behalf."),
      ],
    },
    {
      id: "who-can-use",
      heading: "Who can use AthletiCore",
      blocks: [
        ul(
          "You must be at least 13 years old. If you are under 18, you may only use AthletiCore with the knowledge and agreement of a parent or guardian.",
          "Coach accounts are for adults aged 18 or over.",
          "You must give accurate information and keep it up to date."
        ),
      ],
    },
    {
      id: "accounts",
      heading: "Your account",
      blocks: [
        ul(
          "Athletes can register themselves. Coach access is granted by us on request, and we may decline or remove it.",
          "Keep your password private. You are responsible for everything that happens in your account.",
          "Do not share your account, or create accounts for other people without their permission.",
          "Tell us straight away if you think your account has been misused."
        ),
      ],
    },
    {
      id: "teams-and-data",
      heading: "Teams and sharing information",
      blocks: [
        p("AthletiCore works by connecting athletes with their coaches."),
        ul(
          "Athletes join a team by entering its invite code. Joining lets that team's coach see your information and add to it, as described in our Privacy Policy.",
          "Only join teams you really belong to, and only share an invite code with the athletes it is meant for.",
          "Coaches may use athlete information only to coach, plan and support the athletes on their team. Do not share it with anyone else, or use it for any other purpose, without the athlete's permission (and a parent or guardian's permission for athletes under 18).",
          "Coaches and teachers who add or invite athletes under 18 are responsible for having the permission of the athlete's parent or guardian, or of their school where that is appropriate.",
          "A coach can remove an athlete from a team at any time, and an athlete can ask to be removed."
        ),
      ],
    },
    {
      id: "acceptable-use",
      heading: "Acceptable use",
      blocks: [
        p("You agree not to:"),
        ul(
          "break the law, or use AthletiCore to harass, bully, threaten or harm anyone",
          "pretend to be someone else, or join teams under false pretences",
          "enter false information to mislead a coach or an athlete",
          "try to reach accounts or information that are not yours, or get around the security of the service",
          "copy, scrape, reverse-engineer or overload the service",
          "upload anything you do not have the right to share, or anything unlawful or abusive"
        ),
      ],
    },
    {
      id: "health-safety",
      heading: "Health and safety",
      blocks: [
        p(
          "AthletiCore is a training-management tool. It is not a medical service and does not give medical advice, diagnosis or treatment."
        ),
        ul(
          "Readiness scores, clearance settings, workload caps and similar features depend on information entered by people, and are for guidance only.",
          "Coaches and athletes remain responsible for their own decisions about training and playing, including whether someone is fit to take part.",
          "Always get advice from a qualified health professional about injuries, pain or medical conditions. Stop and get help if you feel unwell during activity."
        ),
      ],
    },
    {
      id: "ai",
      heading: "AI-generated content",
      blocks: [
        p(
          "Some features use AI to produce suggestions and summaries. AI can make mistakes, so please check anything important. We do not promise that AI output is accurate, complete or right for you, and you are responsible for how you use it."
        ),
      ],
    },
    {
      id: "your-information",
      heading: "Your information",
      blocks: [
        p(
          "You keep ownership of the information you add to AthletiCore. You give us limited permission to store, process and display it, and to pass it to our service providers, only as needed to run the service and the features you use. We do not sell it."
        ),
      ],
    },
    {
      id: "our-property",
      heading: "Our property",
      blocks: [
        p(
          "AthletiCore, including its design, text, code and branding, belongs to us or our licensors. We give you a personal, limited, non-transferable right to use it in line with these Terms. If you send us feedback, we may use it to improve the service without owing you anything."
        ),
      ],
    },
    {
      id: "early-access",
      heading: "Early access and payments",
      blocks: [
        p(
          "AthletiCore is in early access and is currently free to use. The service may change, be unavailable at times, or contain mistakes. We may introduce paid plans or paid features in future. We will tell you before that happens, and you will never be charged unless you agree to a paid plan."
        ),
      ],
    },
    {
      id: "ending",
      heading: "Suspension and ending",
      blocks: [
        p(
          "You can stop using AthletiCore and delete your account at any time from Settings. We may suspend or remove accounts that break these Terms, put others at risk, or are used unlawfully. We may also change or stop parts of the service, and we will give notice where we reasonably can."
        ),
      ],
    },
    {
      id: "disclaimers",
      heading: "Disclaimers",
      blocks: [
        p(
          "To the fullest extent the law allows, AthletiCore is provided “as is” and “as available”, without promises that it will be uninterrupted, free of errors or right for a particular purpose."
        ),
      ],
    },
    {
      id: "liability",
      heading: "Limits on our liability",
      blocks: [
        p(
          "To the fullest extent the law allows, we are not liable for indirect or consequential losses, for loss of data or opportunity, or for injuries or losses that result from training or playing decisions made using AthletiCore. Our total liability to you for any claim is limited to the amount you paid us in the 12 months before the claim, which is nothing if you use the free service."
        ),
        p(
          "Nothing in these Terms limits liability that cannot be limited by law, including liability for fraud, or for death or personal injury caused by negligence."
        ),
      ],
    },
    {
      id: "changes",
      heading: "Changes to these Terms",
      blocks: [
        p(
          "We may update these Terms. We will change the “Last updated” date and tell you about important changes by email or in the app. If you keep using AthletiCore after a change, you accept the updated Terms."
        ),
      ],
    },
    {
      id: "governing-law",
      heading: "Governing law",
      blocks: [
        p(
          "These Terms are governed by the laws of the place where AthletiCore's operator is based, and disputes will be handled by the courts there, unless your local consumer protection law gives you the right to bring a claim elsewhere."
        ),
      ],
    },
    {
      id: "contact",
      heading: "Contact us",
      blocks: [
        p(`Questions about these Terms? Email us at ${CONTACT_EMAIL} or use the contact link at the bottom of this page.`),
      ],
    },
  ],
};

const DOCS = { privacy: PRIVACY, terms: TERMS } as const;

export default function LegalPage({ type }: { type: keyof typeof DOCS }) {
  const doc = DOCS[type];
  const other =
    type === "privacy"
      ? { to: "/terms", label: "Terms of Service" }
      : { to: "/privacy", label: "Privacy Policy" };

  const contactHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${CONTACT_EMAIL}&su=${encodeURIComponent(
    `AthletiCore ${doc.title} question`
  )}`;

  return (
    <div className="min-h-screen bg-[#070B0E] px-6 py-16 font-sans text-neutral-100">
      <div className="mx-auto max-w-3xl">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-bold text-[#22C55E] transition hover:gap-3"
        >
          <ArrowLeft size={14} />
          <span>Back to home</span>
        </Link>

        <h1 className="mt-6 text-3xl font-black tracking-tight text-white sm:text-4xl">{doc.title}</h1>
        <p className="mt-2 text-xs text-neutral-500">Last updated: {LEGAL_LAST_UPDATED}</p>

        <aside className="mt-8 border-l-4 border-[#22C55E] bg-white/5 p-5">
          <h2 className="text-sm font-black uppercase tracking-wider text-white">The short version</h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-neutral-300">
            {doc.summary.map((item, index) => (
              <li key={index} className="flex gap-2">
                <span className="text-[#22C55E]">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-neutral-500">
            This summary is for convenience. The full text below is what applies.
          </p>
        </aside>

        <nav aria-label="Contents" className="mt-8">
          <h2 className="text-sm font-black uppercase tracking-wider text-white">Contents</h2>
          <ol className="mt-3 grid gap-x-8 gap-y-1.5 text-sm sm:grid-cols-2">
            {doc.sections.map((section, index) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="text-neutral-400 underline-offset-4 transition hover:text-[#22C55E] hover:underline"
                >
                  {index + 1}. {section.heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-10 space-y-10">
          {doc.sections.map((section, index) => (
            <section key={section.id} id={section.id} className="scroll-mt-8">
              <h2 className="text-lg font-black text-white">
                {index + 1}. {section.heading}
              </h2>

              {section.blocks.map((block, blockIndex) =>
                block.type === "p" ? (
                  <p key={blockIndex} className="mt-3 text-sm leading-relaxed text-neutral-300">
                    {block.text}
                  </p>
                ) : (
                  <ul
                    key={blockIndex}
                    className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-neutral-300 marker:text-[#22C55E]"
                  >
                    {block.items.map((item, itemIndex) => (
                      <li key={itemIndex}>{item}</li>
                    ))}
                  </ul>
                )
              )}
            </section>
          ))}
        </div>

        <footer className="mt-14 flex flex-col gap-3 border-t border-white/10 pt-6 text-sm text-neutral-400 sm:flex-row sm:items-center sm:justify-between">
          <a
            href={contactHref}
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-[#22C55E] underline-offset-4 hover:underline"
          >
            Contact us about this {type === "privacy" ? "policy" : "agreement"}
          </a>
          <Link to={other.to} className="font-bold text-neutral-300 underline-offset-4 hover:text-[#22C55E] hover:underline">
            Read our {other.label}
          </Link>
        </footer>
      </div>
    </div>
  );
}