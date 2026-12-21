import type { MetadataRoute } from "next";

const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

// Only the public landing page is meant for search engines; the dashboard and API stay out of the index.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: ["/$", "/login", "/register"], disallow: ["/api/", "/site/", "/dashboard", "/teams", "/settings", "/admin"] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
