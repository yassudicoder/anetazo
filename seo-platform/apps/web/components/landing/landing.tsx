import {
  ArrowRight,
  BadgeCheck,
  Bot,
  FileSearch,
  Globe,
  Hand,
  Layers,
  LineChart,
  Link2,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand";
import { AGENTS, BRAND, CONTACT_EMAIL, FAQ, ONBOARDING, PLANS, STAGES } from "./data";
import { HeroVisual, Reveal, RoomDemo, WebsiteForm } from "./interactive";

const wrap = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8";

function SectionHead({ eyebrow, title, sub }: { eyebrow: string; title: string; sub?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-[12.5px] font-semibold tracking-[0.14em] text-accent uppercase">{eyebrow}</p>
      <h2 className="mt-3 text-[2rem] leading-[1.1] font-extrabold tracking-[-0.03em] text-ink sm:text-[2.5rem]">{title}</h2>
      {sub ? <p className="mt-4 text-[16px] leading-relaxed text-ink-2">{sub}</p> : null}
    </div>
  );
}

function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/80 backdrop-blur-md">
      <div className={`${wrap} flex h-14 items-center justify-between gap-3`}>
        <Link href="/" aria-label={`${BRAND} home`}>
          <BrandLogo animated />
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 text-[14px]">
          <a href="#how" className="hidden rounded-lg px-3 py-1.5 text-ink-2 hover:text-ink md:inline">How it works</a>
          <a href="#agents" className="hidden rounded-lg px-3 py-1.5 text-ink-2 hover:text-ink md:inline">Agents</a>
          <a href="#pricing" className="hidden rounded-lg px-3 py-1.5 text-ink-2 hover:text-ink md:inline">Pricing</a>
          <a href="#faq" className="hidden rounded-lg px-3 py-1.5 text-ink-2 hover:text-ink md:inline">FAQ</a>
          <Link href="/login" className="rounded-lg px-3 py-1.5 text-ink-2 hover:text-ink">Sign in</Link>
          <Link href="/register" className="as-gradient-fill rounded-lg px-3.5 py-1.5 font-semibold shadow-md shadow-[#6d4aff]/25 transition hover:-translate-y-0.5 hover:brightness-110">Start free</Link>
        </nav>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative isolate overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[44rem] opacity-50 [background-image:radial-gradient(var(--line-strong)_1px,transparent_1px)] [background-size:24px_24px] [mask-image:linear-gradient(to_bottom,black,transparent)]"
      />
      <div className={`${wrap} flex flex-col items-center pt-16 pb-20 text-center sm:pt-24`}>
        <div className="as-stagger flex flex-col items-center">
          <span className="as-gradient-soft inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-[12.5px] font-medium text-ink-2 shadow-sm">
            <Sparkles className="as-spin-slow size-3.5 text-accent" aria-hidden /> 13 AI agents · one SEO team · runs 24/7
          </span>
          <h1 className="mt-6 max-w-4xl text-[2.5rem] leading-[1.03] font-extrabold tracking-[-0.04em] text-balance text-ink sm:text-[3.6rem] lg:text-[4.4rem]">
            Your whole SEO, <span className="as-gradient-text">on autopilot</span>. End to end.
          </h1>
          <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-pretty text-ink-2">
            Paste your website. A team of AI agents audits it, plans your keywords, writes fact-checked articles, fixes titles,
            meta and schema, publishes to your site and verifies the live page. Every week, without you chasing anyone.
          </p>
          <WebsiteForm className="mt-8" />
          <p className="mt-3 text-[12.5px] text-muted">Free plan · no card · you approve what goes live (or let Autopilot decide)</p>
        </div>
        <div className="as-fade-up mt-14 w-full text-left" style={{ animationDelay: "0.35s" }}>
          <HeroVisual />
        </div>
      </div>
    </section>
  );
}

