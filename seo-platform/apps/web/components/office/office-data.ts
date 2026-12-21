import { AUTOSEO_AGENTS, type AgentItem } from "../landing/agents-data";
import { shade } from "./avatar/agent-looks";

/*
 * The AutoSEO office: who sits where, what each step is called in plain words,
 * and how people walk between desks. Pure data, no three.js, so the 2D plan and
 * the live adapter can use it without loading the 3D bundle.
 *
 * Floor units are metres-ish. +x is east, +z is toward the default camera.
 */

/* ---------- statuses and the snapshot every view renders ---------- */

export type OfficeStatus =
  | "working"
  | "queued"
  | "idle"
  | "completed"
  | "failed"
  /** awaiting human approval */
  | "waiting"
  /** paused or disabled in this workspace */
  | "paused"
  /** not installed in this workspace */
  | "off";

export type Level = "info" | "success" | "warn" | "error";

export interface ActivityLine {
  id: string;
  at: number;
  text: string;
  /** step key or event type, shown in mono */
  code?: string;
  level: Level;
}

export interface OutputLine {
  id: string;
  title: string;
  detail?: string;
  at?: number;
  href?: string;
}

export interface AgentState {
  key: string;
  status: OfficeStatus;
  /** what it is doing right now, in plain words */
  task: string | null;
  /** current step key ("@self" = the agent's own step) */
  stepKey: string | null;
  /** steps finished out of total, when the source reports it */
  progress: { done: number; total: number } | null;
  runName?: string | null;
  activity: ActivityLine[];
  outputs: OutputLine[];
  error?: string | null;
  since?: number;
  /** live only: the real sub-steps of the current or last run of this agent, in order */
  steps?: StepLine[];
}

export interface StepLine {
  key: string;
  text: string;
  state: "done" | "now" | "fail" | "todo" | "wait" | "skip" | "off";
}

export interface RunLine {
  id: string;
  name: string;
  status: "queued" | "running" | "waiting" | "done" | "failed";
  done: number;
  total: number;
  current?: string | null;
}

export interface Handoff {
  id: string;
  from: string;
  to: string;
}

export interface OfficeSnapshot {
  source: "demo" | "live";
  agents: Record<string, AgentState>;
  runs: RunLine[];
  handoffs: Handoff[];
  /** live only: when the data was last confirmed */
  updatedAt?: number;
  /** live only: why the data may be stale */
  problem?: string | null;
  /** live only: still waiting for the first response */
  loading?: boolean;
}

export const STATUS_LABEL: Record<OfficeStatus, string> = {
  working: "Working",
  queued: "Queued",
  idle: "Idle",
  completed: "Completed",
  failed: "Failed",
  waiting: "Needs approval",
  paused: "Paused",
  off: "Not installed",
};

/** Status colours, chosen for 4.5:1 text contrast on white where used as text. */
export const STATUS_COLOR: Record<OfficeStatus, string> = {
  working: "#3d4bf2",
  queued: "#b45309",
  idle: "#6a6a71",
  completed: "#16794f",
  failed: "#c8312b",
  waiting: "#8a4baf",
  paused: "#6a6a71",
  off: "#9b9ba1",
};

/* ---------- departments ---------- */

export type DeptKey = "strategy" | "research" | "content" | "technical" | "publishing";

export interface Dept {
  key: DeptKey;
  name: string;
  color: string;
  /** rug colour */
  tint: string;
  cx: number;
  cz: number;
  agents: string[];
}

export const DEPARTMENTS: Dept[] = [
  {
    key: "strategy",
    name: "Strategy",
    color: "#6d3fd8",
    tint: "#efeafc",
    cx: -13.5,
    cz: -6,
    agents: ["business_profile", "keyword_locale", "topic_finder", "geo_location", "growth_advisor"],
  },
  {
    key: "research",
    name: "Research",
    color: "#0f7f75",
    tint: "#e4f3f0",
    cx: 0,
    cz: -6,
    agents: ["competitor_watch", "backlink_monitor", "web_researcher", "deep_crawler", "field_extractor"],
  },
  {
    key: "content",
    name: "Content",
    color: "#c22a6e",
    tint: "#fbeaf2",
    cx: 13.5,
    cz: -6,
    agents: ["blog_writer", "image_agent", "video_maker", "image_collector", "web_collector"],
  },
  {
    key: "technical",
    name: "Technical SEO",
    color: "#3d4bf2",
    tint: "#eceefe",
    cx: -13.5,
    cz: 6,
    agents: ["site_crawler", "seo_applier", "schema_agent", "internal_linking", "image_seo_auditor"],
  },
  {
    key: "publishing",
    name: "Publishing",
    color: "#13804f",
    tint: "#e5f3ea",
    cx: 13.5,
    cz: 6,
    agents: ["publisher_verifier", "quality_fact_gate", "review_assistant", "change_watcher", "onboarding"],
  },
];

