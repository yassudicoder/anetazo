"use client";

// The one-time setup as a conversation: a guide asks ONE question at a time, reads the website first so most answers arrive
// pre-filled (confirm or edit), keeps what was said as a thread you can go back to, and ends with a review before it applies.
// It drives the same state, the same required-field rules (missing()) and the same apply call as the classic form
// (setup-wizard.tsx), so both produce identical setups.
import { ArrowLeft, ArrowRight, Check, CornerDownLeft, FileText, Globe2, Loader2, Pencil, Plus, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { BrandLogo, BrandMark } from "@/components/brand";
import { SiteConnect } from "@/components/onboarding/site-connect";
import {
  CATEGORIES,
  DEFAULT_AUTOMATION,
  EMPTY,
  FREQUENCIES,
  GOALS,
  HEX,
  MARKETS,
  PER_WEEK,
  PLATFORMS,
  Reports,
  TONES,
  blank,
  mergeProposal,
  missing,
  normaliseUrl,
  validUrl,
  type StepKey,
  type WizardState,
} from "@/components/onboarding/setup-wizard";
import { Banner, Button, Spinner, cn } from "@/components/ui";
import { usePermissions } from "@/components/platform/kit";
import { useOnboardingApply, useOnboardingCatalog, useOnboardingDiscover, useOnboardingDraft } from "@/lib/autoseo-api";
import type { OnboardingAnswers, OnboardingProposal } from "@/lib/autoseo-types";
import { errorMessage } from "@/lib/api";
import { titleCase } from "@/lib/format";

/* ---------------------------------------------------------------- the questions */
type Kind = "url" | "text" | "area" | "tags" | "pick" | "multi" | "consent";
interface Opt {
  value: string;
  label: string;
}
interface Ctx {
  s: WizardState;
  proposal: OnboardingProposal | null;
}
interface Q {
  id: string;
  step: StepKey;
  kind: Kind;
  optional?: boolean;
  ask: (c: Ctx) => string;
  hint?: (c: Ctx) => string | undefined;
  placeholder?: string;
  options?: (c: Ctx) => Opt[];
  suggestions?: (c: Ctx) => string[];
  skip?: (c: Ctx) => boolean;
  read: (s: WizardState) => string | string[] | undefined;
  write: (s: WizardState, v: string | string[]) => WizardState;
  valid: (s: WizardState) => string | undefined;
  show: (s: WizardState) => string;
}

const opts = (xs: string[]): Opt[] => xs.map((x) => ({ value: x, label: x }));
const ans = (s: WizardState, patch: Partial<OnboardingAnswers>): WizardState => ({ ...s, answers: { ...s.answers, ...patch } });
const stepError = (step: StepKey, key: string) => (s: WizardState) => missing(step, s)[key];
const list = (v: string[] | undefined) => (v && v.length ? v.join(", ") : "Skipped");
const everywhere = (s: WizardState) => (s.answers.markets ?? []).some((m) => m === "Worldwide" || m === "Whole country");

const QUESTIONS: Q[] = [
  {
    id: "url", step: "business", kind: "url", placeholder: "www.yourwebsite.com",
    ask: () => "Hi, I'm your AutoSEO setup guide. Paste your website and I'll read it first, so you only have to confirm what I found.",
    hint: () => "Public pages only. I follow your robots.txt.",
    read: (s) => s.url, write: (s, v) => ({ ...s, url: String(v) }),
    valid: stepError("business", "url"), show: (s) => s.url,
  },
  {
    id: "business_name", step: "business", kind: "text", placeholder: "Your business name",
    ask: ({ s }) => (s.answers.business_name ? `I think this is “${s.answers.business_name}”. Is that how you'd like it to appear in your articles?` : "What is your business called?"),
    read: (s) => s.answers.business_name, write: (s, v) => ans(s, { business_name: String(v).trim() }),
    valid: stepError("business", "business_name"), show: (s) => s.answers.business_name ?? "",
  },
  {
    id: "description", step: "business", kind: "area", placeholder: "What you do, for whom, and what makes you different…",
    ask: ({ s }) => (s.answers.description ? "Here's how I'd describe your business. Fix anything that's off." : "In a few lines, what does your business do?"),
    hint: () => "Writers use this in every article.",
    read: (s) => s.answers.description, write: (s, v) => ans(s, { description: String(v).trim() }),
    valid: stepError("business", "description"), show: (s) => s.answers.description ?? "",
  },
  {
    id: "services", step: "business", kind: "tags", optional: true, placeholder: "e.g. SEO audit, boiler repair",
    ask: ({ s }) => (s.answers.services?.length ? "These are the products or services I found. Add or remove any." : "What do you sell or offer? Add a few."),
    hint: () => "Blogs and city pages are built around these. Press Enter after each one.",
    suggestions: ({ proposal }) => proposal?.profile?.topics ?? [],
    read: (s) => s.answers.services, write: (s, v) => ans(s, { services: v as string[] }),
    valid: () => undefined, show: (s) => list(s.answers.services),
  },
  {
    id: "ideal_customer", step: "persona", kind: "area", placeholder: "e.g. Parents of Class 12 students in Pune choosing an engineering college",
    ask: () => "Who is your ideal customer? Picture one person you'd love to hear from.",
    read: (s) => s.answers.ideal_customer, write: (s, v) => ans(s, { ideal_customer: String(v).trim() }),
    valid: stepError("persona", "ideal_customer"), show: (s) => s.answers.ideal_customer ?? "",
  },
  {
    id: "goals", step: "seo", kind: "multi", optional: true,
    ask: () => "What do you most want SEO to do for you? Pick any that apply.",
    options: () => opts(GOALS),
    read: (s) => s.answers.goals, write: (s, v) => ans(s, { goals: v as string[] }),
    valid: () => undefined, show: (s) => list(s.answers.goals),
  },
  {
    id: "primary_keywords", step: "seo", kind: "tags", placeholder: "e.g. btech colleges pune",
    ask: () => "Which searches do you most want to be found for?",
    hint: () => "The topic finder searches these first. Add 1–5.",
    suggestions: ({ proposal, s }) => [...(proposal?.profile?.topics ?? []), ...(s.answers.services ?? [])],
    read: (s) => s.answers.primary_keywords, write: (s, v) => ans(s, { primary_keywords: v as string[] }),
    valid: stepError("seo", "primary_keywords"), show: (s) => list(s.answers.primary_keywords),
  },
  {
    id: "markets", step: "seo", kind: "pick",
    ask: () => "Where are your customers?",
    options: () => opts(MARKETS),
    read: (s) => s.answers.markets?.[0], write: (s, v) => ans(s, { markets: [String(v)] }),
    valid: () => undefined, show: (s) => s.answers.markets?.[0] ?? "",
  },
  {
    id: "cities", step: "seo", kind: "tags", placeholder: "e.g. Pune, Dubai, India",
    ask: () => "Which cities or countries should I focus on?",
    hint: () => "I build one set of pages per place, only with real local facts.",
    skip: ({ s }) => everywhere(s),
    read: (s) => s.answers.cities, write: (s, v) => ans(s, { cities: v as string[] }),
    valid: (s) => (everywhere(s) ? undefined : missing("seo", s).cities), show: (s) => list(s.answers.cities),
  },
  {
    id: "competitors", step: "seo", kind: "tags", optional: true, placeholder: "https://competitor.com",
    ask: () => "Any competitors I should keep an eye on? Skip if you're not sure.",
    read: (s) => s.answers.competitors, write: (s, v) => ans(s, { competitors: v as string[] }),
    valid: () => undefined, show: (s) => list(s.answers.competitors),
  },
  {
    id: "categories", step: "content", kind: "tags", placeholder: "e.g. Guides & Tutorials",
    ask: () => "What kinds of articles should I write? Pick a few categories.",
    suggestions: () => CATEGORIES,
    read: (s) => s.answers.categories, write: (s, v) => ans(s, { categories: v as string[] }),
    valid: stepError("content", "categories"), show: (s) => list(s.answers.categories),
  },
  {
    id: "tone", step: "content", kind: "pick",
    ask: () => "How should your articles sound?",
    options: () => TONES,
    read: (s) => s.answers.tone, write: (s, v) => ans(s, { tone: String(v) }),
    valid: stepError("content", "tone"), show: (s) => TONES.find((t) => t.value === s.answers.tone)?.label ?? "",
  },
  {
    id: "publish_frequency", step: "publishing", kind: "pick",
    ask: () => "How often should I publish?",
    options: () => FREQUENCIES.map((f) => ({ value: f.value, label: f.label })),
    read: (s) => s.answers.publish_frequency, write: (s, v) => ans(s, { publish_frequency: String(v) }),
    valid: stepError("publishing", "publish_frequency"), show: (s) => FREQUENCIES.find((f) => f.value === s.answers.publish_frequency)?.label ?? "",
  },
  {
    id: "posts_per_period", step: "publishing", kind: "pick",
    ask: ({ s }) => `And how many articles each time (${(FREQUENCIES.find((f) => f.value === s.answers.publish_frequency)?.label ?? "weekly").toLowerCase()})?`,
    options: () => ["1", "2", "3", "4", "5"].map((n) => ({ value: n, label: n })),
    read: (s) => String(s.answers.posts_per_period ?? 2), write: (s, v) => ans(s, { posts_per_period: Number(v) }),
    valid: () => undefined, show: (s) => `${s.answers.posts_per_period ?? 2} per time`,
  },
  {
    id: "approve", step: "publishing", kind: "pick",
    ask: () => "Should I ask you before anything goes live?",
    hint: () => "Either way, every article passes the quality and fact gate first.",
    options: () => [
      { value: "ask", label: "Yes, ask me first (recommended)" },
      { value: "auto", label: "No, publish automatically after the quality gate" },
    ],
    read: (s) => (s.answers.approve_publish === false ? "auto" : "ask"), write: (s, v) => ans(s, { approve_publish: v === "ask" }),
    valid: () => undefined, show: (s) => (s.answers.approve_publish === false ? "Publish automatically" : "Ask me first"),
  },
  {
    id: "platform", step: "publishing", kind: "pick",
    ask: () => "Where should finished articles be published?",
    hint: () => "You'll connect it at the end. I won't run any agent before your website is connected.",
    options: () => PLATFORMS,
    read: (s) => s.answers.platform ?? "later", write: (s, v) => ans(s, { platform: String(v) }),
    valid: () => undefined, show: (s) => PLATFORMS.find((p) => p.value === (s.answers.platform ?? "later"))?.label ?? "",
  },
  {
    id: "autopilot", step: "publishing", kind: "pick",
    ask: () => "Should I run on my own on that schedule (Autopilot)?",
    hint: () => "I never start a second run while one is running or waiting for you.",
    options: () => [
      { value: "on", label: "Yes, run automatically" },
      { value: "off", label: "No, I'll press Run myself" },
    ],
    read: (s) => (s.automation.autopilot ? "on" : "off"), write: (s, v) => ({ ...s, automation: { ...s.automation, autopilot: v === "on" } }),
    valid: () => undefined, show: (s) => (s.automation.autopilot ? "Autopilot on" : "I'll press Run"),
  },
  {
    id: "consent", step: "publishing", kind: "consent",
    ask: ({ s }) => `Last one. May I read the public pages of ${s.url ? normaliseUrl(s.url).replace(/^https?:\/\//, "") : "your site"} for the audit, your brand kit and the facts in articles?`,
    hint: () => "Public pages only, following your robots.txt, at a polite rate. You can change this any time.",
    read: (s) => (s.consent ? "yes" : undefined), write: (s, v) => ({ ...s, consent: v === "yes" }),
    valid: stepError("publishing", "consent"), show: (s) => (s.consent ? "Yes, you may read my site" : ""),
  },
];

const LABELS: Record<string, string> = {
  business_name: "Business name", description: "What you do", services: "Products / services", ideal_customer: "Ideal customer", goals: "Goals",
  primary_keywords: "Main keywords", markets: "Where your customers are", cities: "Cities / countries", competitors: "Competitors", categories: "Article categories",
  tone: "Writing voice", publish_frequency: "How often", posts_per_period: "Articles each time", approve: "Before going live", platform: "Publish to",
  autopilot: "Autopilot", consent: "Allowed to read your site",
};

const STEP_INDEX: StepKey[] = ["business", "persona", "seo", "assets", "content", "publishing"];

/* ---------------------------------------------------------------- bubbles + controls */
function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => setR(window.matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  return r;
}

function Guide({ children, typing }: { children?: ReactNode; typing?: boolean }) {
  return (
    <div className="as-fade-up flex items-start gap-3">
      <span className="mt-1 flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft ring-4 ring-white">
        <BrandMark className="size-6" animated={Boolean(typing)} />
      </span>
      <div className="max-w-[min(640px,100%)] rounded-2xl rounded-tl-md border border-line bg-surface px-4 py-3 text-[15.5px] leading-relaxed text-ink shadow-sm">
        {typing ? (
          <span className="flex h-6 items-center gap-1" aria-label="Typing">
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-1.5 animate-bounce rounded-full bg-muted" style={{ animationDelay: `${i * 120}ms` }} />
            ))}
          </span>
        ) : (
          children
        )}
      </div>
    </div>
  );
}

