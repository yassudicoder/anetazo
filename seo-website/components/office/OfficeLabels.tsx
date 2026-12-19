"use client";

import { memo, type MutableRefObject } from "react";
import { DEPARTMENTS, DESKS, OFFICE_AGENTS, OFFICE_KEYS, SHORT, STATUS_COLOR, STATUS_LABEL, type AgentState, type DeptKey, type OfficeSnapshot, type OfficeStatus } from "./office-data";

/*
 * Labels over the 3D office. They are ordinary buttons in the page (keyboard and
 * screen-reader reachable); the scene moves them each frame by writing a
 * transform to the elements registered here, so React never re-renders for it.
 */

export type LabelMap = MutableRefObject<Map<string, HTMLElement>>;

const NAME = Object.fromEntries(OFFICE_AGENTS.map((a) => [a.key, a.name]));
/** statuses worth naming even in the zoomed-out view */
const SHOUT = new Set<OfficeStatus>(["working", "failed", "waiting"]);

function reg(map: LabelMap, id: string) {
  return (el: HTMLElement | null) => {
    if (el) map.current.set(id, el);
    else map.current.delete(id);
  };
}

export function OfficeLabels({
  snap,
  selected,
  hovered,
  dept,
  near,
  labels,
  onSelect,
  onHover,
  onDept,
}: {
  snap: OfficeSnapshot;
  selected: string | null;
  hovered: string | null;
  dept: DeptKey | null;
  near: Set<string>;
  labels: LabelMap;
  onSelect: (k: string) => void;
  onHover: (k: string | null) => void;
  onDept: (k: DeptKey) => void;
}) {
  return (
    <div className={`ow-labels${dept || selected ? " is-quiet" : ""}`}>
      {DEPARTMENTS.map((d) => (
        <DeptSign key={d.key} dept={d.key} snap={snap} active={dept === d.key} onDept={onDept} labels={labels} />
      ))}
      {OFFICE_KEYS.map((key) => (
        <Pin
          key={key}
          agentKey={key}
          state={snap.agents[key]}
          mode={
            selected === key || hovered === key || dept === DESKS[key].dept.key || near.has(key)
              ? "full"
              : SHOUT.has(snap.agents[key]?.status ?? "idle")
                ? "chip"
                : "dot"
          }
          selected={selected === key}
          onSelect={onSelect}
          onHover={onHover}
          labels={labels}
        />
      ))}
    </div>
  );
}

const Pin = memo(function Pin({
  agentKey,
  state,
  mode,
  selected,
  onSelect,
  onHover,
  labels,
}: {
  agentKey: string;
  state: AgentState | undefined;
  mode: "dot" | "chip" | "full";
  selected: boolean;
  onSelect: (k: string) => void;
  onHover: (k: string | null) => void;
  labels: LabelMap;
}) {
  const d = DESKS[agentKey];
  const full = mode === "full";
  const st: OfficeStatus = state?.status ?? "idle";
  const pr = state?.progress;
  const frac = st === "completed" ? 1 : pr && pr.total ? pr.done / pr.total : 0;
  const name = NAME[agentKey];
  const task = state?.task;
  const step = pr && pr.total ? `, step ${Math.min(pr.done + (st === "working" ? 1 : 0), pr.total)} of ${pr.total}` : "";
  return (
    <button
      ref={reg(labels, `pin:${agentKey}`)}
      type="button"
      data-mode={mode}
      className={`ow-pin s-${st} is-${mode}${selected ? " is-sel" : ""}`}
      style={{ ["--st" as string]: STATUS_COLOR[st] }}
      aria-label={`${name}, ${STATUS_LABEL[st]}${task ? `: ${task}` : ""}${step}`}
      aria-pressed={selected}
      onClick={() => onSelect(agentKey)}
      onPointerEnter={() => onHover(agentKey)}
      onPointerLeave={() => onHover(null)}
      onFocus={() => onHover(agentKey)}
      onBlur={() => onHover(null)}
    >
      <span className="ow-pin-top">
        <span className="ow-dot" aria-hidden="true" />
        {mode !== "dot" ? <span className="ow-pin-name">{full ? name : SHORT[agentKey]}</span> : null}
      </span>
      {full ? (
        <>
          <span className="ow-pin-role">
            {d.dept.name} · {STATUS_LABEL[st]}
          </span>
          {task ? <span className="ow-pin-task">{task}</span> : null}
        </>
      ) : null}
      {mode !== "dot" && pr && pr.total && st !== "idle" ? (
        <span className="ow-pin-bar" aria-hidden="true">
          <i style={{ width: `${Math.max(4, frac * 100)}%` }} />
        </span>
      ) : null}
    </button>
  );
});

const DeptSign = memo(function DeptSign({
  dept,
  snap,
  active,
  onDept,
  labels,
}: {
  dept: DeptKey;
  snap: OfficeSnapshot;
  active: boolean;
  onDept: (k: DeptKey) => void;
  labels: LabelMap;
}) {
  const d = DEPARTMENTS.find((x) => x.key === dept)!;
  const working = d.agents.filter((k) => snap.agents[k]?.status === "working").length;
  const failed = d.agents.filter((k) => snap.agents[k]?.status === "failed").length;
  const summary = failed ? `${working} working · ${failed} failed` : working ? `${working} working` : "No one working";
  return (
    <button
      ref={reg(labels, `sign:${dept}`)}
      type="button"
      className={`ow-sign${active ? " is-on" : ""}`}
      style={{ ["--dc" as string]: d.color }}
      onClick={() => onDept(dept)}
      aria-label={`${d.name} department, ${d.agents.length} agents, ${summary}. Zoom in`}
    >
      <b>{d.name}</b>
      <span>{summary}</span>
    </button>
  );
});

export type Side = "center" | "above" | "below";
export interface Anchor {
  id: string;
  x: number;
  y: number;
  z: number;
  side: Side;
  /** where the expanded card goes, if somewhere else */
  full?: { x: number; y: number; z: number; side: Side };
}

/** World anchor of every label. Front-row people sit with their backs to the camera, so their cards go on the floor in front of them. */
export const LABEL_ANCHORS: Anchor[] = [
  ...DEPARTMENTS.map((d) => ({ id: `sign:${d.key}`, x: d.cx, y: 0.05, z: d.cz + 4.1, side: "center" as Side })),
  ...OFFICE_KEYS.map((k) => {
    const d = DESKS[k];
    const a: Anchor = { id: `pin:${k}`, x: d.seatX, y: 1.9, z: d.seatZ, side: "above" };
    if (d.row === "front") a.full = { x: d.seatX, y: 0.05, z: d.seatZ + 0.8, side: "below" };
    return a;
  }),
];
