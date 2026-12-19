"use client";

import { memo } from "react";
import { AgentAvatar } from "../landing/ap/AgentAvatar";
import { DEPARTMENTS, OFFICE_AGENTS, STATUS_COLOR, STATUS_LABEL, type AgentState, type DeptKey, type OfficeSnapshot } from "./office-data";

const BY_KEY = Object.fromEntries(OFFICE_AGENTS.map((a) => [a.key, a]));

/** The office as a flat floor plan: same departments, desks and live state, no WebGL. */
export function OfficeFallback({
  snap,
  selected,
  dept,
  onSelect,
}: {
  snap: OfficeSnapshot;
  selected: string | null;
  dept: DeptKey | null;
  onSelect: (key: string) => void;
}) {
  return (
    <div className="ow-plan">
      {DEPARTMENTS.map((d) => {
        const working = d.agents.filter((k) => snap.agents[k]?.status === "working").length;
        return (
          <section
            key={d.key}
            className={`ow-room${dept && dept !== d.key ? " is-dim" : ""}`}
            style={{ ["--dc" as string]: d.color, ["--dt" as string]: d.tint }}
            aria-label={`${d.name} department`}
          >
            <header>
              <b>{d.name}</b>
              <span>{working ? `${working} working` : "No one working"}</span>
            </header>
            <ul>
              {d.agents.map((k) => (
                <Desk2D key={k} agentKey={k} state={snap.agents[k]} selected={selected === k} onSelect={onSelect} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

const Desk2D = memo(function Desk2D({
  agentKey,
  state,
  selected,
  onSelect,
}: {
  agentKey: string;
  state: AgentState | undefined;
  selected: boolean;
  onSelect: (k: string) => void;
}) {
  const ag = BY_KEY[agentKey];
  const st = state?.status ?? "idle";
  const pr = state?.progress;
  const frac = st === "completed" ? 1 : pr && pr.total ? pr.done / pr.total : 0;
  const on = st === "working";
  return (
    <li>
      <button
        type="button"
        className={`ow-desk av-host${on ? " is-on" : ""}${selected ? " is-sel" : ""}`}
        style={{ ["--st" as string]: STATUS_COLOR[st] }}
        aria-pressed={selected}
        onClick={() => onSelect(agentKey)}
      >
        <span className="ow-desk-art" aria-hidden="true">
          <AgentAvatar agent={ag} happy tools={on} />
        </span>
        <span className="ow-desk-txt">
          <b>{ag.name}</b>
          <span className="ow-desk-st">
            <i aria-hidden="true" />
            {STATUS_LABEL[st]}
          </span>
          {state?.task ? <span className="ow-desk-task">{state.task}</span> : null}
          {pr && pr.total && st !== "idle" ? (
            <span className="ow-pin-bar" aria-hidden="true">
              <i style={{ width: `${Math.max(4, frac * 100)}%` }} />
            </span>
          ) : null}
        </span>
      </button>
    </li>
  );
});
