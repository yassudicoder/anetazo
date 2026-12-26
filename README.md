# Anetazo

This repo has **two websites, in two folders**:

| Folder | Website | Live address today |
| --- | --- | --- |
| **[anetazo-website/](anetazo-website/)** | **The Anetazo website.** It holds the new design: the home page, the Anetazo AI agents page, the contact form and the booking form. The older agents page is in here too, in `old-agents-page/`. Plain HTML, CSS and JavaScript, with no build step. | https://anetazo.vercel.app |
| **[seo-platform/](seo-platform/)** | **The SEO website, AutoSEO.** It holds the SEO landing page, the dashboard, the backend and the AI agents that do the SEO work. Next.js + FastAPI + Ollama + a Neon database, run with Docker. This folder is a copy of the `Rohit94r/SEO-WEB` repo. | https://seo.layerflow.dev |

The other two folders are not websites:

| Folder | What it is |
| --- | --- |
| [deploy/](deploy/) | How to build and host: the build script, the Vercel settings and the **AWS server guide** ([deploy/aws/README.md](deploy/aws/README.md)). |
| [archive/](archive/) | Old files that nothing uses: the original Ripple template pages, drafts, and the old anetazo.com files and screenshots. Safe to ignore. |

## What is inside the two website folders

```
anetazo-website/                      THE ANETAZO WEBSITE
  index.html                          home page                        →  /
  ai.html                             Anetazo AI agents page (new)     →  /agents/improved
  assets/                             styles, scripts, fonts, photos, videos (incl. both forms)
  old-agents-page/                    the first Anetazo AI agents page →  /agents, /agents/lab

seo-platform/                         THE SEO WEBSITE (AutoSEO)
  apps/web/                           the website people see: landing page + dashboard (Next.js)
  apps/api/                           the backend and the AI agents (Python, FastAPI)
  config/, prompts/                   the agents' settings and instructions
  docker-compose.yml, Caddyfile       how it runs on a server
  docs/                               its own documentation
```

Each folder has its own README.md with more detail:

- [anetazo-website/README.md](anetazo-website/README.md)
- [anetazo-website/old-agents-page/README.md](anetazo-website/old-agents-page/README.md)
- [seo-platform/ABOUT-THIS-COPY.md](seo-platform/ABOUT-THIS-COPY.md), then [seo-platform/README.md](seo-platform/README.md)

`dist/` is not in git. The build script creates it (see below) and it is the folder you upload.

## Run the Anetazo website on your computer

You need Python 3.

```bash
python deploy/build_site.py          # copies the website and the agents pages into dist/
cd dist
python -m http.server 8000           # open http://localhost:8000
```

Locally, open the files by their real names:

- `/index.html`
- `/ai.html`
- `/anetazo_ai_homepage_graphite_emerald_desktop.html`

Short addresses such as `/agents` only work on the real host. Vercel and Caddy set them up; see [deploy/README.md](deploy/README.md).

To run AutoSEO on your computer, see [seo-platform/docs/setup/local-dev.md](seo-platform/docs/setup/local-dev.md).

## Hosting

| Option | What runs there | Guide |
| --- | --- | --- |
| **Vercel** (what is live today) | The Anetazo website only, at https://anetazo.vercel.app. AutoSEO is hosted separately at https://seo.layerflow.dev. | [deploy/vercel/README.md](deploy/vercel/README.md) |
| **AWS** (planned) | Both apps on one EC2 server. Caddy serves the Anetazo website on its domain and AutoSEO on its own domain, and gets the HTTPS certificates for both automatically. | [deploy/aws/README.md](deploy/aws/README.md) |

## Things to know

- **The forms do not send email yet.** The contact form and the booking form both need one Web3Forms access key for contact@anetazo.com. Get it free at https://web3forms.com, then paste it into `key` in [anetazo-website/assets/js/anetazo-forms.js](anetazo-website/assets/js/anetazo-forms.js). Until then, the booking form sends nothing, and the contact form opens the visitor's own email app instead. Details: [anetazo-website/README.md](anetazo-website/README.md#the-forms).
- **Several home page links point to `https://seo.layerflow.dev/`:** the "SEO Websites" menu item, its tile and the footer links. If AutoSEO moves to a new domain on AWS, change them in [anetazo-website/index.html](anetazo-website/index.html).
- **Secrets stay out of git.** No `.env` file is committed. Each machine creates its own from the `.env.example` files, and git ignores the real ones.
