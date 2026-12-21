/**
 * Landing-page content. Facts here mirror the real product so the page never promises what the agents don't do:
 *  - AGENTS: config/teams/seo.yaml (agents, in pipeline order) and config/agents/<key>.yaml (names)
 *  - PLANS:  apps/api/autoseo/platform/plans.py (PLANS). Change both together.
 */

export const BRAND = "AutoSEO";
/** The app's own auth pages; the landing page links to them. */
export const SIGN_IN_URL = "/login";
export const SIGN_UP_URL = "/register";

/** Enterprise / sales contact shown on the pricing section. Confirm this mailbox exists before launch. */
export const CONTACT_EMAIL = "hello@layerflow.dev";

export interface OnboardingStep {
  title: string;
  detail: string;
}

/** The six onboarding steps a new workspace walks through. */
export const ONBOARDING: OnboardingStep[] = [
  { title: "Business Overview", detail: "Tell us what you sell and paste your website." },
  { title: "Target Persona", detail: "Describe who you write for and what they search." },
  { title: "SEO & Location", detail: "Pick your goals, languages and the places you serve." },
  { title: "Assets & Templates", detail: "Add your brand voice, logos and article templates." },
  { title: "Categories & Content", detail: "Set the topics and categories your blog covers." },
  { title: "Publishing Preferences", detail: "Choose where posts go and when a human approves." },
];

export interface Stage {
  key: string;
  label: string;
  detail: string;
}

/** The SEO Autopilot workflow, stage by stage (config/teams/seo.yaml → workflows.seo_autopilot). */
export const STAGES: Stage[] = [
  { key: "understand", label: "Understand", detail: "Reads your site and works out what you sell, who for and where." },
  { key: "audit", label: "Audit", detail: "Crawls every page: status, titles, indexability, alt text, AI-crawler access." },
  { key: "plan", label: "Plan", detail: "Builds the keyword map and topic backlog from your own pages and Search Console." },
  { key: "write", label: "Write", detail: "Evidence-first articles: sources gathered before a single sentence is written." },
  { key: "check", label: "Fact-check", detail: "Every claim is matched to a source. Thin, copied or invented text is held back." },
  { key: "optimise", label: "Optimise", detail: "Titles, meta descriptions, JSON-LD, licensed images with alt text, internal links." },
  { key: "publish", label: "Publish", detail: "Ships to WordPress, Next.js, Ghost or a webhook, with or without your approval." },
  { key: "verify", label: "Verify", detail: "Opens the live page and checks it really went out right. Then reports what's next." },
];

export interface AgentCard {
  key: string;
  name: string;
  does: string;
  stage: Stage["key"];
}

export const AGENTS: AgentCard[] = [
  { key: "business_profile", name: "Business Understanding", stage: "understand",
    does: "Profiles the business from its own website and switches off features that don't fit it (no city pages for a SaaS)." },
  { key: "site_crawler", name: "Site Crawler & Auditor", stage: "audit",
    does: "Sitemap-led crawl that respects robots.txt and records every on-page issue with its severity." },
  { key: "geo_location", name: "Location & Geo SEO Manager", stage: "plan",
    does: "One row per city you serve: the live page and its score, or the page still to plan." },
  { key: "keyword_locale", name: "Keyword & Locale Engine", stage: "plan",
    does: "Expands seeds into a keyword map with intent and clusters. One page per cluster, never doorway pages." },
  { key: "topic_finder", name: "Topic / Blog Finder", stage: "plan",
    does: "Ranks topic ideas from your Search Console queries, your pages and the feeds you follow." },
  { key: "blog_writer", name: "SEO Blog Writer", stage: "write",
    does: "Evidence pack → brief → outline → sections → polish → claim check. Built for answer engines too." },
  { key: "quality_fact_gate", name: "Quality & Fact Gate", stage: "check",
    does: "Rules first, model second: word counts, banned phrases, duplicates and unsupported claims block publishing." },
  { key: "image_agent", name: "Image Finder & Inserter", stage: "optimise",
    does: "Finds licensed images that match the article, writes alt text and credits the source." },
  { key: "seo_applier", name: "SEO Applier", stage: "optimise",
    does: "Writes titles and meta descriptions and prepares code patches. Code changes always wait for a human." },
  { key: "schema_agent", name: "Schema & Structured Data", stage: "optimise",
    does: "Validated JSON-LD that only states what the page really says." },
  { key: "internal_linking", name: "Internal Linking", stage: "optimise",
    does: "Plans links between related pages with natural anchors so new posts aren't orphans." },
  { key: "publisher_verifier", name: "Publisher & Verifier", stage: "publish",
    does: "Publishes through your connection, then fetches the live page to confirm title, meta, schema and links." },
  { key: "growth_advisor", name: "SEO Growth Advisor", stage: "verify",
    does: "A prioritised next-steps report from what the run measured. Never promised rankings." },
];

export interface PlanCard {
  key: string;
  name: string;
  priceInr: number | null;
  blurb: string;
  points: string[];
  featured?: boolean;
}

const inr = (n: number) => n.toLocaleString("en-IN");

export const PLANS: PlanCard[] = [
  { key: "free", name: "Free", priceInr: 0, blurb: "One website with the SEO Room.",
    points: [`${inr(50)} agent runs a day`, "2 runs at once", `${inr(1_000)} records`, "3 team members"] },
  { key: "starter", name: "Starter", priceInr: 1_999, blurb: "A small team automating one website.",
    points: [`${inr(300)} agent runs a day`, "3 runs at once", `${inr(10_000)} records`, "5 team members"] },
  { key: "pro", name: "Pro", priceInr: 4_999, blurb: "Premium agents, more runs and data.", featured: true,
    points: [`${inr(1_500)} agent runs a day`, "5 runs at once", `${inr(100_000)} records`, "15 team members", "Premium agents"] },
  { key: "business", name: "Business", priceInr: 14_999, blurb: "Agencies running many client sites.",
    points: [`${inr(10_000)} agent runs a day`, "10 runs at once", `${inr(1_000_000)} records`, "50 team members", "Premium agents"] },
];

export const FAQ: { q: string; a: string }[] = [
  { q: "Will it get me to #1 on Google?",
    a: "Nobody honest can promise that, and we don't. The agents report what they can measure: pages covered, issues fixed, freshness, internal links, what went live and what Search Console says afterwards." },
  { q: "Does it publish on its own?",
    a: "Only if you want it to. By default every publish waits for your approval. Switch on SEO Autopilot and the Quality & Fact Gate decides instead, holding anything thin, copied or unsupported and telling you why. Code changes to your site always need a human." },
  { q: "Where does the content come from?",
    a: "From sources first. The writer builds an evidence pack (your own pages, public sources, your Search Console data) and every claim in the draft is checked against it. If the evidence is thin, the article is held, not padded." },
  { q: "Which sites can it work on?",
    a: "Any public website. Publishing connects to WordPress, Next.js (a copy-paste kit), Ghost or any webhook. It reads Search Console with read-only access if you connect it." },
  { q: "Is it another AI wrapper with a per-token bill?",
    a: "No. The agents run on open-weight models served by Ollama on our servers (or yours, if you self-host), so there's no per-word cost passed on to you." },
  { q: "Can agencies use it for clients?",
    a: "Yes. Each client is its own workspace with separate data, credentials, memory and history. The Business plan is built for that." },
  { q: "Will it work for AI search (ChatGPT, Perplexity, AI Overviews)?",
    a: "Yes, that's built in. The auditor checks which AI crawlers your robots.txt lets in, and every article gets a citability check so answer engines can quote it." },
];
