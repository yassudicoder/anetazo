import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Caveat, Hanken_Grotesk, JetBrains_Mono, Young_Serif } from "next/font/google";
import "./base.css";

const hankenGrotesk = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const youngSerif = Young_Serif({
  variable: "--font-young-serif",
  subsets: ["latin"],
  weight: ["400"],
});

const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  // Absolute URLs for canonical and link-preview tags. The page is served from anetazo.vercel.app/seo.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://anetazo.vercel.app/seo/"),
  title: { default: "AutoSEO", template: "%s · AutoSEO" },
  description: "AutoSEO: an AI SEO team for every website you run, with real runs, real approvals and verified publishing.",
  icons: { icon: "/seo/favicon.svg" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${hankenGrotesk.variable} ${youngSerif.variable} ${caveat.variable} ${jetbrainsMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
