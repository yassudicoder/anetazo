import type { NextConfig } from "next";

// A static export served from anetazo.vercel.app/seo (build_vercel_site.py copies out/ into vercel-site/seo/).
// The product itself (sign-in, sign-up, dashboard) stays on APP_URL, see components/landing/data.ts.
const nextConfig: NextConfig = {
  output: "export",
  basePath: "/seo",
  trailingSlash: false,
  images: { unoptimized: true },
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
