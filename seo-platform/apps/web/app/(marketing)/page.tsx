import type { Metadata } from "next";
import { ApLanding } from "@/components/landing/ap/ApLanding";
import { FAQS } from "@/components/landing/agents-data";
import { BRAND } from "@/components/landing/data";

// The public landing page. Unlike the dashboard (noindex in the root layout), this page is meant to rank.
export const metadata: Metadata = {
  title: { absolute: `${BRAND} · SEO on autopilot: AI agents that audit, write, publish and verify` },
  description:
    "Paste your website. AI agents audit it, plan keywords, write fact-checked articles, fix titles, meta and schema, publish to WordPress or Next.js and verify the live page. Free plan.",
  robots: { index: true, follow: true },
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    title: `${BRAND} · Your whole SEO, on autopilot`,
    description: "AI agents that run your SEO end to end: audit, keywords, articles, metadata, schema, publishing and live verification.",
  },
};

// The FAQ data must match the questions visible on the page (FaqSection reads FAQS too).
const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: BRAND,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    description: "End-to-end SEO automation: AI agents that audit, plan, write, optimise, publish and verify.",
    offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  },
];

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ApLanding />
    </>
  );
}
