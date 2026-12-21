# Acceptance Criteria ("done" means all of these pass)

| # | Criterion | How it is verified |
|---|---|---|
| A1 | `docker compose up` boots web, api, api-worker, seo-engine, engine-worker, Postgres+pgvector, Redis, Ollama; health endpoints green | `infra/smoke.sh` (CI job `compose-smoke`) |
| A2 | Native dev: `pnpm dev:infra && pnpm db:deploy` + service start commands work without Docker | README steps, run on the dev Mac |
| A3 | User registers, gets a workspace, adds a site, starts a crawl, sees technical/on-page/schema/GEO/agent issues with evidence and fixes | e2e test `tests/e2e/audit-flow` |
| A4 | Re-running a crawl does not duplicate issues; fixed issues become RESOLVED | engine integration test |
| A5 | RBAC: VIEWER cannot start crawls, EDITOR cannot approve actions, non-members get 404 on another workspace | api integration tests |
| A6 | GSC OAuth stores encrypted tokens; sync imports rows idempotently (re-sync same range = same row count); works against recorded fixtures in CI | api tests with mocked Google |
| A7 | Opportunities are computed from stored GSC rows only, each with evidence + priority | engine unit tests on fixtures |
| A8 | An agent run produces an action whose citations resolve to real rows; nothing executes without an Approval row | engine + api tests |
| A9 | Approved + applied action gets a baseline and later a measurement | api/engine tests with synthetic dates |
| A10 | CI green: lint, typecheck, unit, integration (Postgres+Redis services), build, JSON-schema freshness | GitHub Actions |
| A11 | Real audit of the Layerflow site produces `reports/` output with prioritised fixes | `pnpm audit:site https://layerflow.dev` |
| A12 | Deploy config for seo.layerflow.dev: TLS, env, backups, health checks, monitoring documented and scripted | `infra/deploy/`, `docs/DEPLOY.md` |

## Status (2026-12-17, milestones 5–7 integrated)
`python3 scripts/e2e_local.py` → **45/45** on real services, fresh DB, live crawl of layerflow.dev, template AI provider:
onboarding (paste URL → site + first crawl, human errors, reuse) · crawl + 111-check audit · health score · issue detail with how-to-fix · ask-your-data · opportunities · agent proposals with citations · approval gate · applied → measurement scheduled · audit trail · tenancy · dashboard pages · idempotent re-crawl · clean logs.

Suites: API 79 · engine 162 (ruff/format/mypy --strict clean) · web 53 unit + 12 Playwright/axe (0 serious/critical) · `pnpm audit --prod` clean · backup→restore round trip verified.

**Not verified (needs credentials/servers):** real Google OAuth + GA4 · Bing API · WordPress/Ghost/GitHub executors · backlink providers · live PageSpeed/CrUX (keyless quota exhausted; set `PAGESPEED_API_KEY`) · real Ollama output quality · Docker build/compose-smoke/CI (no Docker, no GitHub remote) · deploy to seo.layerflow.dev (no VPS/DNS yet) · measured uplift after real data (needs 28 days).
