# Reference notes from the earlier Layerflow SEO prototype

These files are kept only as reference. The deployable project is AutoSEO/seoweb.

- `DEPLOY.layerflow.md` — earlier VPS/Caddy/Neon notes (concepts still useful; paths differ).
- `ACCEPTANCE.layerflow.md` — earlier acceptance checklist (historical).
- `../../scripts/e2e_layerflow_local.py` — earlier end-to-end smoke script (historical; schema differs).

Production for `seo.layerflow.dev` is defined by `docker-compose.vps.yml` and the root `.env`.
Google OAuth reuses the already-registered redirect URI `https://seo.layerflow.dev/v1/integrations/google/callback`
through `GOOGLE_REDIRECT_URI_OVERRIDE`; do not change the client ID/secret again.
