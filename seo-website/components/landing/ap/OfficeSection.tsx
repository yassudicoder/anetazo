"use client";

import { useState } from "react";
import { Office } from "../../office/Office";
import { useDemoFeed } from "../../office/demo-feed";
import { AgentRoster } from "./AgentRoster";
import { N_AGENTS } from "./counts";

/** The 3D office on the public page. It plays a labelled demo run; inside AutoSEO the same office shows the workspace's live runs. */
export function OfficeSection({ onOpenAgent }: { onOpenAgent: (key: string) => void }) {
  const [active, setActive] = useState(false);
  const snap = useDemoFeed(active);
  return (
    <section className="wash" id="office">
      <div className="wrap">
        <div className="sec-head">
          <h2>The office where all {N_AGENTS} work.</h2>
          <p>
            Every agent has a desk in one of five departments. Pick a department to zoom in, or an agent to see what it
            is doing, how far it has got and what it has handed over. Here it plays a demo run on a sample site; inside
            AutoSEO the same office follows your workspace&apos;s real runs.
          </p>
        </div>
        <Office
          snap={snap}
          onActiveChange={setActive}
          onOpenAgent={onOpenAgent}
          openLabel="See every step it runs"
          sourceNote={
            <>
              <b>Demo run</b> on a sample site, using each agent&apos;s real steps. Not live data.
            </>
          }
        />
        <AgentRoster onOpenAgent={onOpenAgent} />
      </div>
    </section>
  );
}
