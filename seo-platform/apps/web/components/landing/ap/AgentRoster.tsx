"use client";

import { useEffect, useRef } from "react";
import { DEPARTMENTS } from "../../office/office-data";
import { AgentAvatar } from "../../office/avatar/AgentAvatar";
import { N_AGENTS, ROSTER } from "./counts";

const BY_KEY = new Map(ROSTER.map((a) => [a.key, a]));

/** Every agent at a glance, by department, under the office. Hover (or scroll past on a phone) to see it work. */
export function AgentRoster({ onOpenAgent }: { onOpenAgent: (key: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);

  // Touch screens have no hover: rows crossing the middle of the screen play their work loop.
  useEffect(() => {
    const root = ref.current;
    if (!root || !window.matchMedia("(hover: none)").matches) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.target.classList.toggle("is-on", e.isIntersecting)),
      { rootMargin: "-42% 0px -42% 0px" },
    );
    root.querySelectorAll(".roster-row").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="roster" aria-labelledby="roster-title">
      <div className="roster-head">
        <h3 id="roster-title">All {N_AGENTS} at a glance</h3>
        <span className="hand roster-hint" aria-hidden="true">
          <span className="on-hover">hover one to watch it work</span>
          <span className="on-touch">scroll past to watch them work</span>
        </span>
      </div>
      <div className="roster-cols" ref={ref}>
        {DEPARTMENTS.map((d) => (
          <div key={d.key} className="roster-col" style={{ ["--dc" as string]: d.color }}>
            <h4>
              <i aria-hidden="true" />
              {d.name}
            </h4>
            <ul>
              {d.agents.map((key) => {
                const ag = BY_KEY.get(key);
                if (!ag) return null;
                return (
                  <li key={key}>
                    <button type="button" className="roster-row av-host" aria-haspopup="dialog" onClick={() => onOpenAgent(key)}>
                      <span className="roster-av" aria-hidden="true">
                        <AgentAvatar agent={ag} happy tools />
                      </span>
                      <span>
                        <span className="roster-name">{ag.name}</span>
                        <span className="roster-n">{ag.steps.length} steps</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
