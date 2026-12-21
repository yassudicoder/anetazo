"use client";

// The one-time setup. mode "first": six steps (business, persona, SEO & location, brand & assets, content, publishing &
// automation); the website is read first and pre-fills only what was actually found; completing it needs crawl
// consent, a business name and keywords, and marks the workspace onboarded once. mode "edit" (Settings → Edit setup):
// every section on one page with one save. Answers become the agents' settings and the Full SEO run's automation.
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Circle,
  ExternalLink,
  Globe,
  Info,
  MapPin,
  PartyPopper,
  Image as ImageIcon,
  Layers,
  Link2,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Wand2,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type InputHTMLAttributes, type ReactNode } from "react";
import { BrandLogo } from "@/components/brand";
import { AssetUploader } from "@/components/onboarding/assets";
import { TrainingReview } from "@/components/onboarding/training-review";
import { BrandKitPreview, ChipEditor, CopyPromptButton, FixList, MultiChoice, SuggestChips } from "@/components/onboarding/fields";
import { GoogleConnect } from "@/components/onboarding/google-connect";
import { SiteConnect, useSiteConnected } from "@/components/onboarding/site-connect";
import { usePermissions } from "@/components/platform/kit";
import { Badge, Banner, Button, Card, Input, Select, Spinner, Textarea, Toggle, cn } from "@/components/ui";
import { useOnboardingApply, useOnboardingAssets, useOnboardingCatalog, useOnboardingDiscover, useOnboardingDraft } from "@/lib/autoseo-api";
import type { AutomationPrefs, BrandInput, InstallReport, OnboardingAnswers, OnboardingCatalog, OnboardingProposal } from "@/lib/autoseo-types";
import { api, errorMessage } from "@/lib/api";
import { titleCase } from "@/lib/format";

/* ---------------------------------------------------------------- options */
export const SITE_TYPE_TO_PRODUCT: Record<string, string> = {
  saas: "Software / SaaS",
  ecommerce: "Online shop",
  local_business: "Local business / clinic / store",
  education: "College / courses",
  agency: "Agency / services",
  publisher: "Blog / media",
};
export const BUSINESS_TYPES = ["B2B", "B2C", "D2C", "Both"];
export const INDUSTRIES = ["Technology", "Healthcare", "Manufacturing", "Education", "Finance", "Real estate", "Retail", "Hospitality", "Legal", "Marketing"];
export const JOB_TITLES = ["CEO / Founder", "CTO", "Marketing Head", "Operations Manager", "HR Manager", "Purchase Manager"];
export const MARKETS = ["My city only", "Several cities", "Whole country", "Worldwide"];
export const GOALS = ["More leads / enquiries", "More sales", "Rank in my city", "Rank in more cities", "Get cited by AI search", "Fix technical SEO", "Publish blogs regularly", "Beat competitors"];
export const CATEGORIES = ["Industry Insights", "Technology", "Case Studies", "Product Updates", "Guides & Tutorials", "Company News", "How-to", "Comparisons", "FAQs"];
export const TONES = [
  { value: "professional", label: "Professional & Informative" },
  { value: "friendly", label: "Friendly & warm" },
  { value: "conversational", label: "Conversational" },
  { value: "authoritative", label: "Authoritative & expert" },
  { value: "neutral", label: "Neutral & factual" },
];
export const LENGTHS = ["600 – 900 words", "900 – 1,200 words", "1,200 – 1,500 words", "1,500 – 2,000 words", "2,000 – 3,000 words"];
export const CTAS = ["Book a Demo", "Contact Us", "Learn More", "Get a Quote", "Call Now", "Book an Appointment", "Start Free Trial", "Shop Now"];
export const FREQUENCIES = [
  { value: "daily", label: "Daily", unit: "day" },
  { value: "3x a week", label: "3 times a week", unit: "time" },
  { value: "twice a week", label: "Twice a week", unit: "time" },
  { value: "weekly", label: "Weekly", unit: "week" },
  { value: "every two weeks", label: "Every two weeks", unit: "two weeks" },
  { value: "monthly", label: "Monthly", unit: "month" },
];
export const PLATFORMS = [
  { value: "wordpress", label: "WordPress" },
  { value: "nextjs", label: "Next.js / custom site (via repo)" },
  { value: "ghost", label: "Ghost" },
  { value: "webhook", label: "Other (webhook)" },
  { value: "later", label: "Decide later" },
];
export const LANGUAGES = ["English", "Hindi", "Marathi", "Tamil", "Telugu", "Bengali", "Gujarati", "Kannada", "Spanish", "French", "German", "Portuguese", "Arabic", "Italian", "Dutch", "Japanese"];
export const PER_WEEK: Record<string, number> = { daily: 7, "3x a week": 3, "twice a week": 2, weekly: 1, "every two weeks": 0.5, monthly: 0.25 };

/* ---------------------------------------------------------------- steps */
export type StepKey = "business" | "persona" | "seo" | "assets" | "content" | "publishing";
export const STEPS: { key: StepKey; label: string; title: string; tagline: string; subtitle: string; icon: LucideIcon }[] = [
  { key: "business", label: "Business Overview", title: "Business Overview", tagline: "Tell us about your business, offerings and market.", subtitle: "Help us understand your business, offerings and market.", icon: Building2 },
  { key: "persona", label: "Target Persona", title: "Target Persona", tagline: "Define your ideal customers and their needs.", subtitle: "Help us understand who your ideal customers are.", icon: Users },
  { key: "seo", label: "SEO & Location", title: "SEO & Location", tagline: "Share the keywords and locations you want to target.", subtitle: "Tell us what keywords to target and where you want to rank.", icon: Search },
  { key: "assets", label: "Assets & Templates", title: "Assets & Templates", tagline: "Upload your image and blog templates.", subtitle: "Share your preferred visual and content templates.", icon: ImageIcon },
  { key: "content", label: "Categories & Content", title: "Categories & Content", tagline: "Set your blog categories and content preferences.", subtitle: "Organize your content and define the writing style.", icon: Layers },
  { key: "publishing", label: "Publishing Preferences", title: "Publishing Preferences", tagline: "Choose how and when your content should be published.", subtitle: "Set your publishing schedule and approval workflow.", icon: Settings2 },
];

export interface WizardState {
  url: string;
  answers: OnboardingAnswers;
  rooms: string[];
  consent: boolean;
  automation: AutomationPrefs;
  brand: BrandInput;
}

export const DEFAULT_AUTOMATION: AutomationPrefs = {
  autopilot: true,
  frequency: "weekly",
  auto_publish: false,
  auto_images: true,
  stock_photos: false,
  auto_video: false,
  backlinks: true,
  content_team: true,
  site_audit: true,
  image_room: false,
};

export const EMPTY: WizardState = {
  url: "",
  answers: { tone: "professional", content_length: "1,200 – 1,500 words", publish_frequency: "weekly", posts_per_period: 2, approve_publish: true, languages: ["English"] },
  rooms: ["seo"],
  consent: false,
  automation: DEFAULT_AUTOMATION,
  brand: {},
};

