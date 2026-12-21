# anetazo-website/old-agents-page: the older Anetazo AI agents page

This is the first version of the Anetazo AI agents page, in its "graphite emerald" design. The newer page is `anetazo-website/ai.html`, served at `/agents/improved`. This one is still live at `/agents`.

| File | What it is | Address |
| --- | --- | --- |
| `anetazo_ai_homepage_graphite_emerald_desktop.html` | Desktop version | `/agents` (desktop browsers), `/desktop` |
| `anetazo_ai_homepage_graphite_emerald_mobile.html` | Mobile version | `/agents` (phones), `/mobile` |
| `anetazo_ai_homepage_graphite_emerald_desktop_lab.html` | Earlier "motion lab" desktop version | `/agents/lab` (desktop) |
| `anetazo_ai_homepage_graphite_emerald_mobile_lab.html` | Earlier "motion lab" mobile version | `/agents/lab` (phones) |
| `build/` | The generator for the desktop page and the agent list. See [build/README.txt](build/README.txt). | not served |

The host decides between desktop and mobile from the browser's User-Agent. Vercel does it in `deploy/vercel/vercel.json` and the AWS server does it in `seo-platform/Caddyfile`.

Each page is one self-contained HTML file with its CSS and JavaScript inside.

**The desktop page is generated.** Edit `build/desktop_template.html` (and the mobile page), then rebuild it as `build/README.txt` explains. If you edit the desktop file directly, the next build overwrites your changes.
