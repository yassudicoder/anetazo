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
    anetazo-forms.css       both forms: the booking dialog and the contact form
    ripple-*.css            Ripple template base styles: do not edit, override in anetazo.css instead
  js/
    anetazo.js              home page: menus, journey, video, small animations
    anetazo-ai.js           AI page: hero, workshop, runtime, catalog, blog, shelves
    anetazo-forms.js        settings for both forms: the Web3Forms key that lets them send email
    anetazo-booking.js      the booking dialog (used by both pages)
    anetazo-contact.js      the contact form (home page)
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

## The forms

The site has two forms. Both email what visitors send to **contact@anetazo.com** through [Web3Forms](https://web3forms.com), straight from the visitor's browser. There is no server code.

### Sending email: one key for both forms

Both forms read their settings from `assets/js/anetazo-forms.js`. The `key` there is empty, so **no email is sent yet**.

To switch email on:

1. Go to https://web3forms.com.
2. Enter `contact@anetazo.com`. Web3Forms emails an access key to that inbox.
3. Paste the key between the quotes after `key:` in `anetazo-forms.js`, then build and deploy.

The key is public by design: it can only send to the inbox it was made for.

Until the key is set:

- the **booking dialog** shows its confirmation but sends nothing (the browser console says "DEMO MODE");
- the **contact form** opens the visitor's own email app with the message filled in, so the message can still reach you.

### The contact form (home page)

A card in the contact section (`#contact`), next to the call, email, phone and WhatsApp links. The "Contact us" buttons in the menu scroll to it.

- **Markup:** `<form id="contact-form">` inside `<div class="ct">` in `index.html`
- **Styles:** `assets/css/anetazo-forms.css` (the `.ct` rules), using the same look as the booking dialog
- **Behaviour:** `assets/js/anetazo-contact.js`

The visitor can pick a topic (Anetazo AI, SEO Websites, The Executive Narrative, Investments, Partnership, Something else), then enters their name, email, company, phone and message. Name, email and message are required.

Each message arrives as one email:

- the subject is "Website message: topic · name, company";
- the reply-to address is the visitor's email, so pressing Reply answers them directly.

A hidden spam-trap field catches simple bots.

### The booking dialog (both pages)

"Book a 30-min call" on the home page and "Book a demo" / "Book a consultation" on the AI page open the same dialog:

- **Markup:** `<dialog id="bk">` near the end of each page. The two copies are the same except for the default topic. If you change one, change the other.
- **Styles:** `assets/css/anetazo-forms.css`
- **Behaviour:** `assets/js/anetazo-booking.js`
- **Opening it:** any element with `data-book="Demo"`, `data-book="Consultation"` or `data-book="Custom build"` opens the dialog with that topic.

How it works:

1. Step 1: the visitor picks a 30-minute slot and enters the email(s) for the Google Meet invite. The slots are a fixed daily schedule in India time, shown in the visitor's time zone.
2. Step 2 (optional): the visitor tells us about the business.
3. Each step is emailed to the team.

Both forms use the Material Symbols icon font, which the pages load from Google Fonts.

## Editing

1. Edit the files here.
2. Run `python deploy/build_site.py` from the repo root.
3. Check `dist/` locally (see the root [README](../README.md)).
4. Deploy (see [deploy/README.md](../deploy/README.md)).

Several links on the home page go to `https://seo.layerflow.dev/` (AutoSEO). If AutoSEO moves to another domain, update them in `index.html`.