const AUTOMATION_SWITCHES: { key: keyof AutomationPrefs; title: string; body: string }[] = [
  { key: "site_audit", title: "Crawl and technical audit", body: "Every run reads your site (robots.txt respected) and lists what to fix." },
  { key: "content_team", title: "Content team", body: "Find topics, write, add pictures, SEO and schema, check quality, then publish and verify." },
  { key: "auto_images", title: "Images in articles", body: "Your own site pictures and uploaded templates first, then pictures rendered in your brand colours." },
  { key: "stock_photos", title: "Also use free stock photos", body: "Openly licensed photos when your site has none that fit. Off by default." },
  { key: "auto_video", title: "Short branded video", body: "A 10–20 second vertical video per article from its headings, in your colours (made on the server with FFmpeg)." },
  { key: "backlinks", title: "Backlinks", body: "Needs a DataForSEO connection; without it the step says “connection required” and shows no numbers." },
  { key: "image_room", title: "Image Room", body: "A weekly image SEO audit of your site (alt text, sizes, formats)." },
];

export function normaliseUrl(raw: string): string {
  const v = raw.trim();
  if (!v) return "";
  return /^https?:\/\//i.test(v) ? v : `https://${v}`;
}

/** http(s) address with a real host name (a dot, or localhost). */
export function validUrl(raw: string): boolean {
  try {
    const u = new URL(normaliseUrl(raw));
    return /^https?:$/.test(u.protocol) && (u.hostname.includes(".") || u.hostname === "localhost");
  } catch {
    return false;
  }
}

export const blank = (v: unknown) => v === undefined || v === null || (typeof v === "string" && !v.trim()) || (Array.isArray(v) && v.length === 0);

/** What is still missing on a step (required fields only). */
export function missing(step: StepKey, s: WizardState): Record<string, string> {
  const a = s.answers;
  const out: Record<string, string> = {};
  if (step === "business") {
    if (!s.url.trim()) out.url = "Enter your website";
    else if (!validUrl(s.url)) out.url = "Enter a valid website address, e.g. https://www.yourwebsite.com";
    if (blank(a.business_name)) out.business_name = "Enter your business name";
    if (blank(a.description)) out.description = "Describe your business in a few lines";
  }
  if (step === "persona" && blank(a.ideal_customer)) out.ideal_customer = "Describe your ideal customer";
  if (step === "seo") {
    if (blank(a.primary_keywords)) out.primary_keywords = "Add at least one keyword";
    const everywhere = (a.markets ?? []).some((m) => m === "Worldwide" || m === "Whole country");
    if (blank(a.cities) && blank(a.countries) && !everywhere) out.cities = "Add at least one country or city you want to rank in";
  }
  if (step === "content") {
    if (blank(a.categories)) out.categories = "Add at least one category";
    if (blank(a.tone)) out.tone = "Pick a voice";
  }
  if (step === "publishing") {
    if (blank(a.publish_frequency)) out.publish_frequency = "Pick how often";
    if (!s.consent) out.consent = "Allow AutoSEO to crawl your website to finish the setup";
  }
  return out;
}

/** Fills every EMPTY answer with what the website showed (never overwrites something the person typed). */
export function mergeProposal(s: WizardState, p: OnboardingProposal): WizardState {
  const prof = p.profile;
  const ans = s.answers;
  const fill = <T,>(cur: T | undefined, found: T | undefined): T | undefined => (blank(cur) ? found : cur);
  const product = prof?.site_type ? SITE_TYPE_TO_PRODUCT[prof.site_type] : undefined;
  const platform = p.platform && ["wordpress", "nextjs", "ghost"].includes(p.platform) ? p.platform : undefined;
  return {
    ...s,
    answers: {
      ...ans,
      business_name: fill(ans.business_name, p.brand_name || prof?.brand || undefined),
      description: fill(ans.description, prof?.summary || undefined),
      services: fill(ans.services, prof?.offerings?.length ? prof.offerings : undefined),
      product_types: fill(ans.product_types, product ? [product] : undefined),
      ideal_customer: fill(ans.ideal_customer, prof?.audience || undefined),
      cities: fill(ans.cities, p.cities.length ? p.cities.map(titleCase) : undefined),
      markets: fill(ans.markets, prof ? (prof.local ? [p.cities.length > 1 ? "Several cities" : "My city only"] : ["Whole country"]) : undefined),
      platform: fill(ans.platform, platform),
    },
  };
}

export const HEX = /^#[0-9a-fA-F]{6}$/;

/* ---------------------------------------------------------------- small pieces */
function L({ label, required, optional, error, hint, children, className }: { label: string; required?: boolean; optional?: boolean; error?: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <p className="mb-1.5 text-[13px] font-semibold text-ink">
        {label}
        {required ? <span className="ml-0.5 text-bad">*</span> : null}
        {optional ? <span className="ml-1 font-normal text-muted">(Optional)</span> : null}
      </p>
      {children}
      {error ? <p className="mt-1 text-[12px] text-bad">{error}</p> : hint ? <p className="mt-1 text-[12px] text-muted">{hint}</p> : null}
    </div>
  );
}

/** Label hint for the template uploaders: what to upload, and how many are in (10–15 recommended). */
function TemplateHint({ count, max, text }: { count: number; max: number; text: string }) {
  const enough = count >= 10;
  return (
    <span className="flex items-start gap-1.5">
      <Info className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
      <span>
        {text}{" "}
        <span className={cn("font-semibold", enough ? "text-ok" : "text-ink-2")}>
          {count}/{max} uploaded{enough ? " ✓" : count ? ` · ${10 - count} more for best results` : " · 10–15 recommended"}
        </span>
      </span>
    </span>
  );
}

function IconInput({ icon: Icon, ...rest }: { icon: LucideIcon } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <span className="relative block">
      <Icon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
      <Input {...rest} className={cn("h-10 pl-9", rest.className)} />
    </span>
  );
}

const CONFETTI_COLOURS = ["#6d4aff", "#3b5bfd", "#22d3ee", "#a78bfa", "#f472b6", "#fbbf24"];

/** A short burst of confetti when onboarding completes (hidden for reduced motion by the CSS). */
function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        left: `${(i * 37) % 100}%`,
        bg: CONFETTI_COLOURS[i % CONFETTI_COLOURS.length],
        dx: `${((i * 53) % 160) - 80}px`,
        rot: `${360 + ((i * 97) % 540)}deg`,
        dur: `${2.2 + ((i * 13) % 14) / 10}s`,
        delay: `${((i * 7) % 10) / 20}s`,
      })),
    [],
  );
  return (
    <div aria-hidden>
      {pieces.map((p, i) => (
        <span
          key={i}
          className="as-confetti"
          style={{ left: p.left, background: p.bg, animationDelay: p.delay, "--dx": p.dx, "--rot": p.rot, "--dur": p.dur } as CSSProperties}
        />
      ))}
    </div>
  );
}