export const LOUNGE = { cx: 0, cz: 6 };
export const ZONE_HALF = { x: 5.2, z: 4.6 };

export const OFFICE_KEYS = DEPARTMENTS.flatMap((d) => d.agents);

const byKey = new Map<string, AgentItem>(AUTOSEO_AGENTS.map((a) => [a.key, a]));
export const OFFICE_AGENTS: AgentItem[] = OFFICE_KEYS.map((k) => {
  const a = byKey.get(k);
  if (!a) throw new Error(`office: unknown agent ${k}`);
  return a;
});

export const deptOf = (key: string): Dept => DEPARTMENTS.find((d) => d.agents.includes(key)) ?? DEPARTMENTS[0];

/** The real teams agents belong to in the product (shown in the info panel). */
export const TEAM_NAME: Record<string, string> = {
  seo: "SEO team",
  scraper: "Scraper team",
  images: "Images team",
  quality: "Quality team",
  platform: "Platform team",
  content: "Content team",
};

/** Short desk names for the zoomed-out view. */
export const SHORT: Record<string, string> = {
  business_profile: "Business",
  keyword_locale: "Keywords",
  topic_finder: "Topics",
  geo_location: "Geo",
  growth_advisor: "Growth",
  competitor_watch: "Competitors",
  backlink_monitor: "Backlinks",
  web_researcher: "Researcher",
  deep_crawler: "Deep crawl",
  field_extractor: "Extractor",
  blog_writer: "Writer",
  image_agent: "Images",
  video_maker: "Video",
  image_collector: "Collector",
  web_collector: "Scraper",
  site_crawler: "Crawler",
  seo_applier: "Applier",
  schema_agent: "Schema",
  internal_linking: "Links",
  image_seo_auditor: "Img audit",
  publisher_verifier: "Publisher",
  quality_fact_gate: "Fact gate",
  review_assistant: "Review",
  change_watcher: "Watcher",
  onboarding: "Onboarding",
};

/* ---------- plain-language step names (config/subagents/*.yaml "doing") ---------- */

export const STEP_DOING: Record<string, string> = {
  ai_extract: "Picking out the facts you asked for",
  alt_text_write: "Describing each picture",
  brief_build: "Writing the content brief",
  change_notify: "Telling the team what changed",
  citability_check: "Checking citability",
  claim_verify: "Tracing every number to its source",
  code_patch_build: "Preparing a code change for review",
  competitor_terms: "Reading competitor pages",
  draft_polish: "Polishing the draft",
  duplicate_check: "Checking for copies of existing pages",
  evidence_build: "Collecting facts with their sources",
  geo_audit: "Auditing AI-search readiness",
  gsc_insights: "Reading your Search Console data",
  html_extract: "Copying the text out of the pages",
  image_audit: "Inspecting the images",
  image_insert: "Placing pictures with their credits",
  image_search: "Searching openly licensed photos",
  intent_classify: "Sorting keywords by what people want",
  jsonld_build: "Labelling pages for search engines",
  keyword_expand: "Writing keywords for every city and course",
  live_verify: "Checking the live pages",
  local_facts: "Collecting local facts from your website",
  meta_build: "Building title, description and link preview",
  outline_build: "Planning the headline and sections",
  page_fetch: "Opening the pages one by one",
  publish_dispatch: "Publishing the approved articles",
  report_summarize: "Writing the summary report",
  rss_read: "Reading the news feeds",
  section_write: "Writing sections from the evidence",
  selector_extract: "Applying your extraction rules",
  sitemap_read: "Listing the pages of the website",
  team_notify: "Telling the team",
  title_generate: "Writing headlines",
  topic_ideas: "Finding topic ideas from your website",
  topic_rank: "Ranking the best sources",
  url_collect: "Collecting links to read",
  url_source: "Choosing the pages to read",
};

