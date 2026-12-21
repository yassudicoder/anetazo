# About this folder

`seo-platform/` is **AutoSEO**, the SEO automation app. Its main parts are:

- a Next.js landing page and dashboard
- a FastAPI backend and worker
- AI agents that run on Ollama
- a Neon Postgres database

Everything runs in Docker. Start with [README.md](README.md), then [SEO_AUTOMATION_END_TO_END.md](SEO_AUTOMATION_END_TO_END.md).

## Where it comes from

This is a **copy** of the private GitHub repo `Rohit94r/SEO-WEB`, branch `main`, commit `1941545` (19 Dec 2026):

- Only committed files were copied. No `.env` files, secrets, `node_modules` or databases came along.
- The two folders do not stay in sync. A change pushed to SEO-WEB does not appear here, and a change made here does not appear there.
- https://seo.layerflow.dev still deploys from SEO-WEB, not from this folder.

## Changes made in this copy

Three files were changed so that the same server can also serve the Anetazo website. Each change is marked with a comment that mentions the anetazo repo.

| File | Change |
| --- | --- |
| `Caddyfile` | A second site block at the end serves the Anetazo website (`../dist`) on `SITE_DOMAIN`. It sets up the short addresses `/agents`, `/agents/improved`, `/agents/lab`, `/desktop` and `/mobile`, and redirects `/seo` to AutoSEO. |
| `docker-compose.yml` | The `caddy` service gets the `SITE_DOMAIN` setting and mounts the built website (`SITE_DIR`, default `../dist`) at `/srv/anetazo`. |
| `.env.example` | Adds `SITE_DOMAIN=`. While it is empty, the server serves AutoSEO only. |

If you copy a newer SEO-WEB version over this folder, add these three changes again.

## What does not work from here

`.github/workflows/deploy.yml` runs tests and auto-deploys on every push. GitHub only runs workflows from the top-level `.github/` folder of a repo, so it does nothing inside this folder. To deploy, follow [../deploy/aws/README.md](../deploy/aws/README.md).

## Hosting

- **AWS** (this repo's plan): [../deploy/aws/README.md](../deploy/aws/README.md), which also covers the Anetazo website.
- **Any Ubuntu server of the same size**: AutoSEO's own guide, [docs/setup/vps-kvm4.md](docs/setup/vps-kvm4.md).