export function Reports({ reports, catalog, proposal }: { reports: InstallReport[]; catalog?: OnboardingCatalog; proposal: OnboardingProposal | null }) {
  const fixes = proposal?.site_fixes ?? [];
  return (
    <div className="as-stagger space-y-4">
      <Confetti />
      <Card className="as-gradient-soft overflow-hidden rounded-[22px] p-7">
        <div className="flex items-center gap-4">
          <span className="animate-pop as-gradient-fill flex size-14 items-center justify-center rounded-2xl shadow-lg">
            <PartyPopper className="size-7" />
          </span>
          <div>
            <p className="text-[22px] font-extrabold tracking-tight text-ink">Onboarding complete 🎉</p>
            <p className="text-[13px] text-ink-2">Your answers are now the agents&apos; settings. Open a room and press Run — you can watch every agent work and see what it changed.</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Link href="/dashboard" className="as-gradient-fill inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13.5px] font-semibold shadow-md">
            Go to your dashboard <ArrowRight className="size-4" />
          </Link>
          <span className="text-[12.5px] text-muted">Opening it automatically in a few seconds…</span>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {reports.map((r) => {
            const room = catalog?.rooms.find((x) => x.key === r.team);
            const agents = r.agents.filter((a) => a.created).length;
            return (
              <div key={r.team} className="as-card as-card-hover p-4">
                <p className="text-[14px] font-semibold text-ink">{room?.name ?? titleCase(r.team)}</p>
                <p className="mt-1 text-[12.5px] text-ink-2">
                  {agents || r.pipelines.some((p) => p.created) || r.datasets.some((d) => d.created)
                    ? `${agents} agent${agents === 1 ? "" : "s"} added · ${r.pipelines.filter((p) => p.created).length} workflow(s) · ${r.datasets.filter((d) => d.created).length} empty dataset(s)`
                    : `${r.agents.length} agent${r.agents.length === 1 ? "" : "s"} ready with your answers as their settings`}
                </p>
                <Link href={`/teams/${r.team}`} className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-accent hover:underline">
                  Open the room and press Run <ArrowRight className="size-3.5" />
                </Link>
              </div>
            );
          })}
        </div>
      </Card>
      {fixes.length ? (
        <Card className="p-6">
          <p className="text-[16px] font-semibold text-ink">What to fix on your website</p>
          <p className="mt-1 text-[13px] text-ink-2">We checked the pages we read. Hand this to whoever edits your site — or let your coding agent do it.</p>
          <div className="mt-3 flex flex-wrap gap-2 text-[13px]">
            <Badge tone="bad">{proposal?.fix_summary?.critical ?? 0} critical</Badge>
            <Badge tone="warn">{proposal?.fix_summary?.major ?? 0} major</Badge>
            <Badge>{proposal?.fix_summary?.minor ?? 0} minor</Badge>
          </div>
          <div className="mt-4">
            <CopyPromptButton prompt={proposal?.fix_prompt ?? ""} />
          </div>
          <div className="mt-4">
            <FixList fixes={fixes} />
          </div>
        </Card>
      ) : null}
    </div>
  );
}