/** Each agent's own step (config/agents/*.yaml "doing"). */
export const AGENT_DOING: Record<string, string> = {
  business_profile: "Understanding your business",
  site_crawler: "Checking every page of the website",
  geo_location: "Checking and planning your city pages",
  keyword_locale: "Planning one page per city and course",
  topic_finder: "Looking for fresh sources",
  blog_writer: "Writing an evidence-backed article",
  image_agent: "Choosing and placing pictures",
  seo_applier: "Applying titles, descriptions and links",
  schema_agent: "Checking the search-engine labels",
  internal_linking: "Connecting pages with links",
  publisher_verifier: "Publishing and checking the live pages",
  growth_advisor: "Working out what to do next",
  competitor_watch: "Reading competitor sites for new posts",
  backlink_monitor: "Checking your backlinks",
  video_maker: "Making a short video",
  deep_crawler: "Crawling the website",
  web_researcher: "Searching the web for sources",
  field_extractor: "Extracting fields from pages",
  change_watcher: "Checking watched pages for changes",
  image_collector: "Collecting images from pages",
  image_seo_auditor: "Auditing the images of the website",
  quality_fact_gate: "Checking facts, structure and duplicates",
  onboarding: "Reading your website to suggest a setup",
  review_assistant: "Preparing your review queue",
  web_collector: "Collecting pages and facts from the web",
};

/** What each agent hands over when its step succeeds (from its module docstring). Kinds, never counts. */
export const AGENT_OUTPUT: Record<string, string> = {
  business_profile: "Business profile, with features that don't fit switched off",
  site_crawler: "Page audit rows with severity and AI-crawler access",
  geo_location: "City rows: the live page and its score, or the page still to plan",
  keyword_locale: "Keyword clusters with one URL each, and the page plan",
  topic_finder: "Ranked topics, each backed by a live source URL",
  blog_writer: "Evidence-backed article, saved as content",
  image_agent: "Pictures placed with their credits and alt text",
  seo_applier: "Title, meta, slug, canonical and link preview checked",
  schema_agent: "JSON-LD blocks validated against schema.org rules",
  internal_linking: "Link graph of the site and an anchor plan for new pages",
  publisher_verifier: "Approved articles published and the live pages checked",
  growth_advisor: "Prioritised recommendations from the workspace's own records",
  competitor_watch: "Competitor posts we haven't seen yet",
  backlink_monitor: "Who links to the site, what changed, what looks risky",
  video_maker: "One short vertical video per finished article",
  deep_crawler: "Pages crawled breadth-first from the sitemap",
  web_researcher: "A clean reading list from the search results",
  field_extractor: "One dataset row per page, every value decided",
  change_watcher: "What changed on each watched page since its snapshot",
  image_collector: "Images from the pages read, saved to the library",
  image_seo_auditor: "One reviewable table of image fixes and a report",
  quality_fact_gate: "Pre-publish checklist result for each draft",
  onboarding: "A proposed starting configuration",
  review_assistant: "Everything waiting for a human, in one queue",
  web_collector: "Only the pages it really read, with their facts",
};

export function stepDoing(agentKey: string, step: string | null | undefined): string {
  if (!step) return AGENT_DOING[agentKey] ?? "Working";
  if (step === "@self") return AGENT_DOING[agentKey] ?? "Working";
  return STEP_DOING[step] ?? step.replace(/_/g, " ");
}

/* ---------- what a person does with their hands for a given step ---------- */

export type Activity =
  | "type"
  | "read"
  | "analyze"
  | "click"
  | "idle"
  | "queued"
  | "waiting"
  | "done"
  | "failed"
  | "talk"
  | "sip";

const READ = new Set(["page_fetch", "html_extract", "rss_read", "competitor_terms", "gsc_insights", "local_facts", "evidence_build"]);
const ANALYZE = new Set([
  "claim_verify",
  "citability_check",
  "duplicate_check",
  "image_audit",
  "geo_audit",
  "intent_classify",
  "topic_rank",
  "live_verify",
  "selector_extract",
  "ai_extract",
]);
const CLICK = new Set(["sitemap_read", "url_collect", "url_source", "image_search", "topic_ideas", "image_insert", "publish_dispatch"]);
const SELF_ANALYZE = new Set([
  "business_profile",
  "site_crawler",
  "schema_agent",
  "quality_fact_gate",
  "image_seo_auditor",
  "change_watcher",
  "backlink_monitor",
  "growth_advisor",
  "field_extractor",
]);

export function activityFor(agentKey: string, status: OfficeStatus, step: string | null): Activity {
  switch (status) {
    case "working":
      if (!step) return "type";
      if (step === "@self") return SELF_ANALYZE.has(agentKey) ? "analyze" : "type";
      if (READ.has(step)) return "read";
      if (ANALYZE.has(step)) return "analyze";
      if (CLICK.has(step)) return "click";
      return "type";
    case "queued":
      return "queued";
    case "waiting":
      return "waiting";
    case "completed":
      return "done";
    case "failed":
      return "failed";
    default:
      return "idle";
  }
}

/* ---------- desks ---------- */

