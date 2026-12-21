"use client";

import { useCallback, useState } from "react";
import "./ap.css";
import { AgentModal } from "./AgentModal";
import { BrainAutopilot } from "./BrainAutopilot";
import { Cta } from "./Cta";
import { FaqSection } from "./FaqSection";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { HeroScene } from "./HeroScene";
import { Install } from "./Install";
import { OfficeSection } from "./OfficeSection";
import { PlatformsSection } from "./PlatformsSection";
import { Pricing } from "./Pricing";
import { SvgDefs } from "./SvgDefs";

/** The public landing page. Content comes from the real agent registry (agents-data.ts), so the counts here match the product. */
export function ApLanding() {
  const [selected, setSelected] = useState<string | null>(null);
  const close = useCallback(() => setSelected(null), []);
  return (
    <div className="ap-root">
      <SvgDefs />
      <a className="ap-skip" href="#main">Skip to content</a>
      <Header onOpenAgent={setSelected} />
      <main id="main">
        <HeroScene onOpenAgent={setSelected} />
        <OfficeSection onOpenAgent={setSelected} />
        <PlatformsSection />
        <BrainAutopilot onOpenAgent={setSelected} />
        <Install />
        <Pricing />
        <FaqSection />
        <Cta />
      </main>
      <Footer />
      <AgentModal agentKey={selected} onClose={close} />
    </div>
  );
}