function You({ children, onEdit }: { children: ReactNode; onEdit?: () => void }) {
  return (
    <div className="as-fade-up flex justify-end">
      <button
        type="button"
        onClick={onEdit}
        disabled={!onEdit}
        title={onEdit ? "Change this answer" : undefined}
        className="group max-w-[min(560px,92%)] rounded-2xl rounded-tr-md bg-ink px-4 py-2.5 text-left text-[14.5px] leading-snug text-white shadow-sm transition-transform enabled:hover:-translate-y-px"
      >
        <span className="line-clamp-3 break-words whitespace-pre-line">{children}</span>
        {onEdit ? <Pencil className="ml-1 inline size-3 opacity-0 transition-opacity group-hover:opacity-70" aria-hidden /> : null}
      </button>
    </div>
  );
}

const field = "w-full rounded-xl border border-line-strong bg-surface px-4 py-3 text-[15px] text-ink shadow-sm placeholder:text-muted focus:border-accent focus:ring-4 focus:ring-accent/15 focus:outline-none";

function Hint({ children }: { children: ReactNode }) {
  return <p className="mt-2 flex items-center gap-1.5 text-[12.5px] text-muted">{children}</p>;
}

function TextControl({ initial, placeholder, multiline, onSubmit, error }: { initial: string; placeholder?: string; multiline?: boolean; onSubmit: (v: string) => void; error?: string }) {
  const [v, setV] = useState(initial);
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  useEffect(() => ref.current?.focus(), []);
  const key = (e: KeyboardEvent) => {
    if (e.key === "Enter" && (!multiline || e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      onSubmit(v);
    }
  };
  return (
    <div>
      {multiline ? (
        <textarea ref={ref} rows={4} value={v} onChange={(e) => setV(e.target.value)} onKeyDown={key} placeholder={placeholder} className={cn(field, "resize-y")} aria-label={placeholder} />
      ) : (
        <input ref={ref} value={v} onChange={(e) => setV(e.target.value)} onKeyDown={key} placeholder={placeholder} className={field} aria-label={placeholder} />
      )}
      {error ? <p className="mt-1.5 text-[13px] text-bad">{error}</p> : null}
      <div className="mt-3 flex items-center gap-3">
        <Button variant="primary" onClick={() => onSubmit(v)} icon={<ArrowRight className="size-4" />}>
          Continue
        </Button>
        <span className="hidden items-center gap-1 text-[12px] text-muted sm:flex">
          press <kbd className="rounded border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[11px]">{multiline ? "⌘ Enter" : "Enter"}</kbd> <CornerDownLeft className="size-3" />
        </span>
      </div>
    </div>
  );
}

function TagsControl({ initial, suggestions, placeholder, optional, onSubmit, error }: { initial: string[]; suggestions: string[]; placeholder?: string; optional?: boolean; onSubmit: (v: string[]) => void; error?: string }) {
  const [vals, setVals] = useState(initial);
  const [draft, setDraft] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus(), []);
  const add = (t: string) => {
    const x = t.trim();
    if (x && !vals.some((y) => y.toLowerCase() === x.toLowerCase())) setVals((p) => [...p, x]);
    setDraft("");
  };
  const all = () => (draft.trim() && !vals.includes(draft.trim()) ? [...vals, draft.trim()] : vals);
  const sugg = Array.from(new Set(suggestions.map((x) => x.trim()).filter(Boolean))).filter((x) => !vals.some((y) => y.toLowerCase() === x.toLowerCase())).slice(0, 10);
  return (
    <div>
      <div className="flex min-h-[52px] flex-wrap items-center gap-1.5 rounded-xl border border-line-strong bg-surface p-2 shadow-sm focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15">
        {vals.map((x) => (
          <span key={x} className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-3 py-1 text-[13.5px] font-medium text-accent">
            {x}
            <button type="button" onClick={() => setVals((p) => p.filter((y) => y !== x))} aria-label={`Remove ${x}`} className="rounded-full opacity-70 hover:opacity-100">
              <X className="size-3" />
            </button>
          </span>
        ))}
        <input
          ref={ref}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (draft.trim()) add(draft);
              else if (vals.length || optional) onSubmit(all());
            } else if (e.key === "Backspace" && !draft && vals.length) setVals((p) => p.slice(0, -1));
          }}
          placeholder={vals.length ? "Add another…" : placeholder}
          aria-label={placeholder}
          className="h-9 min-w-[160px] flex-1 bg-transparent px-2 text-[15px] text-ink placeholder:text-muted focus:outline-none"
        />
        <button type="button" onClick={() => add(draft)} disabled={!draft.trim()} className="inline-flex h-8 items-center gap-1 rounded-full border border-dashed border-line-strong px-3 text-[12.5px] font-medium text-ink-2 hover:border-accent hover:text-accent disabled:opacity-40">
          <Plus className="size-3" /> Add
        </button>
      </div>
      {sugg.length ? (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="text-[12px] text-muted">Suggestions:</span>
          {sugg.map((x) => (
            <button key={x} type="button" onClick={() => add(x)} className="rounded-full border border-line bg-surface px-3 py-1 text-[13px] text-ink-2 transition-colors hover:border-accent hover:text-accent">
              + {x}
            </button>
          ))}
        </div>
      ) : null}
      {error ? <p className="mt-1.5 text-[13px] text-bad">{error}</p> : null}
      <div className="mt-3 flex items-center gap-3">
        <Button variant="primary" onClick={() => onSubmit(all())} icon={<ArrowRight className="size-4" />}>
          {all().length || !optional ? "Continue" : "Skip"}
        </Button>
        <span className="hidden items-center gap-1 text-[12px] text-muted sm:flex">
          <kbd className="rounded border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[11px]">Enter</kbd> adds · Enter again continues
        </span>
      </div>
    </div>
  );
}