export interface Desk {
  key: string;
  dept: Dept;
  row: "back" | "front";
  deskX: number;
  deskZ: number;
  seatX: number;
  seatZ: number;
  /** rotation.y of a seated person (0 = facing +z) */
  face: number;
  aisleZ: number;
}

export const DESK_GAP = 2.9;

function buildDesks(): Record<string, Desk> {
  const out: Record<string, Desk> = {};
  for (const d of DEPARTMENTS) {
    d.agents.forEach((key, i) => {
      if (i < 3) {
        const x = d.cx + (i - 1) * DESK_GAP;
        out[key] = { key, dept: d, row: "back", deskX: x, deskZ: d.cz - 0.6, seatX: x, seatZ: d.cz - 1.55, face: 0, aisleZ: d.cz - 2.8 };
      } else {
        const x = d.cx + (i - 3.5) * DESK_GAP;
        out[key] = { key, dept: d, row: "front", deskX: x, deskZ: d.cz + 0.6, seatX: x, seatZ: d.cz + 1.55, face: Math.PI, aisleZ: d.cz + 2.8 };
      }
    });
  }
  return out;
}

export const DESKS = buildDesks();

/* ---------- walking ---------- */

export type Pt = { x: number; z: number };

const EXIT = 4.7;

export const aislePoint = (key: string): Pt => ({ x: DESKS[key].seatX, z: DESKS[key].aisleZ });

/** Where a visitor stands to talk to someone at their desk. */
export function visitSpot(key: string): Pt {
  const d = DESKS[key];
  const right = d.seatX + 0.85;
  const x = right <= d.dept.cx + 3.9 ? right : d.seatX - 0.85;
  return { x, z: d.aisleZ };
}

export const LOUNGE_TABLE: Pt = { x: 0, z: 5.9 };
export const LOUNGE_SPOTS: Pt[] = [
  { x: -1.9, z: 5.2 },
  { x: -0.75, z: 4.15 },
  { x: 0.75, z: 4.15 },
  { x: 1.9, z: 5.2 },
];

type Area = { cx: number; lounge?: boolean };

/** Waypoints from a point on area A's aisle to a point in area B. Corridors run along z=0 and beside each bench. */
export function route(from: Pt, a: Area, to: Pt, toZ: number, b: Area): Pt[] {
  if (!a.lounge && !b.lounge && a.cx === b.cx && Math.sign(from.z) === Math.sign(to.z)) {
    if (Math.abs(from.z - toZ) < 0.01) return [to];
    const side = (from.x + to.x) / 2 >= a.cx ? 1 : -1;
    const ex = a.cx + side * EXIT;
    return [
      { x: ex, z: from.z },
      { x: ex, z: toZ },
      to,
    ];
  }
  const sideA = b.cx > a.cx ? 1 : b.cx < a.cx ? -1 : 1;
  const exA = a.lounge ? from.x : a.cx + sideA * EXIT;
  const pts: Pt[] = [];
  if (!a.lounge) pts.push({ x: exA, z: from.z });
  pts.push({ x: exA, z: 0 });
  if (b.lounge) {
    pts.push({ x: to.x, z: 0 }, to);
    return pts;
  }
  const sideB = b.cx === a.cx ? sideA : -sideA;
  const exB = b.cx + sideB * EXIT;
  pts.push({ x: exB, z: 0 }, { x: exB, z: toZ }, to);
  return pts;
}

export const areaOf = (key: string): Area => ({ cx: DESKS[key].dept.cx });
export const LOUNGE_AREA: Area = { cx: 0, lounge: true };

/* ---------- what they wear and keep on the desk (matches the roster cards) ---------- */

export type Layer = "vest" | "utility" | "apron" | "coat" | "jacket" | "robe" | "overalls" | "trench" | "pilot" | "guard" | "lanyard";
export type Hat =
  | "none"
  | "glasses"
  | "headset"
  | "cap"
  | "beanie"
  | "visor"
  | "antenna"
  | "bow"
  | "hardhat"
  | "miner"
  | "fedora"
  | "beret"
  | "pilot";
export type Prop =
  | "chart"
  | "magnifier"
  | "map"
  | "tags"
  | "lamp"
  | "notebook"
  | "camera"
  | "toolbox"
  | "blocks"
  | "chain"
  | "plane"
  | "plant"
  | "binoculars"
  | "radar"
  | "clapper"
  | "pickaxe"
  | "globe"
  | "papers"
  | "clock"
  | "crate"
  | "frame"
  | "gavel"
  | "mug"
  | "clipboard"
  | "laptop";

