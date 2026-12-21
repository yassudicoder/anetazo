# anetazo-website: the Anetazo website

Everything for the Anetazo website is in this folder. The pages are plain HTML, CSS and JavaScript, with no framework and no build step. The SEO website (AutoSEO) is a separate app in `seo-platform/` at the repo root.

| File | Page | Address on the live site |
| --- | --- | --- |
| `index.html` | Anetazo group home page: the businesses, SEO websites, AI agents, investments, the journey and the contact section | `/` |
| `ai.html` | Anetazo AI agents page (the new one): the agents, the workshop and runtime animations, the catalog and the blog | `/agents/improved` |
| `old-agents-page/` | The first Anetazo AI agents page, desktop and mobile, plus its earlier "motion lab" version. It is still live. See [old-agents-page/README.md](old-agents-page/README.md). | `/agents`, `/agents/lab` |

The home page is built on the **Ripple** Webflow template, with the Anetazo logo, fonts and colours on top. The AI page uses the same design.

## Files

```
index.html, ai.html
assets/
  css/
    anetazo.css             home page styles (Anetazo look on top of the Ripple template)
    anetazo-ai.css          AI page styles
    anetazo-booking.css     the booking form (used by both pages)
    ripple-*.css            Ripple template base styles: do not edit, override in anetazo.css instead
  js/
    anetazo.js              home page: menus, journey, video, small animations
    anetazo-ai.js           AI page: hero, workshop, runtime, catalog, blog, shelves
    anetazo-booking.js      the booking form (used by both pages)
    ripple-*.js, jquery     Ripple / Webflow template scripts: do not edit
  fonts/                    self-hosted fonts (Manrope, Source Code Pro and the template's fonts)
  media/                    template images the pages still use
  media/anetazo/            Anetazo photos, videos, logo and icons (licences in CREDITS.txt)
old-agents-page/            the first agents page: one self-contained HTML file per version, plus build/
```

Both pages use relative paths (`assets/...`, `index.html`, `ai.html`), so they work wherever they are opened: in VS Code Live Preview, from `dist/`, or on the live site.

On the live site, `ai.html` is served at `/agents/improved`. From that address the browser asks for `/agents/assets/...` and `/agents/index.html`, so the host maps those back to the real files:

- on Vercel, in `deploy/vercel/vercel.json`;
- on the AWS server, in `seo-platform/Caddyfile`.

## The booking form

Both pages open the same dialog, "Book a 30-min call" on the home page and "Book a demo" / "Book a consultation" on the AI page:

- **Markup:** `<dialog id="bk">` near the end of each page. The two copies are the same except for the default topic. If you change one, change the other.
- **Styles:** `assets/css/anetazo-booking.css`
- **Behaviour:** `assets/js/anetazo-booking.js`
- **Opening it:** any element with `data-book="Demo"`, `data-book="Consultation"` or `data-book="Custom build"` opens the dialog with that topic.
- **Fonts:** the pages load the Material Symbols icon font from Google Fonts for it.

How it works:

1. Step 1: the visitor picks a 30-minute slot (a fixed daily schedule in India time, shown in the visitor's time zone) and enters email(s) for the Google Meet invite.
2. Step 2 (optional): the visitor tells us about the business.
3. Each step is emailed to the team through [Web3Forms](https://web3forms.com).

**It does not send anything yet.** `BOOK_KEY` at the top of `anetazo-booking.js` is empty. Set it to the Web3Forms access key of the inbox that should receive bookings. Until then the form shows the confirmation but sends nothing (the browser console says "DEMO MODE").

## Editing

1. Edit the files here.
2. Run `python deploy/build_site.py` from the repo root.
3. Check `dist/` locally (see the root [README](../README.md)).
4. Deploy (see [deploy/README.md](../deploy/README.md)).

Several links on the home page go to `https://seo.layerflow.dev/` (AutoSEO). If AutoSEO moves to another domain, update them in `index.html`.
