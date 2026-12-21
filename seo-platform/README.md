# AutoSEO

**End-to-end SEO automation: a room of 13 AI agents that understands a business, audits its site, plans keywords and
topics, writes fact-checked articles, adds images, metadata, JSON-LD and internal links, publishes, verifies the live
page and reports what to do next.** Public landing page at `/`, dashboard at `/dashboard`. Runs on local open-weight
models (Ollama), so there is no per-token bill. Neon is the database.

> **Start here:** [SEO_AUTOMATION_END_TO_END.md](SEO_AUTOMATION_END_TO_END.md) covers the whole product, workflow,
> architecture, how to run it and what is left before launch.
>
> SEO-only by default (`ENABLED_ROOMS=seo,quality,platform,images`). `ENABLED_ROOMS=all` re-enables the Lead and Web
> Scraper rooms, whose code is still included.

| | |
| --- | --- |
| **Run it on your PC** | `powershell -ExecutionPolicy Bypass -File scripts\setup-local.ps1`, then `pnpm dev` · [guide](docs/setup/local-dev.md) |
| **Database** | [Neon setup](docs/setup/neon.md) |
| **Deploy (Hostinger KVM 4)** | `sudo bash scripts/vps/install.sh` · [runbook](docs/setup/vps-kvm4.md) |
| **Auto-deploy** | Push to `main` → tests → live on the VPS in a few minutes. One-time: `bash scripts/vps/setup-auto-deploy.sh user@host /path/on/server` |
| **What it is** | [Product overview](docs/product/overview.md) · [Agents](docs/platform/agents.md) · [Harness](docs/platform/harness.md) · [Brain](docs/platform/brain.md) |
| **Connect client sites** | [Integrations](docs/integrations/README.md) · [API](docs/platform/API.md) |
| **All docs** | [docs/README.md](docs/README.md) |
| **Code map** | [AGENTS.md](AGENTS.md) |

## Repository layout

```
apps/api/autoseo/   the backend (FastAPI app, worker, CLI, harness, agents, brain, platform core)
apps/api/alembic/   database migrations (Neon)
apps/api/tests/     offline test suite (SQLite, mock model, mocked internet)
apps/web/           Next.js: public landing page (/) + dashboard (/dashboard): SEO room, runs, brain, keyword map, onboarding
config/             agent registry: teams/, agents/, subagents/, cities/, tenants/
prompts/agents/     versioned, client-overridable agent prompts
packages/           contracts (JSON schemas), sdk-typescript (@autoseo/sdk), sdk-python (autoseo_sdk)
integrations/       copy-paste kits for client sites (Next.js, WordPress, webhook receivers, MCP)
scripts/            setup-local.ps1 / .sh, dev.mjs (pnpm dev), bench_model.py, vps/ (install, update, models, backup)
infra/              systemd units, local Postgres init (optional)
docs/               every document
```

Private project. All rights reserved.