function Onboarding() {
  return (
    <section id="onboarding" className="scroll-mt-16 py-20">
      <div className={wrap}>
        <Reveal>
          <SectionHead
            eyebrow="How onboarding works"
            title="Six short steps, then the agents take over"
            sub="A guided setup teaches the team about your business once. After that, every run starts from what they already know."
          />
        </Reveal>
        <ol className="as-stagger mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ONBOARDING.map((o, n) => (
            <li key={o.title} className="as-card as-card-hover border border-line bg-surface p-5">
              <span className="as-gradient-fill grid size-8 place-items-center rounded-lg text-[13px] font-bold">{n + 1}</span>
              <h3 className="mt-3 text-[15.5px] font-semibold text-ink">{o.title}</h3>
              <p className="mt-1 text-[13.5px] leading-relaxed text-ink-2">{o.detail}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Pipeline() {
  return (
    <section id="how" className="scroll-mt-16 border-y border-line bg-surface py-20">
      <div className={wrap}>
        <Reveal>
          <SectionHead
            eyebrow="How it works"
            title="From URL to verified, published page"
            sub="One workflow, eight stages. Each stage is a real agent with its own tools, budget and log. Not one giant prompt."
          />
        </Reveal>
        <ol className="as-stagger mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STAGES.map((s, n) => (
            <li key={s.key} className="as-card as-card-hover border border-line bg-bg p-4">
              <div className="flex items-center gap-2">
                <span className="as-gradient-fill grid size-6 place-items-center rounded-full font-mono text-[11px] font-semibold">
                  {n + 1}
                </span>
                <h3 className="text-[15px] font-semibold text-ink">{s.label}</h3>
              </div>
              <p className="mt-2 text-[13.5px] leading-relaxed text-ink-2">{s.detail}</p>
            </li>
          ))}
        </ol>
        <Reveal className="mx-auto mt-12 max-w-4xl">
          <RoomDemo />
        </Reveal>
      </div>
    </section>
  );
}

