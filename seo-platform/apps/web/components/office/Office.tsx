"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import "./office.css";
import "./avatar/avatar.css";
import { OfficeFallback } from "./OfficeFallback";
import { OfficeLabels } from "./OfficeLabels";
import { OfficePanel } from "./OfficePanel";
import type { CameraApi } from "./OfficeScene";
import { DEPARTMENTS, OFFICE_KEYS, STATUS_COLOR, STATUS_LABEL, type DeptKey, type OfficeSnapshot, type OfficeStatus } from "./office-data";

const OfficeCanvas = dynamic(() => import("./OfficeScene"), { ssr: false, loading: () => null });

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function lowEnd() {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return (nav.hardwareConcurrency ?? 8) <= 2 || (nav.deviceMemory ?? 8) <= 2 || !!nav.connection?.saveData;
}

const LEGEND: OfficeStatus[] = ["working", "queued", "waiting", "completed", "failed", "idle", "paused", "off"];

export interface OfficeProps {
  snap: OfficeSnapshot;
  /** tells the data source whether anyone is looking (pause the demo or polling off screen) */
  onActiveChange?: (active: boolean) => void;
  onOpenAgent?: (key: string) => void;
  openLabel?: string;
  /** what the data is, shown in the corner: "Demo run…" or "Live…" */
  sourceNote: ReactNode;
  /** live mode: extra detail for the selected agent */
  renderExtra?: (key: string) => ReactNode;
  onSelectChange?: (key: string | null) => void;
}