function SectionTitle({ k }: { k: StepKey }) {
  const st = STEPS.find((x) => x.key === k)!;
  return (
    <div className="mt-8 mb-4 flex items-center gap-3 border-t border-line pt-6 first:mt-2 first:border-t-0 first:pt-0">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
        <st.icon className="size-4.5" />
      </span>
      <div>
        <h2 className="text-[16px] font-bold text-ink">{st.title}</h2>
        <p className="text-[12.5px] text-ink-2">{st.subtitle}</p>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- wizard */
export function SetupWizard({ mode }: { mode: "first" | "edit" }) {
  const isEdit = mode === "edit";
  const perms = usePermissions();
  const router = useRouter();
  const discover = useOnboardingDiscover();
  const apply = useOnboardingApply();
  const draft = useOnboardingDraft();
  const catalog = useOnboardingCatalog();
  const assets = useOnboardingAssets();
  const [state, setState] = useState<WizardState>(EMPTY);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<"next" | "prev">("next");
  const [visited, setVisited] = useState<Set<number>>(new Set([0]));
  const [tried, setTried] = useState(false);
  const [proposal, setProposal] = useState<OnboardingProposal | null>(null);
  const [readFor, setReadFor] = useState("");
  const [prefilled, setPrefilled] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const manage = perms.reason("agents.manage");
  // Members without the "manage agents" permission see the saved configuration but cannot change it.
  const readOnly = Boolean(manage);
  const editing = isEdit || Boolean(catalog.data?.completed_at);
  const [dirty, setDirty] = useState(false);
  const dirtyRef = useRef(false);
  const latest = useRef<{ website: string; answers: OnboardingAnswers; rooms: string[]; step: number } | null>(null);
  const baseline = useRef<string | null>(null);
  const lastSaved = useRef("");

  const a = state.answers;
  const set = (patch: Partial<OnboardingAnswers>) => setState((s) => ({ ...s, answers: { ...s.answers, ...patch } }));
  const current = STEPS[step];
  const allMissing = () => STEPS.reduce<Record<string, string>>((acc, st) => ({ ...acc, ...missing(st.key, state) }), {});
  const errors = tried ? (isEdit ? allMissing() : missing(current.key, state)) : {};
  const show = (k: StepKey) => isEdit || current.key === k;
  const last = step === STEPS.length - 1;
  const done = Boolean(apply.data);

  // Resume: a saved draft first, then a completed onboarding (to edit it), then the workspace website.
  useEffect(() => {
    if (prefilled || !catalog.data) return;
    setPrefilled(true);
    const d = isEdit ? null : catalog.data.draft;
    const saved = catalog.data.onboarding;
    const consent = Boolean(catalog.data.crawl_consent_at);
    const automation = { ...DEFAULT_AUTOMATION, ...(catalog.data.automation ?? {}) };
    setState((s) => ({ ...s, consent: isEdit ? consent : true, automation }));
    if (d) {
      setState((s) => ({ ...s, url: d.website || s.url, answers: { ...s.answers, ...d.answers }, rooms: d.rooms?.length ? d.rooms : s.rooms }));
      const at = Math.min(STEPS.length - 1, d.step || 0);
      setStep(at);
      setVisited(new Set(Array.from({ length: at + 1 }, (_, i) => i)));
      setSavedAt(d.saved_at);
    } else if (saved) {
      setState((s) => ({ ...s, url: catalog.data!.website || saved.website || s.url, answers: { ...s.answers, ...saved.answers }, rooms: saved.rooms?.length ? saved.rooms : s.rooms }));
    } else if (catalog.data.website) {
      setState((s) => ({ ...s, url: catalog.data!.website || "" }));
    }
  }, [catalog.data, prefilled, isEdit]);

  /** Read the website and fill every empty field with what was found there. */
  const read = () => {
    const target = normaliseUrl(state.url);
    if (!target) return;
    setProposal(null);
    discover.mutate(target, {
      onSuccess: (r) => {
        setReadFor(target);
        if (!r.ok || !r.proposal) return;
        const p = r.proposal;
        setProposal(p);
        const prof = p.profile;
        setState((s) => mergeProposal(s, p));
      },
    });
  };

  const snapshot = JSON.stringify({ u: state.url, a: state.answers, r: state.rooms });
  latest.current = { website: normaliseUrl(state.url), answers: state.answers, rooms: state.rooms, step };
  const markDirty = (v: boolean) => {
    dirtyRef.current = v;
    setDirty(v);
  };
  const saveDraft = (at = step) => {
    if (manage || isEdit) return;
    lastSaved.current = snapshot;
    markDirty(false);
    draft.mutate({ website: normaliseUrl(state.url), answers: a, rooms: state.rooms, step: at }, { onSuccess: (r) => setSavedAt(r.draft.saved_at) });
  };

  // Auto-save: 1.5 s after the last change (not for the values loaded from the server, only for edits).
  useEffect(() => {
    if (!prefilled || catalog.isPending || readOnly || isEdit || apply.isPending || apply.data) return;
    if (baseline.current === null) {
      baseline.current = snapshot;
      lastSaved.current = snapshot;
      return;
    }
    if (snapshot === lastSaved.current) return;
    markDirty(true);
    const t = window.setTimeout(() => {
      lastSaved.current = snapshot;
      markDirty(false);
      draft.mutate({ website: normaliseUrl(state.url), answers: state.answers, rooms: state.rooms, step }, { onSuccess: (r) => setSavedAt(r.draft.saved_at) });
    }, 1000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot, prefilled, catalog.isPending, readOnly, isEdit, apply.isPending, apply.data]);

  // Closing, refreshing or switching away within the delay must not lose the last edit: send it right now.
  useEffect(() => {
    if (readOnly || isEdit) return;
    const flush = () => {
      if (!dirtyRef.current || !latest.current) return;
      dirtyRef.current = false;
      void api("/onboarding/draft", { method: "POST", body: latest.current, keepalive: true }).catch(() => undefined);
    };
    const onHide = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flush);
    };
  }, [readOnly, isEdit]);

  const siteConnected = useSiteConnected();
  // After completion: show the result, then open the project dashboard (or Connections when no website is connected yet).
  useEffect(() => {
    if (!done || isEdit) return;
    const t = window.setTimeout(() => router.push(siteConnected.loading || siteConnected.site ? "/dashboard" : "/connections?setup=1"), 5000);
    return () => window.clearTimeout(t);
  }, [done, router, isEdit, siteConnected.loading, siteConnected.site]);

  const go = (i: number) => {
    setDir(i < step ? "prev" : "next");
    setTried(false);
    setStep(i);
    setVisited((v) => new Set(v).add(i));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const saveAndNext = () => {
    if (readOnly) return last || isEdit ? router.push("/dashboard") : go(step + 1);
    if (isEdit) {
      setTried(true);
      if (Object.keys(allMissing()).length) return window.scrollTo({ top: 0, behavior: "smooth" });
      return complete();
    }
    setTried(true);
    if (Object.keys(missing(current.key, state)).length) return;
    if (last) return complete();
    saveDraft(step + 1);
    go(step + 1);
  };

  const complete = () => {
    // every step must be complete before activation; jump to the first one that is not
    const bad = STEPS.findIndex((s) => Object.keys(missing(s.key, state)).length);
    if (bad >= 0) {
      if (!isEdit) go(bad);
      setTried(true);
      return;
    }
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
      // How often and whether to ask before publishing are answered once (publishing step) and used for the run too.
      automation: { ...state.automation, frequency: a.publish_frequency ?? "weekly", auto_publish: !a.approve_publish },
      brand: Object.fromEntries(Object.entries(state.brand).filter(([k, v]) => (k.endsWith("font") ? Boolean(v?.trim()) : HEX.test(v ?? "")))),
      complete: true,
    });
  };

  const images = (assets.data?.items ?? []).filter((x) => x.kind === "image_template");
  const blogs = (assets.data?.items ?? []).filter((x) => x.kind === "blog_template");
  const logos = (assets.data?.items ?? []).filter((x) => x.kind === "brand_logo");
  const setAuto = (patch: Partial<AutomationPrefs>) => setState((s) => ({ ...s, automation: { ...s.automation, ...patch } }));
  const setBrand = (patch: Partial<BrandInput>) => setState((s) => ({ ...s, brand: { ...s.brand, ...patch } }));
  const catalogConsent = catalog.data?.crawl_consent_at ?? null;
  const maxFiles = assets.data?.max_per_kind ?? 15;
  const kit = proposal?.brand_kit ?? catalog.data?.brand_kit ?? null;
  // Ask once, only for what the website did not show (and what was not typed or uploaded before).
  const needBrand = [
    ...(!kit?.colors?.primary ? ["primary"] : []),
    ...(!kit?.colors?.secondary ? ["secondary"] : []),
    ...(!kit?.fonts?.heading ? ["heading_font"] : []),
    ...(!kit?.fonts?.body ? ["body_font"] : []),
    ...(!kit?.logo?.url || logos.length ? ["logo"] : []),
  ];
  const topicSuggestions = [...(proposal?.profile?.topics ?? []), ...(a.services ?? [])];
  const freq = FREQUENCIES.find((f) => f.value === a.publish_frequency) ?? FREQUENCIES[3];
  const pct = Math.round(((step + 1) / STEPS.length) * 100);
  const readFailed = discover.isError || (discover.data && !discover.data.ok);

  return (
    <div className="w-full max-w-6xl">
      {/* header */}
      <div className="as-gradient-soft as-card mb-5 flex flex-wrap items-center justify-between gap-4 rounded-[22px] px-6 py-5">
        <div className="flex flex-wrap items-center gap-5">
          <BrandLogo size="lg" animated />
          <span className="hidden h-10 w-px bg-line-strong sm:block" aria-hidden />
          <div>
            <h1 className="text-[28px] font-extrabold tracking-tight text-ink">{isEdit ? "Edit setup" : "Customer Onboarding"}</h1>
            <p className="mt-0.5 text-[13.5px] text-ink-2">
              {isEdit
                ? "Everything you told us at setup, on one page. Save once; the next run uses the new values."
                : "A simple 6-step setup to help our AI create SEO content that aligns with your business, audience and goals."}
            </p>
          </div>
        </div>
        {isEdit ? null : (
          <span className="as-glow inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent-soft px-4 py-2 text-[13px] font-semibold text-accent">
            <Sparkles className="size-4" /> Onboarding Flow – 6 Steps
          </span>
        )}
      </div>

      {readOnly && !done ? (
        <Banner tone="info" title="You are viewing this project's onboarding settings" className="mb-4">
          {manage}. Only an owner, admin or developer can change them. Nothing you open here is overwritten.
        </Banner>
      ) : isEdit && apply.data ? (
        <Banner tone="ok" title="Setup saved" className="mb-4">
          The agents and the Full SEO run use the new values from their next run.
          {apply.data.automation?.trigger === "schedule" ? " Autopilot is on." : " Autopilot is off: start runs from the SEO Room."}
        </Banner>
      ) : null}

      {catalog.isPending || (catalog.data && !prefilled) ? (
        <div className="flex justify-center py-24" aria-live="polite">
          <Spinner />
        </div>
      ) : done && !isEdit ? (
        <Reports reports={apply.data!.reports} catalog={catalog.data} proposal={proposal} />
      ) : (
        <>
        {isEdit ? null : (
        <div key={`tag-${step}`} className="as-fade-up mb-3 flex flex-wrap items-center gap-3 px-1">
          <span className="as-gradient-fill flex size-9 items-center justify-center rounded-full text-[16px] font-extrabold shadow-md">{step + 1}</span>
          <h2 className="text-[20px] font-extrabold tracking-tight text-ink">{current.title}</h2>
          <p className="text-[13px] text-ink-2">{current.tagline}</p>
        </div>
        )}
        <Card className="overflow-hidden rounded-[22px] p-0 shadow-[var(--shadow-lg)]">
          <div className={cn("grid grid-cols-[minmax(0,1fr)]", !isEdit && "md:grid-cols-[240px_minmax(0,1fr)]")}>
            {/* sidebar */}
            <nav hidden={isEdit} className="border-b border-line bg-surface-2/60 p-4 md:border-r md:border-b-0" aria-label="Onboarding steps">
              <div className="mb-4 px-2">
                <BrandLogo size="sm" />
                <p className="mt-1 pl-8 text-[11px] font-medium tracking-wide text-muted uppercase">AI SEO Agent</p>
              </div>
              <ol className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
                {STEPS.map((s, i) => {
                  const active = i === step;
                  const complete = visited.has(i) && i !== step && !Object.keys(missing(s.key, state)).length;
                  const Icon = s.icon;
                  return (
                    <li key={s.key} className="shrink-0">
                      <button
                        type="button"
                        onClick={() => go(i)}
                        aria-current={active ? "step" : undefined}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12.5px] transition-all duration-200",
                          active ? "as-gradient-fill font-semibold shadow-md" : "text-ink-2 hover:translate-x-0.5 hover:bg-surface",
                        )}
                      >
                        {complete ? (
                          <CheckCircle2 className="animate-pop size-4 shrink-0 text-ok" />
                        ) : active ? (
                          <Icon className="size-4 shrink-0" />
                        ) : visited.has(i) ? (
                          <Circle className="size-4 shrink-0 text-muted" />
                        ) : (
                          <Icon className="size-4 shrink-0 text-muted" />
                        )}
                        <span>
                          {i + 1}. {s.label}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
              {savedAt ? <p className="mt-4 hidden px-2 text-[11px] text-muted md:block">Draft saved {new Date(savedAt).toLocaleString()}</p> : null}
            </nav>

            {/* main */}
            <div className="min-w-0 p-6 md:p-7">
              <div hidden={isEdit} className="flex items-center justify-between gap-3 border-b border-line pb-4">
                <p className="text-[15px] font-semibold text-ink">Customer Onboarding</p>
                <div className="w-36 text-right">
                  <p className="text-[12px] font-medium text-ink-2">
                    Step {step + 1} of {STEPS.length}
                  </p>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Onboarding progress">
                    <div className="as-progress h-full rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </div>

              <div key={step} className={dir === "next" ? "as-step-next" : "as-step-prev"}>
              <fieldset disabled={readOnly} className="m-0 min-w-0 border-0 p-0">
              <div hidden={isEdit} className="mt-5 mb-6 flex items-center gap-3.5">
                <span className="as-float flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent ring-1 ring-accent/20">
                  <current.icon className="size-6" />
                </span>
                <div>
                  <h2 className="text-[20px] font-bold text-ink">{current.title}</h2>
                  <p className="text-[13px] text-ink-2">{current.subtitle}</p>
                </div>
              </div>

              {/* 1. business overview */}
              {isEdit ? <SectionTitle k="business" /> : null}
              {show("business") ? (
                <div className="grid gap-5 md:grid-cols-2">
                  <L label="Website URL" required error={errors.url}>
                    <div className="flex gap-2">
                      <IconInput icon={Link2} value={state.url} onChange={(e) => setState((s) => ({ ...s, url: e.target.value }))} placeholder="https://www.yourwebsite.com" autoFocus />
                      <Button
                        variant="secondary"
                        icon={<Wand2 className="size-4" />}
                        loading={discover.isPending}
                        onClick={read}
                        disabledReason={manage ?? (!state.url.trim() ? "Enter your website first" : null)}
                        className="h-10 shrink-0"
                      >
                        {readFor && readFor === normaliseUrl(state.url) ? "Read again" : "Auto-fill"}
                      </Button>
                    </div>
                  </L>
                  <L label="Business Name" required error={errors.business_name}>
                    <IconInput icon={Building2} value={a.business_name ?? ""} onChange={(e) => set({ business_name: e.target.value })} placeholder="Enter business name" />
                  </L>
                  {discover.isPending ? (
                    <div className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 p-4 md:col-span-2">
                      <Spinner />
                      <div>
                        <p className="text-[13.5px] font-medium text-ink">Reading your website…</p>
                        <p className="text-[12.5px] text-muted">Sitemap → pages → brand colours and fonts → what to fix. Empty fields are filled from what we find. Small sites take under a minute.</p>
                      </div>
                    </div>
                  ) : readFailed ? (
                    <Banner tone="warn" title="We could not read the site" className="md:col-span-2">
                      {discover.isError ? errorMessage(discover.error) : discover.data?.error ?? "No usable pages were found."} Fill in the fields yourself; the room reads the site again on its first run.
                    </Banner>
                  ) : proposal ? (
                    <Banner tone="ok" title={`Filled in from ${proposal.pages_read} page(s) of your site`} className="md:col-span-2">
                      {proposal.profile?.site_type_label ?? "Website"}
                      {proposal.platform && proposal.platform !== "unknown" ? ` · built with ${titleCase(proposal.platform)}` : ""}. Check every field and correct anything that looks wrong.
                    </Banner>
                  ) : null}
                  <L label="Business Description" required error={errors.description} className="md:col-span-2">
                    <Textarea
                      rows={4}
                      maxLength={3000}
                      value={a.description ?? ""}
                      onChange={(e) => set({ description: e.target.value })}
                      placeholder="Describe your business, what you do, your products/services, and what makes you different."
                    />
                    <p className="mt-1 text-right text-[11.5px] text-muted tabular">{(a.description ?? "").length} / 3,000</p>
                  </L>
                  <L label="Products / Services" hint="Press Enter after each one. Blogs and city pages are built around these.">
                    <ChipEditor values={a.services ?? []} onChange={(v) => set({ services: v })} placeholder="e.g. SEO, CRM, Consulting" />
                  </L>
                  <L label="Unique Value / USP" hint="Writers mention it where it fits.">
                    <IconInput icon={Star} value={a.usp ?? ""} onChange={(e) => set({ usp: e.target.value })} placeholder="Your key differentiator" maxLength={600} />
                  </L>
                </div>
              ) : null}

              {/* 2. target persona */}
              {isEdit ? <SectionTitle k="persona" /> : null}
              {show("persona") ? (
                <div className="grid gap-5 md:grid-cols-2">
                  <L label="Who is your ideal customer?" required error={errors.ideal_customer} className="md:col-span-2">
                    <Textarea
                      rows={3}
                      maxLength={1000}
                      value={a.ideal_customer ?? ""}
                      onChange={(e) => set({ ideal_customer: e.target.value })}
                      placeholder="Describe your target customer (e.g. industry, company size, age, location, what they need)."
                    />
                  </L>
                  <L label="Target Industries" className="md:col-span-2">
                    <ChipEditor values={a.industries ?? []} onChange={(v) => set({ industries: v })} placeholder="Add an industry" />
                    <SuggestChips options={INDUSTRIES} values={a.industries ?? []} onAdd={(v) => set({ industries: [...(a.industries ?? []), v] })} />
                  </L>
                  <L label="Job Titles / Designations">
                    <ChipEditor values={a.job_titles ?? []} onChange={(v) => set({ job_titles: v })} placeholder="e.g. CTO, Marketing Head" />
                    <SuggestChips options={JOB_TITLES} values={a.job_titles ?? []} onAdd={(v) => set({ job_titles: [...(a.job_titles ?? []), v] })} />
                  </L>
                  <L label="Business Type">
                    <Select value={a.business_type ?? ""} onChange={(e) => set({ business_type: e.target.value })} className="h-10">
                      <option value="">Choose…</option>
                      {(a.business_type && !BUSINESS_TYPES.includes(a.business_type) ? [...BUSINESS_TYPES, a.business_type] : BUSINESS_TYPES).map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </Select>
                  </L>
                  <L label="Customer Pain Points" hint="Blogs answer these problems first." className="md:col-span-2">
                    <Textarea rows={3} maxLength={1000} value={a.pain_points ?? ""} onChange={(e) => set({ pain_points: e.target.value })} placeholder="What challenges or problems do they face?" />
                  </L>
                </div>
              ) : null}

              {/* 3. SEO & location */}
              {isEdit ? <SectionTitle k="seo" /> : null}
              {show("seo") ? (
                <div className="grid gap-5">
                  <L label="Primary Keywords" required error={errors.primary_keywords} hint="The searches you most want to be found for. The topic finder searches these first.">
                    <ChipEditor values={a.primary_keywords ?? []} onChange={(v) => set({ primary_keywords: v })} placeholder="e.g. AI SEO agent" />
                    <SuggestChips label="From your site" options={topicSuggestions} values={a.primary_keywords ?? []} onAdd={(v) => set({ primary_keywords: [...(a.primary_keywords ?? []), v] })} />
                  </L>
                  <L label="Secondary / Related Keywords">
                    <ChipEditor values={a.secondary_keywords ?? []} onChange={(v) => set({ secondary_keywords: v })} placeholder="e.g. blog writing, keyword ranking" />
                  </L>
                  <L label="Keywords to Avoid" optional hint="Brand names, restricted terms. Writers never use them and the quality gate blocks them.">
                    <ChipEditor values={a.avoid_keywords ?? []} onChange={(v) => set({ avoid_keywords: v })} placeholder="e.g. competitor brand names" />
                  </L>
                  <div className="grid gap-5 md:grid-cols-2">
                    {isEdit ? (
                    <L label="Market reach">
                      <MultiChoice options={MARKETS} values={a.markets ?? []} onChange={(v) => set({ markets: v })} allowOther={false} />
                    </L>
                    ) : null}
                    <L label="Target Locations" required={!(a.markets ?? []).some((m) => m === "Worldwide")} error={errors.cities}>
                      <p className="mb-1 flex items-center gap-1.5 text-[12px] font-medium text-ink-2"><MapPin className="size-3.5 text-accent" /> Countries / regions</p>
                      <ChipEditor values={a.countries ?? []} onChange={(v) => set({ countries: v })} placeholder="e.g. India, UAE, United States" />
                      <p className="mt-3 mb-1 flex items-center gap-1.5 text-[12px] font-medium text-ink-2"><MapPin className="size-3.5 text-accent" /> Cities</p>
                      <ChipEditor values={a.cities ?? []} onChange={(v) => set({ cities: v })} placeholder="e.g. Pune, Dubai" hint="Each city gets its own city page (checked against copy-paste doorway pages). Countries guide keywords and writing." />
                    </L>
                  </div>
                  {isEdit ? (
                  <>
                  <div className="grid gap-5 md:grid-cols-2">
                    <L label="Competitors" optional hint="Their new posts become topic ideas.">
                      <ChipEditor values={a.competitors ?? []} onChange={(v) => set({ competitors: v })} placeholder="https://competitor.com" />
                    </L>
                    <L label="SEO Goals" optional>
                      <MultiChoice options={GOALS} values={a.goals ?? []} onChange={(v) => set({ goals: v })} allowOther={false} />
                    </L>
                  </div>
                  <L label="Sitemap URL" optional hint="Only if it is not at /sitemap.xml or listed in your robots.txt. The crawler always follows your robots.txt.">
                    <IconInput icon={Link2} value={a.sitemap_url ?? ""} onChange={(e) => set({ sitemap_url: e.target.value })} placeholder="https://www.yourwebsite.com/sitemap_index.xml" maxLength={500} />
                  </L>
                  </>
                  ) : null}
                </div>
              ) : null}

              {/* 4. assets & templates */}
              {isEdit ? <SectionTitle k="assets" /> : null}
              {show("assets") ? (
                <div className="space-y-6">
                  <L
                    label="Image Templates (10–15)"
                    hint={<TemplateHint count={images.length} max={maxFiles} text="Upload your branded image templates (e.g., blog banners, infographics, social graphics etc.). They are used in your blogs first when their file name fits the section — name files clearly (e.g. dental-clinic-reception.jpg)." />}
                  >
                    {assets.isPending ? <Spinner /> : <AssetUploader kind="image_template" items={images} max={maxFiles} disabledReason={manage} />}
                  </L>
                  <L
                    label="Blog Templates (10–15)"
                    hint={<TemplateHint count={blogs.length} max={maxFiles} text="Upload sample blogs or blog layout templates to match your content style and structure. The writers follow their structure, depth and voice — they never copy the text." />}
                  >
                    {assets.isPending ? <Spinner /> : <AssetUploader kind="blog_template" items={blogs} max={maxFiles} disabledReason={manage} />}
                  </L>
                  {isEdit ? (
                  <>
                  <div className="rounded-xl border border-line p-4">
                    <p className="mb-3 text-[13px] font-semibold text-ink">Brand kit from your website</p>
                    {kit ? <BrandKitPreview kit={kit} imagesFound={proposal?.images_found} /> : <p className="text-[12.5px] text-muted">Use “Auto-fill” in step 1 to read your colours, fonts, logo and photos. Pictures made for blogs use them.</p>}
                  </div>
                  {needBrand.length ? (
                    <div className="rounded-xl border border-accent/30 bg-accent-soft/40 p-4">
                      <p className="text-[13px] font-semibold text-ink">We could not find these on your website</p>
                      <p className="mt-0.5 text-[12.5px] text-ink-2">Tell us once and every picture and video uses them. Leave anything blank to use a neutral default.</p>
                      <div className="mt-3 grid gap-4 md:grid-cols-2">
                        {needBrand.includes("primary") ? (
                          <L label="Main brand colour" hint="Hex, e.g. #1f6feb" error={state.brand.primary && !HEX.test(state.brand.primary) ? "Use the #RRGGBB form" : undefined}>
                            <div className="flex gap-2">
                              <input type="color" aria-label="Pick the main colour" value={HEX.test(state.brand.primary ?? "") ? state.brand.primary! : "#1f6feb"} onChange={(e) => setBrand({ primary: e.target.value })} className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-line bg-surface" />
                              <Input value={state.brand.primary ?? ""} onChange={(e) => setBrand({ primary: e.target.value.trim() })} placeholder="#1f6feb" className="h-10" />
                            </div>
                          </L>
                        ) : null}
                        {needBrand.includes("secondary") ? (
                          <L label="Second colour" optional error={state.brand.secondary && !HEX.test(state.brand.secondary) ? "Use the #RRGGBB form" : undefined}>
                            <div className="flex gap-2">
                              <input type="color" aria-label="Pick the second colour" value={HEX.test(state.brand.secondary ?? "") ? state.brand.secondary! : "#0f172a"} onChange={(e) => setBrand({ secondary: e.target.value })} className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-line bg-surface" />
                              <Input value={state.brand.secondary ?? ""} onChange={(e) => setBrand({ secondary: e.target.value.trim() })} placeholder="#0f172a" className="h-10" />
                            </div>
                          </L>
                        ) : null}
                        {needBrand.includes("heading_font") ? (
                          <L label="Heading font" optional hint="A Google Fonts name works best, e.g. Poppins">
                            <Input value={state.brand.heading_font ?? ""} onChange={(e) => setBrand({ heading_font: e.target.value })} placeholder="Poppins" maxLength={60} className="h-10" />
                          </L>
                        ) : null}
                        {needBrand.includes("body_font") ? (
                          <L label="Body font" optional>
                            <Input value={state.brand.body_font ?? ""} onChange={(e) => setBrand({ body_font: e.target.value })} placeholder="Inter" maxLength={60} className="h-10" />
                          </L>
                        ) : null}
                        {needBrand.includes("logo") ? (
                          <L label="Logo" optional hint="PNG with a transparent background works best. Used on generated pictures and videos." className="md:col-span-2">
                            {assets.isPending ? <Spinner /> : <AssetUploader kind="brand_logo" items={logos} max={1} disabledReason={manage} />}
                          </L>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                  </>
                  ) : null}
                </div>
              ) : null}

              {/* 5. categories & content */}
              {isEdit ? <SectionTitle k="content" /> : null}
              {show("content") ? (
                <div className="grid gap-5 md:grid-cols-2">
                  <L label="Blog Categories" required error={errors.categories} className="md:col-span-2">
                    <ChipEditor values={a.categories ?? []} onChange={(v) => set({ categories: v })} placeholder="Add a category" />
                    <SuggestChips options={CATEGORIES} values={a.categories ?? []} onAdd={(v) => set({ categories: [...(a.categories ?? []), v] })} />
                  </L>
                  <L label="Brand Voice / Tone" required error={errors.tone}>
                    <Select value={a.tone ?? ""} onChange={(e) => set({ tone: e.target.value })} className="h-10">
                      {TONES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </Select>
                  </L>
                  <L label="Content Length">
                    <Select value={a.content_length ?? ""} onChange={(e) => set({ content_length: e.target.value })} className="h-10">
                      {LENGTHS.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </Select>
                  </L>
                  <L label="Content Restrictions" optional hint="Topics, terms or claims to avoid (e.g. pricing, confidential info)." className="md:col-span-2">
                    <ChipEditor values={a.avoid ?? []} onChange={(v) => set({ avoid: v })} placeholder="e.g. guaranteed results" />
                  </L>
                  <L label="Call to Action (CTA)" hint="Writers end posts with one of these." className="md:col-span-2">
                    <ChipEditor values={a.ctas ?? []} onChange={(v) => set({ ctas: v })} placeholder="Add a CTA" />
                    <SuggestChips options={CTAS} values={a.ctas ?? []} onAdd={(v) => set({ ctas: [...(a.ctas ?? []), v] })} />
                  </L>
                </div>
              ) : null}

              {/* 6. publishing */}
              {isEdit ? <SectionTitle k="publishing" /> : null}
              {show("publishing") ? (
                <div className="grid gap-5 md:grid-cols-2">
                  <L label="Publishing Frequency" required error={errors.publish_frequency}>
                    <Select value={a.publish_frequency ?? ""} onChange={(e) => set({ publish_frequency: e.target.value })} className="h-10">
                      {FREQUENCIES.map((f) => (
                        <option key={f.value} value={f.value}>
                          {f.label}
                        </option>
                      ))}
                    </Select>
                  </L>
                  <L label="No. of Blogs">
                    <Select value={a.posts_per_period ?? 1} onChange={(e) => set({ posts_per_period: Number(e.target.value) })} className="h-10">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n} per {freq.unit}
                        </option>
                      ))}
                    </Select>
                  </L>
                  <L label="Approval Workflow" required className="md:col-span-2">
                    <div className="grid gap-3 sm:grid-cols-2">
                      {[
                        { on: true, title: "Send for Approval", body: "Review and approve before publishing." },
                        { on: false, title: "Auto Publish", body: "Publish automatically when the Quality score is 70+ and checks pass. Anything below 70 is held for review." },
                      ].map((o) => {
                        const selected = Boolean(a.approve_publish) === o.on;
                        return (
                          <button
                            key={o.title}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => set({ approve_publish: o.on })}
                            className={cn("flex items-start gap-3 rounded-2xl border-2 p-4 text-left transition-all duration-200", selected ? "border-accent bg-accent-soft shadow-md" : "border-line hover:-translate-y-0.5 hover:border-line-strong")}
                          >
                            <span className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border", selected ? "border-accent bg-accent-solid text-accent-ink" : "border-line-strong")}>
                              {selected ? <Check className="size-3" strokeWidth={3} /> : null}
                            </span>
                            <span>
                              <span className="block text-[13.5px] font-semibold text-ink">{o.title}</span>
                              <span className="mt-0.5 block text-[12px] text-ink-2">{o.body}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </L>
                  <div className="md:col-span-2">
                    <TrainingReview website={normaliseUrl(state.url)} consent={state.consent} answers={state.answers} automation={state.automation} />
                  </div>
                  <L label="Publishing Platform" hint={a.platform && a.platform !== "later" ? "Connect it so finished blogs can be posted. You can do this later too." : "Blogs stay in your workspace until a site is connected."}>
                    <div className="flex gap-2">
                      <Select value={a.platform ?? "later"} onChange={(e) => set({ platform: e.target.value })} className="h-10">
                        {PLATFORMS.map((p) => (
                          <option key={p.value} value={p.value}>
                            {p.label}
                          </option>
                        ))}
                      </Select>
                      {a.platform && a.platform !== "later" ? (
                        <a href={`/connections?kind=${encodeURIComponent(a.platform)}`} target="_blank" rel="noopener noreferrer" className="shrink-0">
                          <Button variant="secondary" className="h-10" icon={<ExternalLink className="size-3.5" />}>
                            Connect
                          </Button>
                        </a>
                      ) : null}
                    </div>
                    {proposal?.suggested_connections.includes("google_search_console") ? (
                      <a href="/connections?kind=google_search_console" target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-[12.5px] text-accent hover:underline">
                        Also connect Google Search Console (recommended) <ExternalLink className="size-3" />
                      </a>
                    ) : null}
                  </L>
                  <L label="Language">
                    <span className="relative block">
                      <Globe className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
                      <Select value={a.languages?.[0] ?? "English"} onChange={(e) => set({ languages: [e.target.value] })} className="h-10 pl-9">
                        {LANGUAGES.map((l) => (
                          <option key={l}>{l}</option>
                        ))}
                      </Select>
                    </span>
                  </L>
                  <L label="Internal Linking" optional hint="Pages or URLs you want linked from blogs when relevant." className="md:col-span-2">
                    <ChipEditor values={a.internal_links ?? []} onChange={(v) => set({ internal_links: v })} placeholder="Pages or URLs you want to link within the blogs" />
                  </L>
                  {isEdit ? (
                  <>
                  <div className="space-y-3 md:col-span-2">
                    <p className="text-[13px] font-semibold text-ink">Connections</p>
                    <div className="rounded-xl border border-line p-4">
                      <SiteConnect platform={a.platform} />
                    </div>
                    <div className="rounded-xl border border-line p-4">
                      <GoogleConnect back={isEdit ? "/settings/setup" : "/onboarding"} />
                    </div>
                  </div>
                  <div className="space-y-3 md:col-span-2">
                    <p className="text-[13px] font-semibold text-ink">What runs on its own</p>
                    <div className="flex items-start justify-between gap-4 rounded-xl border border-line p-4">
                      <span>
                        <span className="block text-[13.5px] font-semibold text-ink">Autopilot</span>
                        <span className="mt-0.5 block text-[12px] text-ink-2">
                          Start the Full SEO run automatically ({(FREQUENCIES.find((f) => f.value === a.publish_frequency) ?? FREQUENCIES[3]).label.toLowerCase()}). It never starts a second run while one is
                          running or waiting for you. Off = you press “Run full SEO” in the SEO Room.
                        </span>
                      </span>
                      <Toggle checked={state.automation.autopilot} onChange={(v) => setAuto({ autopilot: v })} label="Autopilot" disabled={readOnly} />
                    </div>
                    <div className="grid gap-2.5 md:grid-cols-2">
                      {AUTOMATION_SWITCHES.map((sw) => (
                        <div key={sw.key} className="flex items-start justify-between gap-3 rounded-xl border border-line p-3">
                          <span>
                            <span className="block text-[13px] font-medium text-ink">{sw.title}</span>
                            <span className="mt-0.5 block text-[12px] text-ink-2">{sw.body}</span>
                          </span>
                          <Toggle
                            checked={Boolean(state.automation[sw.key])}
                            onChange={(v) => setAuto({ [sw.key]: v } as Partial<AutomationPrefs>)}
                            label={sw.title}
                            disabled={readOnly || ((sw.key === "auto_images" || sw.key === "auto_video" || sw.key === "stock_photos") && !state.automation.content_team)}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className={cn("rounded-xl border p-4 md:col-span-2", errors.consent ? "border-bad bg-bad-soft/40" : "border-line")}>
                    <label className="flex cursor-pointer items-start gap-3">
                      <input type="checkbox" checked={state.consent} onChange={(e) => setState((s) => ({ ...s, consent: e.target.checked }))} className="mt-0.5 size-4 accent-[var(--accent)]" />
                      <span>
                        <span className="flex items-center gap-1.5 text-[13.5px] font-semibold text-ink">
                          <ShieldCheck className="size-4 text-accent" /> I allow AutoSEO to crawl {normaliseUrl(state.url) || "my website"} <span className="text-bad">*</span>
                        </span>
                        <span className="mt-0.5 block text-[12px] text-ink-2">
                          Public pages only, following your robots.txt, at a polite rate. Used for the audit, your brand kit and the facts in articles.
                          {catalogConsent ? ` You allowed this on ${new Date(catalogConsent).toLocaleDateString()}.` : ""}
                        </span>
                        {errors.consent ? <span className="mt-1 block text-[12px] text-bad">{errors.consent}</span> : null}
                      </span>
                    </label>
                  </div>
                  </>
                  ) : null}
                  {apply.isError ? (
                    <Banner tone="bad" title="The setup could not be saved" className="md:col-span-2">
                      {errorMessage(apply.error)}
                    </Banner>
                  ) : null}
                </div>
              ) : null}

              </fieldset>
              </div>

              {/* footer */}
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
                {isEdit ? <span /> : (
                <Button variant="ghost" icon={<ArrowLeft className="size-4" />} onClick={() => go(step - 1)} disabledReason={step === 0 ? "This is the first step" : null}>
                  Back
                </Button>
                )}
                <div className="flex items-center gap-2.5">
                  {draft.isError ? <span className="text-[12px] text-bad">{errorMessage(draft.error)}</span> : null}
                  {dirty ? <span className="text-[12px] text-muted">Unsaved changes…</span> : draft.isPending ? <span className="text-[12px] text-muted">Saving…</span> : draft.isSuccess ? <span className="text-[12px] text-ok">All changes saved</span> : null}
                  {isEdit && tried && Object.keys(errors).length ? <span className="text-[12px] text-bad">Fill in the fields marked in red.</span> : null}
                  {last && !isEdit && !readOnly ? <span className="hidden max-w-[260px] text-[11.5px] leading-snug text-muted lg:block">By completing, you allow AutoSEO to read your public pages (robots.txt respected).</span> : null}
                  {isEdit ? null : (
                  <Button variant="secondary" size="lg" loading={draft.isPending} onClick={() => saveDraft()} disabledReason={manage}>
                    Save Draft
                  </Button>
                  )}
                  <Button
                    variant="primary"
                    size="lg"
                    loading={apply.isPending}
                    disabledReason={null}
                    onClick={saveAndNext}
                  >
                    {readOnly ? (last || isEdit ? "Back to dashboard" : "Next") : isEdit || (last && editing) ? "Save changes" : last ? "Complete Onboarding" : "Save & Next"}
                    {(last || isEdit) && !readOnly ? <Check className="size-4" /> : <ArrowRight className="size-4" />}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </Card>
        </>
      )}
    </div>
  );
}