function Agents() {
  return (
    <section id="agents" className="scroll-mt-16 py-20">
      <div className={wrap}>
        <Reveal>
          <SectionHead
            eyebrow="The SEO team"
            title="Thirteen specialists, one room"
            sub="Each agent is a small team of sub-agents. Watch them work in the dashboard: every speech bubble is what the agent is really doing right now."
          />
        </Reveal>
        <div className="as-stagger mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {AGENTS.map((a) => (
            <article key={a.key} className="group as-card as-card-hover border border-line bg-surface p-5">
              <div className="flex items-center justify-between">
                <span className="grid size-8 place-items-center rounded-lg bg-accent-soft text-accent transition group-hover:scale-110">
                  <Bot className="size-4" aria-hidden />
                </span>
                <span className="text-[11px] font-medium tracking-wide text-muted uppercase">
                  {STAGES.find((s) => s.key === a.stage)?.label}
                </span>
              </div>
              <h3 className="mt-3 text-[15px] font-semibold text-ink">{a.name}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-2">{a.does}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const TRUST: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: ShieldCheck, title: "Rules first, model second", body: "Counting, scoring, validation and the SEO checklist are code. The model writes and explains. It never overrules a rule." },
  { icon: FileSearch, title: "Nothing invented", body: "Evidence before writing, a claim check after. Thin evidence means the article is held, not padded." },
  { icon: Hand, title: "You stay in control", body: "Approve each publish, or turn on Autopilot and let the Quality & Fact Gate decide. Code changes always wait for you." },
  { icon: BadgeCheck, title: "Verified, not assumed", body: "After publishing, the agent opens the live page and checks title, canonical, schema and links." },
  { icon: Globe, title: "Ready for AI search", body: "AI-crawler access in robots.txt, citability checks and answer-first structure for ChatGPT, Perplexity and AI Overviews." },
  { icon: Layers, title: "One workspace per site", body: "Data, credentials, memory and history are isolated per website. Built for agencies with many clients." },
];

function Trust() {
  return (
    <section className="border-y border-line bg-surface py-20">
      <div className={wrap}>
        <Reveal>
          <SectionHead eyebrow="Why it can be trusted" title="Automation you can hand your brand to" />
        </Reveal>
        <div className="as-stagger mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TRUST.map(({ icon: Icon, title, body }) => (
            <div key={title} className="as-card as-card-hover border border-line bg-bg p-5">
              <span className="as-gradient-fill grid size-9 place-items-center rounded-lg">
                <Icon className="size-[18px]" aria-hidden />
              </span>
              <h3 className="mt-4 text-[15.5px] font-semibold text-ink">{title}</h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-ink-2">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Connects() {
  const items: { icon: LucideIcon; label: string }[] = [
    { icon: Globe, label: "WordPress plugin" },
    { icon: Layers, label: "Next.js kit" },
    { icon: Link2, label: "Ghost · Webhooks · REST" },
    { icon: LineChart, label: "Google Search Console (read-only)" },
  ];
  return (
    <section className="py-16">
      <div className={`${wrap} flex flex-col items-center gap-6 text-center`}>
        <p className="text-[14px] text-ink-2">Publishes where your site already lives</p>
        <ul className="flex flex-wrap justify-center gap-2">
          {items.map(({ icon: Icon, label }) => (
            <li key={label} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-[13.5px] text-ink transition hover:-translate-y-0.5 hover:border-accent">
              <Icon className="size-4 text-accent" aria-hidden /> {label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Pricing() {
  return (
    <section id="pricing" className="scroll-mt-16 border-t border-line py-20">
      <div className={wrap}>
        <Reveal>
          <SectionHead
            eyebrow="Pricing"
            title="Pay for the work, not per word"
            sub="Open-weight models run on our own servers, so there's no per-token bill. Every plan includes all SEO agents."
          />
        </Reveal>
        <div className="as-stagger mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {PLANS.map((p) => (
            <div
              key={p.key}
              className={`as-card as-card-hover flex flex-col border p-6 ${p.featured ? "as-gradient-soft border-accent shadow-xl" : "border-line bg-surface"}`}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-semibold text-ink">{p.name}</h3>
                {p.featured ? <span className="as-gradient-fill rounded-full px-2 py-0.5 text-[11px] font-semibold">Popular</span> : null}
              </div>
              <p className="mt-1 text-[13px] text-ink-2">{p.blurb}</p>
              <p className="mt-5 text-ink">
                <span className="text-[2rem] font-extrabold tracking-tight">{p.priceInr ? `₹${p.priceInr.toLocaleString("en-IN")}` : "₹0"}</span>
                <span className="text-[13px] text-muted"> /month</span>
              </p>
              <ul className="mt-5 flex-1 space-y-2 text-[13.5px] text-ink-2">
                {p.points.map((pt) => (
                  <li key={pt} className="flex gap-2">
                    <BadgeCheck className="mt-0.5 size-4 shrink-0 text-ok" aria-hidden /> {pt}
                  </li>
                ))}
              </ul>
              <Link
                href="/register"
                className={`mt-6 inline-flex h-10 items-center justify-center rounded-lg text-[14px] font-medium ${p.featured ? "as-gradient-fill font-semibold shadow-md hover:brightness-110" : "border border-line-strong text-ink hover:bg-surface-2"}`}
              >
                {p.priceInr ? `Choose ${p.name}` : "Start free"}
              </Link>
            </div>
          ))}
        </div>
        <p className="mt-6 text-center text-[13px] text-muted">
          Need custom limits, self-hosting or an SLA? <a href={`mailto:${CONTACT_EMAIL}`} className="text-ink underline underline-offset-2">Talk to us about Enterprise</a>.
        </p>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" className="scroll-mt-16 border-t border-line bg-surface py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <Reveal>
          <SectionHead eyebrow="FAQ" title="Straight answers" />
        </Reveal>
        <div className="mt-10 divide-y divide-line rounded-2xl border border-line bg-bg">
          {FAQ.map((f) => (
            <details key={f.q} className="group px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-medium text-ink">
                {f.q}
                <span className="text-muted transition group-open:rotate-45" aria-hidden>+</span>
              </summary>
              <p className="mt-3 text-[14px] leading-relaxed text-ink-2">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Cta() {
  return (
    <section className="px-4 py-20 sm:px-6">
      <Reveal>
        <div className="as-gradient-fill relative mx-auto flex max-w-5xl flex-col items-center overflow-hidden rounded-3xl px-6 py-16 text-center shadow-2xl shadow-[#6d4aff]/30">
          <div aria-hidden className="as-float absolute -top-16 -right-10 size-64 rounded-full bg-[#22d3ee]/30 blur-3xl" />
          <div aria-hidden className="as-float absolute -bottom-20 -left-10 size-64 rounded-full bg-white/15 blur-3xl" style={{ animationDelay: "-2s" }} />
          <h2 className="relative max-w-2xl text-[2.2rem] leading-[1.08] font-extrabold tracking-[-0.03em] text-white sm:text-[2.8rem]">
            Stop doing SEO by hand.
          </h2>
          <p className="relative mt-4 max-w-xl text-[16px] text-white/90">Give the agents your URL. Your first audit and keyword map are ready in minutes.</p>
          <div className="relative mt-8 flex w-full justify-center text-left">
            <WebsiteForm onBrand />
          </div>
        </div>
      </Reveal>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-line py-10">
      <div className={`${wrap} flex flex-col items-center justify-between gap-4 text-[13px] text-muted sm:flex-row`}>
        <div className="flex items-center gap-3 text-ink">
          <BrandLogo size="sm" />
          <span className="text-muted">© {new Date().getFullYear()} {BRAND}</span>
        </div>
        <nav className="flex gap-5">
          <a href="#how" className="hover:text-ink">How it works</a>
          <a href="#pricing" className="hover:text-ink">Pricing</a>
          <Link href="/login" className="hover:text-ink">Sign in</Link>
          <Link href="/register" className="hover:text-ink">Start free <ArrowRight className="inline size-3" aria-hidden /></Link>
        </nav>
      </div>
    </footer>
  );
}

export function Landing() {
  return (
    <div className="min-h-screen bg-bg text-ink">
      <Header />
      <main>
        <Hero />
        <Onboarding />
        <Pipeline />
        <Agents />
        <Trust />
        <Connects />
        <Pricing />
        <Faq />
        <Cta />
      </main>
      <Footer />
    </div>
  );
}
