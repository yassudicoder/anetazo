/**
 * Landing-page content. Facts here mirror the real product so the page never promises what the agents don't do:
 *  - PLANS: apps/api/autoseo/platform/plans.py (PLANS) in the AutoSEO repo. Change both together.
 */

export const BRAND = "AutoSEO";
/** Enterprise / sales contact shown on the pricing section. */
export const CONTACT_EMAIL = "hello@layerflow.dev";

/** The product itself (sign-in, sign-up, dashboard). This landing page is a static copy served at /seo. */
export const APP_URL = "https://seo.layerflow.dev";
export const SIGN_IN_URL = `${APP_URL}/login`;
export const SIGN_UP_URL = `${APP_URL}/register`;
/** The parent site; this page lives at anetazo.vercel.app/seo. */
export const ANETAZO_URL = "/";

export interface PlanCard {
  key: string;
  name: string;
  priceInr: number;
  blurb: string;
  points: string[];
  featured?: boolean;
}

const inr = (n: number) => n.toLocaleString("en-IN");

export const PLANS: PlanCard[] = [
  { key: "free", name: "Free", priceInr: 0, blurb: "One website with the SEO Room.",
    points: [`${inr(50)} agent runs a day`, "2 runs at once", `${inr(1_000)} records`, "3 team members"] },
  { key: "starter", name: "Starter", priceInr: 1_999, blurb: "A small team automating one website.",
    points: [`${inr(300)} agent runs a day`, "3 runs at once", `${inr(10_000)} records`, "5 team members"] },
  { key: "pro", name: "Pro", priceInr: 4_999, blurb: "Premium agents, more runs and data.", featured: true,
    points: [`${inr(1_500)} agent runs a day`, "5 runs at once", `${inr(100_000)} records`, "15 team members", "Premium agents"] },
  { key: "business", name: "Business", priceInr: 14_999, blurb: "Agencies running many client sites.",
    points: [`${inr(10_000)} agent runs a day`, "10 runs at once", `${inr(1_000_000)} records`, "50 team members", "Premium agents"] },
];
