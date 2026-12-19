import { ImageResponse } from "next/og";
import { STAGES } from "@/components/landing/agents-data";
import { BRAND } from "@/components/landing/data";

// Link preview for the landing page (WhatsApp, LinkedIn, X, Slack). Generated at build time, 1200×630.
export const dynamic = "force-static";
export const alt = `${BRAND}: turn your SEO pipeline into an autonomous team`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "#ffffff",
          color: "#2b2b2e",
          fontFamily: "serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: "sans-serif" }}>
          <div style={{ width: 52, height: 52, borderRadius: 14, background: "#2b2b2e", display: "flex" }} />
          <div style={{ display: "flex", fontSize: 34, fontWeight: 800, letterSpacing: -1 }}>
            autoseo<span style={{ color: "#7b7b82", fontWeight: 500 }}>.agents</span>
          </div>
        </div>
        <div style={{ display: "block", fontSize: 80, lineHeight: 1.06, maxWidth: 1000 }}>{"Turn your SEO pipeline into an autonomous team."}</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", fontFamily: "sans-serif" }}>
          {STAGES.map((s, i) => (
            <div
              key={s.num}
              style={{ display: "flex", fontSize: 19, padding: "7px 13px", borderRadius: 999, border: "2px solid #2b2b2e", background: i === 7 ? "#3d4bf2" : "#ffffff", color: i === 7 ? "#ffffff" : "#2b2b2e" }}
            >
              {`${i + 1}. ${s.title}`}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
