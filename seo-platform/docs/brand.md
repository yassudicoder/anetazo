# Brand assets

AutoSEO is the product name everywhere: UI, code (`apps/api/autoseo`), packages, SDKs, integrations and docs.

| Asset | Where | Used by |
| --- | --- | --- |
| Mark + wordmark (React) | `apps/web/components/brand.tsx` (`BrandMark`, `BrandLogo`) | Sidebar, onboarding, landing header/footer, login, sign-up |
| Square mark (SVG) | `apps/web/public/brand/autoseo-mark.svg`, `apps/web/public/favicon.svg` | Favicon, anywhere a static file is needed |

The mark is a rounded tile in the brand gradient (violet `#6d4aff` → indigo `#3b5bfd`) with a rising search-trend
line ending in an arrow and a cyan spark (`#22d3ee`). The wordmark is "Auto" in ink + "SEO" in the gradient
(Plus Jakarta Sans, extra-bold). Theme tokens and motion utilities (`as-*` classes) live in `apps/web/app/globals.css`.