export function Office({ snap, onActiveChange, onOpenAgent, openLabel, sourceNote, renderExtra, onSelectChange }: OfficeProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<CameraApi | null>(null);
  const [near, setNear] = useState(false);
  const [inView, setInView] = useState(false);
  const [docVisible, setDocVisible] = useState(true);
  const [view, setView] = useState<"3d" | "2d" | null>(null);
  const [webgl, setWebgl] = useState(false);
  const [calm, setCalm] = useState(false);
  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [dept, setDept] = useState<DeptKey | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [engaged, setEngaged] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const lastFocus = useRef<HTMLElement | null>(null);
  const labels = useRef<Map<string, HTMLElement>>(new Map());
  const [nearKeys, setNearKeys] = useState("");
  const nearSet = useMemo(() => new Set(nearKeys ? nearKeys.split(",") : []), [nearKeys]);

  // decide 3D or 2D once we are in the browser
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const gl = hasWebGL();
    setWebgl(gl);
    setCalm(reduce.matches);
    setView(gl && !lowEnd() && !reduce.matches ? "3d" : "2d");
    const onReduce = () => setCalm(reduce.matches);
    reduce.addEventListener("change", onReduce);
    const mq = window.matchMedia("(max-width: 760px)");
    const onMq = () => setNarrow(mq.matches);
    onMq();
    mq.addEventListener("change", onMq);
    const onVis = () => setDocVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => {
      reduce.removeEventListener("change", onReduce);
      mq.removeEventListener("change", onMq);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  // load the 3D bundle a little before the office scrolls into view; run it only while visible
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const pre = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "800px 0px" });
    const vis = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.04 });
    pre.observe(el);
    vis.observe(el);
    return () => {
      pre.disconnect();
      vis.disconnect();
    };
  }, []);

  const active = inView && docVisible;
  useEffect(() => onActiveChange?.(active), [active, onActiveChange]);
  useEffect(() => {
    if (!inView) setEngaged(false);
  }, [inView]);
  useEffect(() => onSelectChange?.(selected), [selected, onSelectChange]);

  const select = useCallback((key: string) => {
    if (document.activeElement instanceof HTMLElement) lastFocus.current = document.activeElement;
    setSelected(key);
  }, []);
  const closePanel = useCallback(() => {
    setSelected(null);
    const el = lastFocus.current;
    if (el && document.contains(el)) el.focus({ preventScroll: true });
  }, []);
  const pickDept = useCallback((k: DeptKey | null) => {
    setSelected(null);
    setDept(k);
  }, []);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== "Escape") return;
    if (selected) closePanel();
    else if (engaged) setEngaged(false);
    else if (dept) pickDept(null);
    else return;
    e.stopPropagation();
  };

  const counts = useMemo(() => {
    const c: Partial<Record<OfficeStatus, number>> = {};
    for (const k of OFFICE_KEYS) {
      const s = snap.agents[k]?.status ?? "idle";
      c[s] = (c[s] ?? 0) + 1;
    }
    return c;
  }, [snap]);

  const show3d = view === "3d" && near && webgl;
  const planVisible = !show3d || !ready;

  return (
    <div
      ref={frameRef}
      className={`ow${engaged ? " is-engaged" : ""}${selected ? " has-panel" : ""}${show3d && ready ? " is-3d" : " is-2d"}`}
      onKeyDown={onKey}
    >
      <div className="ow-bar ow-bar-top">
        <div className="ow-depts" role="group" aria-label="Zoom to a department">
          <button type="button" aria-pressed={!dept} onClick={() => pickDept(null)}>
            Whole office
          </button>
          {DEPARTMENTS.map((d) => (
            <button
              key={d.key}
              type="button"
              aria-pressed={dept === d.key}
              style={{ ["--dc" as string]: d.color }}
              onClick={() => pickDept(dept === d.key ? null : d.key)}
            >
              <i aria-hidden="true" />
              {d.name}
            </button>
          ))}
        </div>
        <div className="ow-tools">
          {show3d && ready ? (
            <>
              <button type="button" className={`ow-move${engaged ? " is-on" : ""}`} aria-pressed={engaged} onClick={() => setEngaged((v) => !v)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3v18M3 12h18M12 3l-2.5 2.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5" />
                </svg>
                {engaged ? "Done" : "Move around"}
              </button>
              <button type="button" className="ow-icon" aria-label="Zoom out" onClick={() => apiRef.current?.zoom(-5)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 12h12" />
                </svg>
              </button>
              <button type="button" className="ow-icon" aria-label="Zoom in" onClick={() => apiRef.current?.zoom(5)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 12h12M12 6v12" />
                </svg>
              </button>
            </>
          ) : null}
          {webgl ? (
            <button
              type="button"
              className="ow-switch"
              onClick={() => {
                setReady(false);
                setView((v) => (v === "3d" ? "2d" : "3d"));
                setNear(true);
              }}
            >
              {view === "3d" ? "Floor plan" : "3D office"}
            </button>
          ) : null}
        </div>
      </div>

      <div className="ow-stage">
        {planVisible ? <OfficeFallback snap={snap} selected={selected} dept={dept} onSelect={select} /> : null}
        {show3d ? (
          <div
            className={`ow-3d${ready ? " is-ready" : ""}`}
            onPointerDown={(e) => {
              if (e.pointerType === "mouse" && !engaged && (e.target as HTMLElement).tagName === "CANVAS") setEngaged(true);
            }}
          >
            <OfficeCanvas
              snap={snap}
              selected={selected}
              dept={dept}
              onHover={setHovered}
              labels={labels}
              onNear={setNearKeys}
              onSelect={select}
              onDept={pickDept}
              engaged={engaged}
              active={active}
              calm={calm}
              panelSide={narrow ? "bottom" : "right"}
              apiRef={apiRef}
              onReady={() => setReady(true)}
            />
            {ready ? (
              <OfficeLabels
                snap={snap}
                selected={selected}
                hovered={hovered}
                dept={dept}
                near={nearSet}
                labels={labels}
                onSelect={select}
                onHover={setHovered}
                onDept={pickDept}
              />
            ) : null}
          </div>
        ) : null}
        {show3d && !ready ? <p className="ow-loading">Setting up the 3D office…</p> : null}
        {engaged ? (
          <p className="ow-hint" role="status">
            Drag to turn · right-drag to pan · scroll to zoom · Esc to stop
          </p>
        ) : null}
        {selected ? (
          <OfficePanel
            agentKey={selected}
            snap={snap}
            onClose={closePanel}
            onOpenAgent={onOpenAgent}
            openLabel={openLabel}
            extra={renderExtra?.(selected)}
          />
        ) : null}
      </div>

      <div className="ow-bar ow-bar-bottom">
        <ul className="ow-legend" aria-label="Agents by status">
          {LEGEND.filter((s) => counts[s]).map((s) => (
            <li key={s} style={{ ["--st" as string]: STATUS_COLOR[s] }}>
              <i aria-hidden="true" />
              {STATUS_LABEL[s]} <b>{counts[s]}</b>
            </li>
          ))}
        </ul>
        <div className="ow-source">{sourceNote}</div>
      </div>

    </div>
  );
}
