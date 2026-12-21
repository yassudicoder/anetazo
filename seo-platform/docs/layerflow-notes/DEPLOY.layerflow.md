# Deploying Layerflow SEO to seo.layerflow.dev

Target: one Linux VPS (4 vCPU / 8 GB RAM is enough without local LLMs; add 16 GB+ or a GPU box for Ollama 14B models) running Docker Compose v2.24+, with Caddy terminating TLS.

## 1. DNS
Create `A` (and `AAAA` if IPv6) records: `seo.layerflow.dev → <server IP>`. Verify with `dig +short seo.layerflow.dev` before starting Caddy (Let's Encrypt needs it).

## 2. Server prep
Copy the code (the repo has no remote yet), then bootstrap once:
```bash
# from the dev machine
git archive --format=tar HEAD | ssh <user>@<vps> 'mkdir -p ~/layerflow && tar -x -C ~/layerflow'
# on the VPS
cd ~/layerflow && sudo bash infra/deploy/bootstrap.sh     # Docker, firewall (22/80/443 only), swap
cp .env.example .env                                      # fill per section 3
```

## 3. Secrets (`.env` on the server only — never committed)
| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `SITE_DOMAIN` | `seo.layerflow.dev` |
| `API_PUBLIC_URL`, `WEB_PUBLIC_URL` | `https://seo.layerflow.dev` (same origin; Caddy routes `/v1/*` to the API) |
| `POSTGRES_PASSWORD` | `openssl rand -base64 24` |
| `SESSION_SECRET`, `ENCRYPTION_KEY_V1` | `openssl rand -base64 32` each |
| `INTERNAL_API_TOKEN` | `openssl rand -hex 24` |
| `GOOGLE_CLIENT_ID/SECRET` | Google Cloud → OAuth client (Web). Authorised redirect URI: `https://seo.layerflow.dev/v1/integrations/google/callback`. The one-click **Continue with Google** sign-in reuses this same URI (a one-shot state cookie distinguishes login from GSC/GA4 connection), so no second URI is needed. Optionally also register `https://seo.layerflow.dev` as an authorised JavaScript origin. Enable "Google Search Console API" and "Google Analytics Data API". Scopes requested are read-only. |
| `GOOGLE_REDIRECT_URI` | `https://seo.layerflow.dev/v1/integrations/google/callback` |
| `SENTRY_DSN`, `OTEL_EXPORTER_OTLP_ENDPOINT` | optional |

Store a copy of `.env` in a password manager. Losing `ENCRYPTION_KEY_V*` makes stored OAuth tokens unreadable (users would reconnect).

## 4. Start
```bash
AI=1 bash infra/deploy/deploy.sh          # build, start (with Ollama), wait for TLS, verify /readyz and /
bash infra/deploy/ollama-models.sh        # picks models by RAM, pulls them, writes MODEL_* to .env
```
`migrate` runs `prisma migrate deploy` before api/workers start. Add `--profile ai` to also run Ollama, then pull models once:
`docker compose ... exec ollama ollama pull qwen2.5:14b-instruct && ... ollama pull llama3.1:8b-instruct && ... ollama pull nomic-embed-text`.

## 5. Operations
| Concern | How |
|---|---|
| Health | `/healthz` (liveness), `/readyz` (DB+Redis) on api and engine; Docker healthchecks restart unhealthy containers. Point an external uptime monitor at `https://seo.layerflow.dev/readyz`. |
| Logs | All services log JSON to stdout: `docker compose logs -f api engine-worker`. Ship with Vector/Promtail if needed. |
| Errors / traces | Set `SENTRY_DSN` / `OTEL_EXPORTER_OTLP_ENDPOINT` (backlog: SDK wiring). |
| Backups | `backup` service writes a nightly `pg_dump -Fc` to the `backups` volume, keeps 14 days. **Copy off-host** (rclone/restic cron to S3/R2/B2). Test a restore monthly: `pg_restore --clean --if-exists`. |
| Upgrades | `git pull && docker compose ... up -d --build` (migrations run first). Roll back: `git checkout <previous tag>` + same command; migrations are additive by policy. |
| Rate limits | API: 300 req/min/IP global, 10/min on auth (Redis-backed). Crawler: per-site politeness (`rate_per_sec`, default 2). |
| Key rotation | Add `ENCRYPTION_KEY_V2`, set `ENCRYPTION_KEY_CURRENT_VERSION=2`, restart; old tokens stay readable; re-encrypt job is a backlog item. |

## 6. Alternative split (if preferred)
Web on Vercel (set `API_INTERNAL_URL` to the API's public URL and keep same-site cookies by serving the API at `seo.layerflow.dev/v1` through a Vercel rewrite), API/workers/Postgres/Redis on the VPS or managed services (Neon/Supabase Postgres with pgvector, Upstash/Redis Cloud). The compose stack remains the reference.

## Status
These files are written but **not yet exercised against a real server**: no host credentials were available during the build, and Docker isn't installed on the dev machine. CI job `compose-smoke` boots the same stack on every push.
