# Anetazo

This repo holds everything for the Anetazo websites:

- the Anetazo group website (home page and the Anetazo AI page)
- the older Anetazo AI agents page
- AutoSEO, the SEO automation product

It also holds the build script and the guides for putting it all on a server.

## What is in each folder

| Folder | What it is | Where it is served | Read first |
| --- | --- | --- | --- |
| [anetazo-website/](anetazo-website/) | **The Anetazo website.** It has two pages: the home page (`index.html`) and the Anetazo AI page (`ai.html`). Both use plain HTML, CSS and JavaScript, so there is no build step. Both pages share the "Book a call / Book a demo" form. | `/` and `/agents/improved` | [anetazo-website/README.md](anetazo-website/README.md) |
| [agents-pages/](agents-pages/) | **The older Anetazo AI agents page.** It comes in a desktop and a mobile version, plus an earlier "motion lab" version of each. | `/agents`, `/agents/lab` | [agents-pages/README.md](agents-pages/README.md) |
| [seo-platform/](seo-platform/) | **AutoSEO**, the SEO automation app: a Next.js website and dashboard, a FastAPI backend, AI agents on Ollama, and a Neon Postgres database. Runs with Docker. This folder is a copy of the `Rohit94r/SEO-WEB` repo. | today: https://seo.layerflow.dev | [seo-platform/ABOUT-THIS-COPY.md](seo-platform/ABOUT-THIS-COPY.md), then [seo-platform/README.md](seo-platform/README.md) |
| [deploy/](deploy/) | **How to build and host.** It contains the build script, the Vercel settings and the AWS server guide. | | [deploy/README.md](deploy/README.md), [deploy/aws/README.md](deploy/aws/README.md) |
| [archive/](archive/) | **Old files that the live site does not use.** It holds the original Ripple template pages, drafts, the old anetazo.com files and screenshots. Keep them for reference, or delete them. | not served | [archive/README.md](archive/README.md) |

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

- **The booking form does not send anything yet.** It needs a Web3Forms access key. Get one for the inbox that should receive bookings at https://web3forms.com, then put it in `BOOK_KEY` at the top of [anetazo-website/assets/js/anetazo-booking.js](anetazo-website/assets/js/anetazo-booking.js). Until then, the form shows the confirmation screen but sends no email.
- **Several home page links point to `https://seo.layerflow.dev/`:** the "SEO Websites" menu item, its tile and the footer links. If AutoSEO moves to a new domain on AWS, change them in [anetazo-website/index.html](anetazo-website/index.html).
- **Secrets stay out of git.** No `.env` file is committed. Each machine creates its own from the `.env.example` files, and git ignores the real ones.
