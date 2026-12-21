import { ImageResponse } from "next/og";
import { BRAND, STAGES } from "@/components/landing/data";

// Link preview for the landing page (WhatsApp, LinkedIn, X, Slack…). Generated at build time, 1200×630.
export const alt = `${BRAND}: your whole SEO, on autopilot`;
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
          background: "#f7f7f8",
          color: "#0e1116",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 52, height: 52, borderRadius: 12, background: "#0e1116", color: "#f7f7f8", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30, fontWeight: 700 }}>
            A
          </div>
          <div style={{ fontSize: 34, fontWeight: 700 }}>{BRAND}</div>
          <div style={{ fontSize: 20, padding: "4px 12px", borderRadius: 8, background: "#d7efe9", color: "#0f766e" }}>SEO</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2, display: "flex", flexWrap: "wrap" }}>
            <span>Your whole SEO,&nbsp;</span>
            <span style={{ color: "#0f766e" }}>on autopilot.</span>
          </div>
          <div style={{ fontSize: 30, color: "#4b5160" }}>13 AI agents that audit, write, publish and verify. End to end.</div>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {STAGES.map((s, i) => (
            <div key={s.key} style={{ display: "flex", fontSize: 22, padding: "8px 16px", borderRadius: 999, border: "1px solid #d4d6dc", background: "#ffffff", color: "#0e1116" }}>
              {`${i + 1}. ${s.label}`}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