export interface Wear {
  shirt: string;
  sleeve: string;
  legs: string;
  layer?: { kind: Layer; color: string };
  tie?: string;
  hat: Hat;
  hatColor: string;
  prop: Prop;
}

const PANTS = "#2f3442";
const WHITE = "#f4f4f1";

function wearFor(a: AgentItem): Wear {
  const c = a.color;
  const acc = (a.accessory as Hat) || "none";
  const base = { shirt: c, sleeve: c, legs: PANTS, hat: acc, hatColor: shade(c, -0.3) };
  switch (a.key) {
    case "business_profile":
      return { ...base, shirt: WHITE, sleeve: shade(c, -0.45), layer: { kind: "jacket", color: shade(c, -0.45) }, tie: "#f59e0b", legs: shade(c, -0.55), prop: "chart" };
    case "site_crawler":
      return { ...base, layer: { kind: "vest", color: "#fb923c" }, hat: "hardhat", hatColor: "#facc15", prop: "magnifier" };
    case "geo_location":
      return { ...base, prop: "map" };
    case "keyword_locale":
      return { ...base, shirt: WHITE, layer: { kind: "coat", color: c }, prop: "tags" };
    case "topic_finder":
      return { ...base, sleeve: c, prop: "lamp" };
    case "blog_writer":
      return { ...base, prop: "notebook" };
    case "image_agent":
      return { ...base, layer: { kind: "utility", color: "#a8996b" }, prop: "camera" };
    case "seo_applier":
      return { ...base, shirt: shade(c, -0.15), legs: shade(c, -0.15), prop: "toolbox" };
    case "schema_agent":
      return { ...base, prop: "blocks" };
    case "internal_linking":
      return { ...base, shirt: WHITE, layer: { kind: "coat", color: c }, prop: "chain" };
    case "publisher_verifier":
      return { ...base, shirt: WHITE, sleeve: "#1f3a5f", layer: { kind: "pilot", color: "#1f3a5f" }, legs: "#1f3a5f", hat: "pilot", hatColor: "#1f3a5f", prop: "plane" };
    case "growth_advisor":
      return { ...base, shirt: WHITE, sleeve: shade(c, 0.05), layer: { kind: "jacket", color: shade(c, 0.05) }, prop: "plant" };
    case "competitor_watch":
      return { ...base, shirt: "#efe6d4", sleeve: "#c49a62", layer: { kind: "trench", color: "#c49a62" }, hat: "fedora", hatColor: "#3b2a17", prop: "binoculars" };
    case "backlink_monitor":
      return { ...base, prop: "radar" };
    case "video_maker":
      return { ...base, shirt: shade(c, -0.55), sleeve: shade(c, -0.55), hat: "beret", hatColor: "#1d1f27", prop: "clapper" };
    case "deep_crawler":
      return { ...base, layer: { kind: "overalls", color: "#35598f" }, legs: "#35598f", hat: "miner", hatColor: "#f59e0b", prop: "pickaxe" };
    case "web_researcher":
      return { ...base, sleeve: "#f7f8fa", layer: { kind: "coat", color: "#f7f8fa" }, prop: "globe" };
    case "field_extractor":
      return { ...base, layer: { kind: "apron", color: "#efe6d4" }, prop: "papers" };
    case "change_watcher":
      return { ...base, shirt: "#2f4a6d", sleeve: "#2f4a6d", layer: { kind: "guard", color: "#facc15" }, legs: "#1d2c42", hat: "visor", hatColor: "#111827", prop: "clock" };
    case "image_collector":
      return { ...base, shirt: WHITE, layer: { kind: "utility", color: c }, prop: "crate" };
    case "image_seo_auditor":
      return { ...base, layer: { kind: "lanyard", color: "#f59e0b" }, prop: "frame" };
    case "quality_fact_gate":
      return { ...base, shirt: "#272b38", sleeve: "#272b38", layer: { kind: "robe", color: "#272b38" }, legs: "#272b38", hat: "glasses", prop: "gavel" };
    case "onboarding":
      return { ...base, shirt: "#e0f2fe", sleeve: shade(c, 0.08), layer: { kind: "jacket", color: shade(c, 0.08) }, tie: "#0d9488", prop: "mug" };
    case "review_assistant":
      return { ...base, shirt: "#e0f2fe", layer: { kind: "coat", color: c }, prop: "clipboard" };
    case "web_collector":
      return { ...base, prop: "laptop" };
    default:
      return { ...base, prop: "mug" };
  }
}

export const WEAR: Record<string, Wear> = Object.fromEntries(OFFICE_AGENTS.map((a) => [a.key, wearFor(a)]));
