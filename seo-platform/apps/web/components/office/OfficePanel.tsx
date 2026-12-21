"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AgentAvatar } from "./avatar/AgentAvatar";
import {
  DESKS,
  OFFICE_AGENTS,
  STATUS_COLOR,
  STATUS_LABEL,
  TEAM_NAME,
  stepDoing,
  type AgentState,
  type OfficeSnapshot,
  type StepLine,
} from "./office-data";

const STEP_STATE: Record<StepLine["state"], string> = {
  done: "done",
  now: "running now",
  fail: "failed",
  todo: "not started",
  wait: "waiting for approval",
  skip: "skipped",
  off: "switched off in this workspace",
};

function ago(at: number, now: number) {
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 5) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.round(h / 24)} d ago`;
}

export interface PanelProps {
  agentKey: string;
  snap: OfficeSnapshot;
  onClose: () => void;
  /** opens the full agent page or modal */
  onOpenAgent?: (key: string) => void;
  openLabel?: string;
  /** live mode: per-agent detail loaded on demand (executions, outputs) */
  extra?: ReactNode;
}

export function OfficePanel({ agentKey, snap, onClose, onOpenAgent, openLabel = "Open agent details", extra }: PanelProps) {
  const ag = OFFICE_AGENTS.find((a) => a.key === agentKey);
  const st: AgentState | undefined = snap.agents[agentKey];
  const headRef = useRef<HTMLHeadingElement>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    headRef.current?.focus({ preventScroll: true });
  }, [agentKey]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => setNow(Date.now()), [snap]);

  if (!ag) return null;
  const desk = DESKS[agentKey];
  const status = st?.status ?? "idle";
  const pr = st?.progress;
  const stepIdx = st?.stepKey ? ag.steps.indexOf(st.stepKey) : -1;
  const doneCount = status === "completed" ? ag.steps.length : pr ? pr.done : 0;
  const live = snap.source === "live";

  return (
    <aside className="ow-panel" aria-labelledby="ow-panel-title">
      <div className="ow-panel-head">
        <div className="ow-panel-art av-host is-on" aria-hidden="true">
          <AgentAvatar agent={ag} happy tools={status === "working"} />
        </div>
        <div className="ow-panel-id">
          <h3 id="ow-panel-title" ref={headRef} tabIndex={-1}>
            {ag.name}
          </h3>
          <p>
            {desk.dept.name} department · {TEAM_NAME[ag.team] ?? ag.team}
          </p>
        </div>
        <button type="button" className="ow-x" onClick={onClose} aria-label="Close and go back to the previous view">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      <div className="ow-panel-body">
        <div className="ow-status-row">
          <span className="ow-chip" style={{ ["--st" as string]: STATUS_COLOR[status] }}>
            <i aria-hidden="true" />
            {STATUS_LABEL[status]}
          </span>
          {st?.runName ? <span className="ow-run">{st.runName}</span> : null}
          {st?.since ? <span className="ow-since">since {ago(st.since, now)}</span> : null}
        </div>

        <section className="ow-sec" aria-label="Current task">
          <h4>Now</h4>
          <p className="ow-now">{st?.task ?? (status === "off" ? "Not installed in this workspace." : "Not running anything right now.")}</p>
          {st?.error ? <p className="ow-err">{st.error}</p> : null}
        </section>

        <section className="ow-sec" aria-label="Progress">
          <h4>
            Steps{" "}
            {pr && pr.total ? (
              <span className="ow-count">
                {Math.min(doneCount, pr.total)} of {pr.total} done
              </span>
            ) : null}
          </h4>
          <ol className="ow-steps">
            {(st?.steps ?? ag.steps.map((s, i) => ({
              key: s,
              text: stepDoing(agentKey, s),
              state: (i < doneCount ? "done" : i === stepIdx && (status === "working" || status === "failed") ? (status === "failed" ? "fail" : "now") : "todo") as StepLine["state"],
            }))).map((s) => (
              <li key={s.key} className={`is-${s.state}`}>
                <span className="ow-step-mark" aria-hidden="true" />
                <span className="ow-step-text">
                  {s.text}
                  <code>{s.key === "@self" ? agentKey : s.key}</code>
                </span>
                <span className="sr-only">{STEP_STATE[s.state]}</span>
              </li>
            ))}
          </ol>
        </section>

        {extra}

        <section className="ow-sec" aria-label="Recent activity">
          <h4>Recent activity</h4>
          {st?.activity?.length ? (
            <ul className="ow-feed">
              {st.activity.slice(0, 6).map((a) => (
                <li key={a.id} className={`lv-${a.level}`}>
                  <span className="ow-feed-t">{ago(a.at, now)}</span>
                  <span className="ow-feed-x">{a.text}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="ow-empty">{live ? "No events for this agent yet." : "Nothing yet in this demo run."}</p>
          )}
        </section>

        <section className="ow-sec" aria-label="Completed outputs">
          <h4>Completed outputs</h4>
          {st?.outputs?.length ? (
            <ul className="ow-outs">
              {st.outputs.map((o) => (
                <li key={o.id}>
                  {o.href ? (
                    <a href={o.href} {...(/^https?:/.test(o.href) ? { target: "_blank", rel: "noreferrer" } : {})}>
                      {o.title}
                    </a>
                  ) : (
                    <b>{o.title}</b>
                  )}
                  {o.detail || o.at ? (
                    <span>
                      {o.detail}
                      {o.detail && o.at ? " · " : ""}
                      {o.at ? ago(o.at, now) : ""}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="ow-empty">{live ? "No finished output from its latest run." : "Its first output appears when its step finishes."}</p>
          )}
        </section>
      </div>

      {onOpenAgent ? (
        <div className="ow-panel-foot">
          <button type="button" className="ow-open" onClick={() => onOpenAgent(agentKey)}>
            {openLabel}
          </button>
        </div>
      ) : null}
    </aside>
  );
}
