"use client";

import { findAgent } from "../agents-data";
import { AgentAvatar } from "../../office/avatar/AgentAvatar";

const POINTS = [
  "Evidence-first writing",
  "No doorway pages",
  "Pages AI crawlers can cite",
  "A person approves every code patch",
];

export function BrainAutopilot({ onOpenAgent }: { onOpenAgent: (k: string) => void }) {
  const gateAgent = findAgent("quality_fact_gate");

  return (
    <section className="wash" id="brain">
      <div className="wrap">
        <div className="brain">
          <div>
            <h2>One SEO Brain. Rules first, model second.</h2>
            <p className="brain-lead">
              Every agent reads from the same verified workspace state: your Business Profile, Keyword Map and Evidence
              Pack. Counting, scoring, duplicate detection and claim verification run as deterministic rules before any
              text ships.
            </p>
            <ul className="brain-points">
              {POINTS.map((pt) => (
                <li key={pt}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                  {pt}
                </li>
              ))}
            </ul>
          </div>

          <div className="panel">
            <div className="q">“Publish a new guide on commercial solar ROI in Pune using our case study numbers.”</div>
            <div className="voice">
              <button type="button" className="voice-who" onClick={() => onOpenAgent(gateAgent.key)} aria-label={`About ${gateAgent.name}`}>
                <AgentAvatar agent={gateAgent} happy={false} />
              </button>
              <div>
                <b>{gateAgent.name}</b>
                Checked 1,420 words against 6 source URLs. 2 statistics lacked a citation and were held back until
                verified. AI-crawler robots.txt and JSON-LD FAQ schema passed.
              </div>
            </div>
            <ul className="verdict">
              <li>
                <b>Rules first.</b> Word count, banned phrases and duplicates checked deterministically.
              </li>
              <li>
                <b>Evidence locked.</b> Every number traced to your site or Search Console.
              </li>
              <li>
                <b>Human gate.</b> Ready for one-click publish or Autopilot dispatch.
              </li>
            </ul>
            <p className="panel-note">Illustrative example</p>
          </div>
        </div>
      </div>
    </section>
  );
}
