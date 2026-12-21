"use client";

import { ArrowRight, Check, FileText, Loader2, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { cn } from "@/components/ui";
import { AGENTS, ONBOARDING, STAGES } from "./data";

/** Hero form: the visitor's website goes straight into sign-up (register reads ?website=). */
export function WebsiteForm({ className, onBrand = false }: { className?: string; onBrand?: boolean }) {
  const router = useRouter();
  const [site, setSite] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const clean = site.trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
    router.push(clean ? `/register?website=${encodeURIComponent(clean)}` : "/register");
  };
  return (
    <form onSubmit={submit} className={cn("flex w-full max-w-xl flex-col gap-2 sm:flex-row", className)}>
      <label htmlFor="hero-site" className="sr-only">
        Your website
      </label>
      <div className="flex h-12 flex-1 items-center rounded-xl border border-line-strong bg-surface text-ink px-4 shadow-sm focus-within:border-[#6d4aff] focus-within:ring-2 focus-within:ring-[#6d4aff]/30">
        <span className="font-mono text-[13px] text-muted">https://</span>
        <input
          id="hero-site"
          inputMode="url"
          autoComplete="url"
          placeholder="yourwebsite.com"
          value={site}
          onChange={(e) => setSite(e.target.value)}
          className="h-full w-full bg-transparent pl-1 text-[15px] text-ink outline-none placeholder:text-muted"
        />
      </div>
      <button
        type="submit"
        className={cn(
          "inline-flex h-12 items-center justify-center gap-2 rounded-xl px-5 text-[15px] font-semibold shadow-lg transition",
          onBrand ? "bg-white text-[#4a2fd0] hover:bg-white/90" : "as-gradient-fill shadow-[#6d4aff]/30", "hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6d4aff]",
        )}
      >
        Start free <ArrowRight className="size-4" aria-hidden />
      </button>
    </form>
  );
}

const SAY: Record<string, string> = {
  understand: "SaaS product, sells to agencies, no physical locations: city pages off.",
  audit: "48 pages crawled · 6 missing meta descriptions · 2 pages blocked from GPTBot.",
  plan: "Next topic: “how to audit a website for AI search”. Intent: informational.",
  write: "Evidence pack ready: 9 sources. Writing section 3 of 6…",
  check: "Claim in ¶4 had no source. Rewrote it from the evidence pack.",
  optimise: "Title 58 chars · meta 151 chars · Article + FAQPage JSON-LD valid · 4 internal links.",
  publish: "Published to WordPress at /blog/audit-website-for-ai-search.",
  verify: "Live page checked: title, canonical, schema and links all match. Next: refresh 2 stale posts.",
};

