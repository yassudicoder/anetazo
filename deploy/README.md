# deploy: build and host the Anetazo website

| Path | What it is |
| --- | --- |
| `build_site.py` | Builds the site: copies the pages and assets from `anetazo-website/` (including `old-agents-page/`) into one folder, `dist/` at the repo root. |
| `vercel/` | Settings for Vercel, which hosts the site today: short addresses, redirects and ignore rules. See [vercel/README.md](vercel/README.md). |
| `aws/` | Step-by-step guide for running the Anetazo website and AutoSEO on one AWS EC2 server. See [aws/README.md](aws/README.md). |

## Build

From the repo root (Python 3, nothing to install):

```bash
python deploy/build_site.py
```

`dist/` then holds everything the site needs:

- `index.html`
- `ai.html`
- the four agents pages
- `assets/`
- the Vercel settings

Run the build again after every change. `dist/` is not in git.

## Addresses

The host maps short addresses to the files in `dist/`. The same rules are written twice: once for Vercel, once for the AWS server. If you add or change one, change both.

| Address | File | Vercel | AWS (Caddy) |
| --- | --- | --- | --- |
| `/` | `index.html` | `vercel/vercel.json` | `seo-platform/Caddyfile`, the `{$SITE_DOMAIN...}` block at the end |
| `/agents/improved` | `ai.html` | " | " |
| `/agents` | `anetazo_ai_homepage_graphite_emerald_mobile.html` on phones, `..._desktop.html` otherwise | " | " |
| `/agents/lab` | `..._mobile_lab.html` on phones, `..._desktop_lab.html` otherwise | " | " |
| `/desktop`, `/mobile` | the desktop / mobile agents page | " | " |
| `/agents/assets/...` | `assets/...` (asked for by `ai.html` when it is opened at `/agents/improved`, because its links are relative) | " | " |
| `/agents/index.html` | redirect to `/` (the AI page's links back to the home page) | " | " |
| `/seo` | redirect to AutoSEO | goes to `https://seo.layerflow.dev/` | goes to the AutoSEO domain on the same server |
