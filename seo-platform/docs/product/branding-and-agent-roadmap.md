# SEO Product: Branding, Agent Training, and Roadmap

## What we shipped (this pass)
- **Auto-publish safety rule:** content auto-publishes only when quality score is **70+**. Below 70 it is held for review (even in autopilot mode).
- **Onboarding clarity:** auto-publish option explains the 70+ rule.
- **Train SEO room (SEO room UI):** readiness checklist + fix links + product advice for business profile, persona, keywords, location/GEO, logo/brand kit, photos/templates, publishing connection, and GSC.

## Brand direction (long-term, "RankCraft" alternative)
Pick a name that feels like *craft + ranking + trust* and can grow beyond one feature.

**Top picks (check .com/.in availability + trademark):**
1. **RankFoundry** — "where rankings are built" (premium, long-term)
2. **RankSmith** — simple, memorable, service/product fit
3. **RankMason** — built brick by brick, local+SEO friendly
4. **SERPFoundry** — clear SEO meaning
5. **RankAnvil** — bold, memorable

**Brand promise:** "End-to-end SEO that learns your business, publishes only quality work, and shows what changed."
**Tone:** clear, honest, expert, no hype. Show evidence (scores, checks, live URLs, diffs).
**Visual cues:** logo mark = anvil/forge/grid + upward rank arrow; colors = deep ink + electric green/blue accent; use real screenshots/reports, not stock "marketing" art.

## Product positioning
Not just an AI writer. A **trained SEO room** that:
- understands the business (profile + persona + offers)
- knows where to win (keywords + location/GEO + competitors)
- creates on-brand assets (logo/colors/photos/templates, image/video)
- ships safely (quality gate, 70+ autopublish threshold, approval mode)
- proves impact (GSC, indexing, rank/traffic changes, reports)

## Agent harness / "Train the room" model
Treat training as first-class data, not a hidden prompt.

**Training inputs (per workspace):**
- Business: name, niche, services/products, USP, audience, pain points, tone.
- GEO/Local: countries, cities, service areas, language, local proof.
- Keywords: primary/secondary, intent, avoid-keywords, competitors.
- Brand: logo, colors, fonts, photo library, image/blog templates.
- Publishing: CMS connection, approval policy, frequency, autopilot.
- Evidence: GSC property, crawl/site audit, live URLs, top pages.

**Readiness score (show in UI):** % complete + blocking gaps. Block/hold risky actions when critical training is missing.
**Memory:** store stable facts/preferences in Brain memory (workspace/room/agent scope). Require approval for agent-learned memory (default).
**Evaluation:** every publishable output gets a quality score + failed checks; autopublish only >= 70. Track outcomes after publish (indexing, impressions/clicks, rank movement).

## Roadmap (prioritized, based on popular open-source SEO/AEO/GEO patterns)

### P0 — Trust & core loop
- [x] Quality score breakdown in UI (why < 70, exact fixes). See [train-seo-room.md](train-seo-room.md).
- [x] "Fix & rerun" action from the quality breakdown.
- [ ] Publish proof: live URL, indexation check, Search Console submission status.
- [x] Training completeness API (server-side) + block autopilot when business/keywords missing.

### P1 — SEO modules users expect (GitHub market standard)
- [ ] **Backlinks:** monitor new/lost links, referring domains, anchor text, toxic/spam flags (DataForSEO/BYOK), link prospects.
- [ ] **Image SEO:** alt text, file size/format (WebP/AVIF), dimensions/CLS, OG image, schema image; bulk fix suggestions.
- [ ] **Local/GEO:** NAP consistency, GBP/profile checks, location pages, local schema, review signals, geo-grid rank view.
- [ ] **AEO/GEO (AI search):** AI crawler access (robots), llms.txt, answer-first structure, citation/mention tracking prompts, entity/schema checks.
- [ ] **Technical audit:** CWV, broken links/redirects, canonicals, indexability, sitemap/robots, JS render checks.

### P2 — Differentiators
- [ ] Brand-aware image/video generator with templates (logo/colors/font).
- [ ] Competitor page gap analysis (SERP + "alternatives to X" / "X vs Y").
- [ ] Content refresh agent (decay detection from GSC).
- [ ] Multi-site workspace fleet + white-label reports.

## Research references (popular GitHub directions to learn from)
- **OpenSEO** (open-source Semrush/Ahrefs-style suite): keyword/rank/backlinks/audit/AI visibility, BYOK DataForSEO, MCP/agent skills.
- **CrawlSEO** (self-hosted): GSC/Bing, crawler, CWV, alerts, backlinks/keywords BYOK, structured data/social tag checks.
- **Lighthouse / Unlighthouse / SiteOne / LibreCrawl / SEOnaut:** technical audits and site crawling patterns.
- **AEO/GEO toolkits (claude-seo/codex-seo/geo-optimizer/aeorank/ai-seo-toolkit):** AI crawler access, llms.txt, schema, citability, AI-readiness scoring, prompt/citation tracking.
- **awesome lists (ZensInk/awesome-open-source-seo, devanasolver/awesome-ai-search-optimization):** ecosystem map for backlinks, image SEO, local, GEO/AEO.

Use these as *pattern references* (UX, checks, data models, reports). Do not copy code without checking licenses/compatibility.

## Definition of "done" for a new SEO feature
- Has a clear user-facing outcome and plain-language report.
- Deterministic checks first; model/LLM second.
- Evidence stored (source URL, score, before/after, timestamp).
- Safe by default (approval gate / dry-run / no destructive action).
- Workspace-scoped, no dummy data in product paths.
- Test added for the rule/contract.