/** A looping walk-through of one SEO Autopilot run. Clearly labelled as an example: it is not live data. */
export function RoomDemo() {
  const [i, setI] = useState(0);
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  useEffect(() => {
    if (reduced) return;
    const t = setInterval(() => setI((n) => (n + 1) % STAGES.length), 2600);
    return () => clearInterval(t);
  }, [reduced]);
  const stage = STAGES[i];
  const agent = AGENTS.find((a) => a.stage === stage.key);
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-lg">
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-line-strong" />
          <span className="size-2.5 rounded-full bg-line-strong" />
          <span className="size-2.5 rounded-full bg-line-strong" />
        </div>
        <span className="text-[12px] text-muted">SEO Room · example run</span>
        <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent-ink">Autopilot</span>
      </div>
      <div className="grid gap-0 md:grid-cols-[13rem_1fr]">
        <ol className="border-b border-line p-3 md:border-r md:border-b-0">
          {STAGES.map((s, n) => (
            <li key={s.key}>
              <button
                type="button"
                onClick={() => setI(n)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition",
                  n === i ? "bg-surface-2 font-medium text-ink" : "text-ink-2 hover:bg-surface-2/60",
                )}
              >
                <span
                  className={cn(
                    "grid size-5 shrink-0 place-items-center rounded-full border text-[10px]",
                    n < i ? "border-ok bg-ok text-white" : n === i ? "border-accent text-accent" : "border-line-strong text-muted",
                  )}
                >
                  {n < i ? <Check className="size-3" aria-hidden /> : n === i ? <Loader2 className="size-3 animate-spin" aria-hidden /> : n + 1}
                </span>
                {s.label}
              </button>
            </li>
          ))}
        </ol>
        <div className="flex min-h-56 flex-col justify-between gap-4 p-5" aria-live="polite">
          <div>
            <p className="text-[12px] font-medium tracking-wide text-muted uppercase">{agent?.name ?? stage.label}</p>
            <p className="mt-2 font-serif text-[19px] leading-snug text-ink">{SAY[stage.key]}</p>
            <p className="mt-3 text-[13.5px] leading-relaxed text-ink-2">{stage.detail}</p>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-3">
            <div className="as-progress h-full rounded-full" style={{ width: `${((i + 1) / STAGES.length) * 100}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Fades children up when they scroll into view. Visible by default (no-JS, SSR); hidden only if below the fold on mount. */
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"idle" | "hidden" | "shown">("idle");
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof IntersectionObserver === "undefined") return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    setState("hidden");
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setState("shown");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className={cn(state === "hidden" && "opacity-0", state === "shown" && "as-fade-up", className)}
      style={state === "shown" && delay ? { animationDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}

const HERO_AGENTS = ["Business Understanding", "Site Crawler & Auditor", "Keyword & Locale Engine", "SEO Blog Writer", "Quality & Fact Gate", "Publisher & Verifier"];

/** Hero visual: an illustrative loop of onboarding (6 steps) -> agents running -> a blog published. Example only, not live data. */
export function HeroVisual() {
  const [tick, setTick] = useState(0);
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  // 0..6 onboarding steps ticking, 7..12 agents lighting up, 13 published, then hold and loop.
  const TOTAL = 16;
  useEffect(() => {
    if (reduced) {
      setTick(14);
      return;
    }
    const t = setInterval(() => setTick((n) => (n + 1) % TOTAL), 900);
    return () => clearInterval(t);
  }, [reduced]);
  const stepsDone = Math.min(tick, 6);
  const agentsDone = Math.max(0, Math.min(tick - 6, 6));
  const published = tick >= 13;
  const pct = Math.round(((stepsDone + agentsDone + (published ? 1 : 0)) / 13) * 100);
  return (
    <div className="relative mx-auto w-full max-w-5xl">
      <div aria-hidden className="as-aurora-blob absolute -inset-6 -z-10 rounded-[2rem] opacity-70 blur-3xl" />
      <style>{`.as-aurora-blob{background:radial-gradient(60% 80% at 20% 20%,rgb(109 74 255/.35),transparent 70%),radial-gradient(50% 70% at 85% 30%,rgb(34 211 238/.3),transparent 70%),radial-gradient(50% 70% at 50% 100%,rgb(59 91 253/.3),transparent 70%)}
@keyframes as-blink{0%,100%{opacity:1}50%{opacity:.35}}.as-blink{animation:as-blink 1.1s ease-in-out infinite}
@media (prefers-reduced-motion: reduce){.as-blink{animation:none}}`}</style>
      <div className="overflow-hidden rounded-2xl border border-line bg-surface/90 shadow-2xl backdrop-blur">
        <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
          <div className="flex items-center gap-1.5" aria-hidden>
            <span className="size-2.5 rounded-full bg-bad/70" />
            <span className="size-2.5 rounded-full bg-warn/70" />
            <span className="size-2.5 rounded-full bg-ok/70" />
          </div>
          <span className="text-[12px] text-muted">Illustrative example · not live data</span>
          <span className="w-12" aria-hidden />
        </div>
        <div className="h-1 bg-surface-3">
          <div className="as-progress h-full" style={{ width: `${pct}%` }} />
        </div>
        <div className="grid gap-px bg-line md:grid-cols-3">
          <div className="bg-surface p-5">
            <p className="text-[11px] font-semibold tracking-[0.12em] text-accent uppercase">1 · Onboarding</p>
            <ol className="mt-3 space-y-1.5">
              {ONBOARDING.map((o, n) => {
                const done = n < stepsDone;
                const active = n === stepsDone && tick < 6;
                return (
                  <li key={o.title} className={cn("flex items-center gap-2.5 rounded-lg px-2 py-1 text-[13px] transition", active ? "bg-accent-soft font-medium text-ink" : done ? "text-ink" : "text-muted")}>
                    <span className={cn("grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-semibold transition", done ? "as-gradient-fill" : active ? "border border-accent text-accent" : "border border-line-strong")}>
                      {done ? <Check className="size-3" aria-hidden /> : n + 1}
                    </span>
                    {o.title}
                  </li>
                );
              })}
            </ol>
          </div>
          <div className="bg-surface p-5">
            <p className="text-[11px] font-semibold tracking-[0.12em] text-accent uppercase">2 · Agents at work</p>
            <ul className="mt-3 space-y-1.5">
              {HERO_AGENTS.map((a, n) => {
                const done = n < agentsDone;
                const active = tick >= 6 && n === agentsDone && !published;
                return (
                  <li key={a} className={cn("flex items-center gap-2.5 rounded-lg px-2 py-1 text-[13px] transition", active ? "bg-accent-soft font-medium text-ink" : done ? "text-ink" : "text-muted")}>
                    <span className="grid size-5 shrink-0 place-items-center">
                      {done ? <Check className="size-4 text-ok" aria-hidden /> : active ? <Loader2 className="size-4 animate-spin text-accent" aria-hidden /> : <span className="size-1.5 rounded-full bg-line-strong" />}
                    </span>
                    {a}
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="bg-surface p-5">
            <p className="text-[11px] font-semibold tracking-[0.12em] text-accent uppercase">3 · Blog published</p>
            <div className={cn("as-card mt-3 border border-line p-4 transition duration-500", published ? "as-gradient-soft translate-y-0 opacity-100" : "translate-y-1 opacity-50")}>
              <div className="flex items-center gap-2 text-[11px] text-muted">
                <FileText className="size-3.5" aria-hidden /> yoursite.com/blog/example-post
              </div>
              <p className="mt-2 text-[14.5px] leading-snug font-semibold text-ink">How to audit a website for AI search</p>
              <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                {["Meta", "JSON-LD", "Images + alt", "Internal links"].map((t) => (
                  <span key={t} className="rounded-full border border-line bg-surface px-2 py-0.5 text-ink-2">{t}</span>
                ))}
              </div>
              <p className={cn("mt-3 inline-flex items-center gap-1.5 text-[12px] font-medium", published ? "text-ok" : "text-muted")}>
                {published ? <Check className="size-3.5" aria-hidden /> : <Sparkles className="as-blink size-3.5" aria-hidden />}
                {published ? "Live page verified" : "Waiting for the agents…"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