function PickControl({ options, initial, onSubmit }: { options: Opt[]; initial?: string; onSubmit: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2.5" role="radiogroup">
      {options.map((o, i) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={initial === o.value}
          autoFocus={i === 0}
          onClick={() => onSubmit(o.value)}
          className={cn(
            "rounded-full border px-5 py-2.5 text-[14.5px] font-medium shadow-sm transition-all hover:-translate-y-px hover:border-accent hover:text-accent",
            initial === o.value ? "border-accent bg-accent-soft text-accent" : "border-line-strong bg-surface text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function MultiControl({ options, initial, onSubmit }: { options: Opt[]; initial: string[]; onSubmit: (v: string[]) => void }) {
  const [vals, setVals] = useState(initial);
  const toggle = (v: string) => setVals((p) => (p.includes(v) ? p.filter((x) => x !== v) : [...p, v]));
  return (
    <div>
      <div className="flex flex-wrap gap-2.5">
        {options.map((o) => {
          const on = vals.includes(o.value);
          return (
            <button key={o.value} type="button" aria-pressed={on} onClick={() => toggle(o.value)} className={cn("inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-[14px] font-medium shadow-sm transition-all hover:-translate-y-px", on ? "border-accent bg-accent-soft text-accent" : "border-line-strong bg-surface text-ink hover:border-accent")}>
              {on ? <Check className="size-3.5" /> : null}
              {o.label}
            </button>
          );
        })}
      </div>
      <div className="mt-3">
        <Button variant="primary" onClick={() => onSubmit(vals)} icon={<ArrowRight className="size-4" />}>
          {vals.length ? "Continue" : "Skip"}
        </Button>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- the conversation */
export function ChatSetup() {
  const perms = usePermissions();
  const router = useRouter();
  const discover = useOnboardingDiscover();
  const apply = useOnboardingApply();
  const draft = useOnboardingDraft();
  const catalog = useOnboardingCatalog();
  const reduced = useReducedMotion();
  const [state, setState] = useState<WizardState>(EMPTY);
  const [proposal, setProposal] = useState<OnboardingProposal | null>(null);
  const [idx, setIdx] = useState(0);
  const [prefilled, setPrefilled] = useState(false);
  const [reading, setReading] = useState(false);
  const [readNote, setReadNote] = useState<string | null>(null);
  const [typing, setTyping] = useState(true);
  const [error, setError] = useState<string | undefined>();
  const [reviewing, setReviewing] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const asked = useRef<Record<string, string>>({}); // the wording each question was shown with: it must not change when later answers do
  const manage = perms.reason("agents.manage");
  const done = Boolean(apply.data);

  const visible = useMemo(() => QUESTIONS.map((q, i) => ({ q, i })).filter(({ q }) => !q.skip?.({ s: state, proposal })), [state, proposal]);
  const ctx: Ctx = { s: state, proposal };

  // Resume from a saved draft (or the workspace website) and jump to the first unanswered required question.
  useEffect(() => {
    if (prefilled || !catalog.data) return;
    setPrefilled(true);
    const d = catalog.data.draft;
    const consent = Boolean(catalog.data.crawl_consent_at);
    const automation = { ...DEFAULT_AUTOMATION, ...(catalog.data.automation ?? {}) };
    let s: WizardState = { ...EMPTY, consent, automation };
    if (d) s = { ...s, url: d.website || "", answers: { ...s.answers, ...d.answers }, rooms: d.rooms?.length ? d.rooms : s.rooms };
    else if (catalog.data.website) s = { ...s, url: catalog.data.website };
    setState(s);
    // No saved draft: start at the first question, with the website we already know pre-filled, so the site is read once and
    // the rest arrives pre-filled. With a draft: continue at the first required question that is still unanswered.
    const first = d ? QUESTIONS.findIndex((q) => !q.skip?.({ s, proposal: null }) && q.valid(s)) : 0;
    setIdx(first === -1 ? QUESTIONS.length : first);
    if (d && first === -1) setReviewing(true);
  }, [catalog.data, prefilled]);

  // The guide "types" for a moment before each question (skipped for reduced motion).
  useEffect(() => {
    setTyping(true);
    const t = window.setTimeout(() => setTyping(false), reduced ? 0 : 520);
    return () => window.clearTimeout(t);
  }, [idx, reviewing, reduced]);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "end" });
  }, [idx, typing, reading, reviewing, readNote, reduced]);

  const total = visible.length + 1; // + review
  const pos = reviewing ? total : Math.max(1, visible.findIndex(({ i }) => i === idx) + 1);
  const q = QUESTIONS[idx];
  if (q && !reviewing && !typing) asked.current[q.id] = q.ask(ctx);

  const persist = (s: WizardState, at: number) => {
    if (manage) return;
    draft.mutate({ website: normaliseUrl(s.url), answers: s.answers, rooms: s.rooms, step: Math.max(0, STEP_INDEX.indexOf(QUESTIONS[Math.min(at, QUESTIONS.length - 1)].step)) });
  };

  const nextIndex = (from: number, s: WizardState, p: OnboardingProposal | null) => {
    for (let i = from + 1; i < QUESTIONS.length; i++) if (!QUESTIONS[i].skip?.({ s, proposal: p })) return i;
    return QUESTIONS.length;
  };
  const prevIndex = (from: number) => {
    for (let i = from - 1; i >= 0; i--) if (!QUESTIONS[i].skip?.({ s: state, proposal })) return i;
    return -1;
  };

  const advance = (s: WizardState, p: OnboardingProposal | null) => {
    setError(undefined);
    const n = nextIndex(idx, s, p);
    persist(s, n);
    if (n >= QUESTIONS.length) setReviewing(true);
    else setIdx(n);
  };

  const answer = (v: string | string[]) => {
    if (manage) return;
    if (q.kind !== "consent" || v === "yes") {
      const next = q.write(state, v);
      const err = q.valid(next);
      if (err) return setError(err);
      setState(next);
      if (q.id === "url") return readSite(next);
      return advance(next, proposal);
    }
    setError("I need your OK to read the site; the audit, brand kit and article facts all come from it.");
  };

  const readSite = (s: WizardState) => {
    const target = normaliseUrl(s.url);
    setReading(true);
    setReadNote(null);
    discover.mutate(target, {
      onSuccess: (r) => {
        setReading(false);
        if (r.ok && r.proposal) {
          const next = mergeProposal(s, r.proposal);
          setProposal(r.proposal);
          setState(next);
          const found = [r.proposal.brand_name, r.proposal.cities.length ? `${r.proposal.cities.length} location(s)` : null, r.proposal.platform && r.proposal.platform !== "unknown" ? `built with ${titleCase(r.proposal.platform)}` : null].filter(Boolean);
          setReadNote(`I read your site${found.length ? `: ${found.join(", ")}` : ""}. I've filled in what I could.`);
          advance(next, r.proposal);
        } else {
          setReadNote("I couldn't read that site just now, so I'll ask you instead. That's fine.");
          advance(s, null);
        }
      },
      onError: () => {
        setReading(false);
        setReadNote("I couldn't reach that site just now, so I'll ask you instead. That's fine.");
        advance(s, null);
      },
    });
  };

  const back = () => {
    setError(undefined);
    if (reviewing) {
      setReviewing(false);
      const last = prevIndex(QUESTIONS.length);
      return setIdx(last < 0 ? 0 : last);
    }
    const p = prevIndex(idx);
    if (p >= 0) setIdx(p);
  };
  const edit = (i: number) => {
    setReviewing(false);
    setError(undefined);
    setIdx(i);
  };

  const finish = () => {
    const bad = QUESTIONS.findIndex((x) => !x.skip?.(ctx) && x.valid(state));
    if (bad >= 0) {
      setReviewing(false);
      setIdx(bad);
      return setError(QUESTIONS[bad].valid(state));
    }
    const a = state.answers;
    const website = normaliseUrl(state.url) || proposal?.website || "";
    const brand = a.business_name || proposal?.profile?.brand || null;
    const profile = proposal?.profile ? { ...proposal.profile, brand } : null;
    const perWeek = Math.max(1, Math.round((a.posts_per_period ?? 1) * (PER_WEEK[a.publish_frequency ?? "weekly"] ?? 1)));
    apply.mutate({
      website,
      cities: (a.cities ?? []).map((c) => c.toLowerCase()),
      courses: proposal?.courses ?? [],
      seed_templates: proposal?.seed_templates ?? [],
      feeds: proposal?.feeds ?? [],
      teams: Array.from(new Set(["seo", ...state.rooms.filter((r) => r !== "images"), ...(state.automation.image_room ? ["images"] : [])])),
      profile,
      answers: { ...a, posts_per_week: perWeek },
      crawl_consent: state.consent,
      automation: { ...state.automation, frequency: a.publish_frequency ?? "weekly", auto_publish: !a.approve_publish },
      brand: Object.fromEntries(Object.entries(state.brand).filter(([k, v]) => (k.endsWith("font") ? Boolean(v?.trim()) : HEX.test(v ?? "")))),
      complete: true,
    });
  };

  // After completion the result is shown, then the dashboard (or Connections when no website is connected yet).
  useEffect(() => {
    if (!done) return;
    const t = window.setTimeout(() => router.push("/connections?setup=1"), 9000);
    return () => window.clearTimeout(t);
  }, [done, router]);

  if (catalog.isPending || (catalog.data && !prefilled)) {
    return (
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    );
  }
  if (done) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <Reports reports={apply.data!.reports} catalog={catalog.data} proposal={proposal} />
      </div>
    );
  }

  const pct = Math.round(((pos - 1) / Math.max(1, total - 1)) * 100);
  const past = reviewing ? visible.filter(({ q: x }) => x.id === "url") : visible.filter(({ i }) => i < idx);

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-7rem)] w-full max-w-3xl flex-col">
      {/* top bar */}
      <div className="sticky top-0 z-10 -mx-2 bg-bg/90 px-2 pt-1 pb-3 backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <BrandLogo size="sm" />
          <div className="flex items-center gap-3 text-[12.5px] text-muted">
            <span className="tabular-nums">
              {reviewing ? "Review" : `Question ${pos} of ${total - 1}`}
            </span>
            <Link href="/onboarding?form=1" className="underline-offset-2 hover:text-accent hover:underline">
              Use the classic form
            </Link>
          </div>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Setup progress">
          <div className="as-gradient-fill h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.max(4, pct)}%` }} />
        </div>
      </div>

      {manage ? (
        <Banner tone="info" title="You are viewing this project's setup" className="mb-3">
          {manage}. Only an owner, admin or developer can change it.
        </Banner>
      ) : null}

      {/* thread */}
      <div className="flex-1 space-y-4 pt-3 pb-28" aria-live="polite">
        <div className="mb-2 text-center">
          <p className="text-[26px] leading-none text-accent" style={{ fontFamily: "var(--font-caveat), cursive" }}>
            let&apos;s set you up, one question at a time
          </p>
        </div>
        {past.map(({ q: pq, i }) => (
          <div key={pq.id} className="space-y-2">
            <Guide>{asked.current[pq.id] ?? pq.ask({ s: state, proposal })}</Guide>
            <You onEdit={manage ? undefined : () => edit(i)}>{pq.show(state) || "—"}</You>
            {pq.id === "url" && readNote ? (
              <Guide>
                <span className="flex items-start gap-2">
                  <Sparkles className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                  {readNote}
                </span>
              </Guide>
            ) : null}
          </div>
        ))}

        {reading ? (
          <Guide>
            <span className="flex items-center gap-2.5">
              <Loader2 className="size-4 animate-spin text-accent" aria-hidden />
              Reading {normaliseUrl(state.url).replace(/^https?:\/\//, "")}: pages, brand, places, what you offer…
            </span>
          </Guide>
        ) : reviewing ? (
          typing ? (
            <Guide typing />
          ) : (
            <Review state={state} proposal={proposal} onEdit={edit} onFinish={finish} pending={apply.isPending} error={apply.isError ? errorMessage(apply.error) : undefined} readOnly={Boolean(manage)} />
          )
        ) : q ? (
          <div className="space-y-3">
            {typing ? (
              <Guide typing />
            ) : (
              <>
                <Guide>
                  {q.ask(ctx)}
                  {q.hint?.(ctx) ? <span className="mt-1 block text-[13px] text-muted">{q.hint(ctx)}</span> : null}
                </Guide>
                <div key={q.id} className="as-fade-up pl-12">
                  {q.kind === "url" || q.kind === "text" || q.kind === "area" ? (
                    <TextControl initial={String(q.read(state) ?? "")} placeholder={q.placeholder} multiline={q.kind === "area"} onSubmit={(v) => answer(v)} error={error} />
                  ) : q.kind === "tags" ? (
                    <TagsControl initial={(q.read(state) as string[] | undefined) ?? []} suggestions={q.suggestions?.(ctx) ?? []} placeholder={q.placeholder} optional={q.optional} onSubmit={(v) => answer(v)} error={error} />
                  ) : q.kind === "pick" ? (
                    <>
                      <PickControl options={q.options!(ctx)} initial={q.read(state) as string | undefined} onSubmit={(v) => answer(v)} />
                      {error ? <p className="mt-1.5 text-[13px] text-bad">{error}</p> : null}
                    </>
                  ) : q.kind === "multi" ? (
                    <MultiControl options={q.options!(ctx)} initial={(q.read(state) as string[] | undefined) ?? []} onSubmit={(v) => answer(v)} />
                  ) : (
                    <div>
                      <Button variant="primary" onClick={() => answer("yes")} icon={<Check className="size-4" />}>
                        Yes, go ahead
                      </Button>
                      {error ? <p className="mt-1.5 text-[13px] text-bad">{error}</p> : null}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        ) : null}
        <div ref={end} className="scroll-mb-32" />
      </div>

      {/* footer */}
      {!reading ? (
        <div className="sticky bottom-0 -mx-2 flex items-center justify-between bg-bg/90 px-2 py-3 backdrop-blur">
          <button type="button" onClick={back} disabled={!reviewing && prevIndex(idx) < 0} className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-ink-2 hover:text-accent disabled:opacity-40">
            <ArrowLeft className="size-4" /> Back
          </button>
          <span className="flex items-center gap-1.5 text-[12px] text-muted">
            <Globe2 className="size-3.5" aria-hidden /> Saved as you go. You can leave and come back.
          </span>
        </div>
      ) : null}
    </div>
  );
}

function Review({ state, proposal, onEdit, onFinish, pending, error, readOnly }: { state: WizardState; proposal: OnboardingProposal | null; onEdit: (i: number) => void; onFinish: () => void; pending: boolean; error?: string; readOnly: boolean }) {
  const rows = QUESTIONS.map((q, i) => ({ q, i })).filter(({ q }) => q.id !== "url" && !q.skip?.({ s: state, proposal }));
  return (
    <div className="space-y-3">
      <Guide>
        <span className="font-semibold">That's everything.</span> Here is what I'll set up. Tap anything to change it.
      </Guide>
      <div className="as-fade-up ml-12 overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
        <div className="flex items-center gap-2 border-b border-line bg-surface-2 px-4 py-2.5 text-[13px] font-semibold text-ink">
          <FileText className="size-4 text-accent" aria-hidden /> {state.answers.business_name || "Your business"} · {normaliseUrl(state.url).replace(/^https?:\/\//, "")}
        </div>
        <dl className="divide-y divide-line">
          {rows.map(({ q, i }) => (
            <div key={q.id} className="flex items-start justify-between gap-4 px-4 py-2.5">
              <div className="min-w-0">
                <dt className="text-[12px] font-medium text-muted">{LABELS[q.id] ?? q.id}</dt>
                <dd className="mt-0.5 line-clamp-2 text-[14px] break-words text-ink">{q.show(state) || "—"}</dd>
              </div>
              {readOnly ? null : (
                <button type="button" onClick={() => onEdit(i)} className="mt-1 shrink-0 text-[12.5px] font-medium text-accent hover:underline">
                  Edit
                </button>
              )}
            </div>
          ))}
        </dl>
      </div>
      <div className="as-fade-up ml-12 rounded-2xl border border-line bg-surface p-4 shadow-sm">
        <SiteConnect platform={state.answers.platform} />
      </div>
      {error ? (
        <Banner tone="bad" title="I couldn't finish the setup" className="ml-12">
          {error}
        </Banner>
      ) : null}
      <div className="ml-12">
        <Button variant="primary" loading={pending} disabled={readOnly} onClick={onFinish} icon={<Sparkles className="size-4" />}>
          Finish setup
        </Button>
        <p className="mt-2 text-[12.5px] text-muted">Nothing runs until your website is connected. You can change any answer later in Settings → Edit setup.</p>
      </div>
    </div>
  );
}
