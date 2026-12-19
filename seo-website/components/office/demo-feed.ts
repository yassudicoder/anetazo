"use client";

import { useEffect, useRef, useState } from "react";
import { hashSeed } from "../landing/ap/agent-looks";
import {
  AGENT_OUTPUT,
  OFFICE_AGENTS,
  OFFICE_KEYS,
  stepDoing,
  type ActivityLine,
  type AgentState,
  type Handoff,
  type OfficeSnapshot,
  type RunLine,
} from "./office-data";

/*
 * Demo run for the public page. It plays each agent's real steps (agents-data.ts)
 * with their real plain-language names, on a sample site, in the order the
 * product runs them. Nothing here claims to be live: the office labels it
 * "Demo run" wherever it is shown, and outputs name the kind of result an agent
 * hands over, never invented numbers.
 */

const PIPELINES = [
  {
    id: "full",
    name: "Full SEO run",
    agents: [
      "onboarding",
      "business_profile",
      "site_crawler",
      "keyword_locale",
      "topic_finder",
      "blog_writer",
      "image_agent",
      "seo_applier",
      "schema_agent",
      "internal_linking",
      "quality_fact_gate",
      "review_assistant",
      "publisher_verifier",
    ],
    start: 2,
  },
  { id: "watch", name: "Weekly watch", agents: ["competitor_watch", "backlink_monitor", "geo_location", "change_watcher", "growth_advisor"], start: 1 },
  { id: "research", name: "Research dataset", agents: ["web_researcher", "deep_crawler", "field_extractor", "web_collector"], start: 0 },
  { id: "images", name: "Image pass", agents: ["image_collector", "image_seo_auditor", "video_maker"], start: -1 },
];

/** One step in the demo fails on its first try and is retried, as the product does. */
const FAIL = { agent: "web_researcher", step: 1, error: "Timed out opening a page. Retrying." };
const RETRY_AFTER = 4200;
const COOLDOWN = 15000;
const COMPLETED_FOR = 22000;
const KEEP = 8;

const STEPS: Record<string, string[]> = Object.fromEntries(OFFICE_AGENTS.map((a) => [a.key, a.steps]));

type Lane = {
  p: (typeof PIPELINES)[number];
  running: boolean;
  idx: number;
  sub: number;
  subEnd: number;
  next: number;
  cycle: number;
  failArmed: boolean;
  failedUntil: number;
};

type Rec = AgentState & { doneAt: number };

function subDuration(key: string, sub: number, cycle: number, isSelf: boolean) {
  const h = hashSeed(`${key}:${sub}:${cycle}`);
  return (isSelf ? 2600 : 1500) + (h % 1100);
}

class DemoSim {
  t = 0;
  seq = 0;
  recs: Record<string, Rec> = {};
  lanes: Lane[] = [];
  handoffs: Handoff[] = [];

  constructor() {
    const now = Date.now();
    for (const key of OFFICE_KEYS) {
      this.recs[key] = { key, status: "idle", task: null, stepKey: null, progress: null, runName: null, activity: [], outputs: [], error: null, doneAt: 0, since: now };
    }
    for (const p of PIPELINES) {
      const lane: Lane = { p, running: false, idx: 0, sub: 0, subEnd: 0, next: 0, cycle: 0, failArmed: true, failedUntil: 0 };
      this.lanes.push(lane);
      if (p.start < 0) {
        lane.next = 9000;
        continue;
      }
      this.startLane(lane, 0);
      // fast-forward: the first agents of a long run have already handed over their work
      for (let i = 0; i < p.start; i += 1) {
        const k = p.agents[i];
        this.log(k, "Finished its step", "step.finished", "success", now - (p.start - i) * 9000);
        this.finishAgent(lane, k, now - (p.start - i) * 9000, false);
        lane.idx += 1;
      }
      this.startAgent(lane, 0);
    }
  }

  id() {
    this.seq += 1;
    return `d${this.seq}`;
  }

  log(key: string, text: string, code: string, level: ActivityLine["level"], at = Date.now()) {
    const r = this.recs[key];
    r.activity = [{ id: this.id(), at, text, code, level }, ...r.activity].slice(0, KEEP);
  }

  startLane(lane: Lane, t: number) {
    lane.running = true;
    lane.idx = 0;
    lane.sub = 0;
    lane.failArmed = true;
    lane.cycle += 1;
    for (const k of lane.p.agents) {
      const r = this.recs[k];
      r.status = "queued";
      r.task = `Waiting for its turn in the ${lane.p.name.toLowerCase()}`;
      r.stepKey = null;
      r.progress = { done: 0, total: STEPS[k].length };
      r.runName = lane.p.name;
      r.error = null;
      r.since = Date.now();
      this.log(k, `Queued in the ${lane.p.name.toLowerCase()}`, "run.queued", "info");
    }
  }

  startAgent(lane: Lane, t: number) {
    const k = lane.p.agents[lane.idx];
    const r = this.recs[k];
    r.status = "working";
    r.since = Date.now();
    lane.sub = 0;
    this.startSub(lane, k, t);
  }

  startSub(lane: Lane, k: string, t: number) {
    const steps = STEPS[k];
    const step = steps[lane.sub];
    const r = this.recs[k];
    r.stepKey = step;
    r.task = stepDoing(k, step);
    r.progress = { done: lane.sub, total: steps.length };
    lane.subEnd = t + subDuration(k, lane.sub, lane.cycle, step === "@self");
    this.log(k, `Started: ${r.task}`, step === "@self" ? k : step, "info");
  }

  finishAgent(lane: Lane, k: string, at: number, handoff = true) {
    const r = this.recs[k];
    const steps = STEPS[k];
    r.status = "completed";
    r.doneAt = this.t;
    r.since = at;
    r.stepKey = null;
    r.task = "Handed its work to the next agent";
    r.progress = { done: steps.length, total: steps.length };
    r.outputs = [{ id: this.id(), title: AGENT_OUTPUT[k] ?? "Output saved", detail: `${lane.p.name} · demo`, at }, ...r.outputs].slice(0, 4);
    this.log(k, "Output saved", "step.finished", "success", at);
    const next = lane.p.agents[lane.idx + 1];
    if (next) {
      if (handoff) this.handoffs = [...this.handoffs, { id: this.id(), from: k, to: next }].slice(-6);
      this.log(k, `Handed off to ${OFFICE_AGENTS.find((a) => a.key === next)?.name ?? next}`, "handoff", "info", at);
    } else {
      r.task = `Finished the ${lane.p.name.toLowerCase()}`;
    }
  }

  advance(dt: number) {
    this.t += dt;
    const t = this.t;
    for (const lane of this.lanes) {
      if (!lane.running) {
        if (t >= lane.next) {
          this.startLane(lane, t);
          this.startAgent(lane, t);
        }
        continue;
      }
      const k = lane.p.agents[lane.idx];
      const r = this.recs[k];
      if (r.status === "failed") {
        if (t >= lane.failedUntil) {
          r.status = "working";
          r.error = null;
          this.log(k, "Retrying, attempt 2 of 3", "run.retrying", "warn");
          this.startSub(lane, k, t);
        }
        continue;
      }
      if (t < lane.subEnd) continue;
      if (lane.failArmed && k === FAIL.agent && lane.sub === FAIL.step) {
        lane.failArmed = false;
        lane.failedUntil = t + RETRY_AFTER;
        r.status = "failed";
        r.error = FAIL.error;
        r.task = `Failed: ${r.task}`;
        this.log(k, FAIL.error, "step.failed", "error");
        continue;
      }
      this.log(k, `Finished: ${r.task}`, r.stepKey === "@self" ? k : (r.stepKey ?? "step"), "success");
      lane.sub += 1;
      if (lane.sub < STEPS[k].length) {
        this.startSub(lane, k, t);
        continue;
      }
      this.finishAgent(lane, k, Date.now());
      lane.idx += 1;
      if (lane.idx < lane.p.agents.length) {
        this.startAgent(lane, t);
      } else {
        lane.running = false;
        lane.next = t + COOLDOWN + (hashSeed(lane.p.id + lane.cycle) % 9000);
      }
    }
    // completed agents go back to idle a while after their run ends
    for (const k of OFFICE_KEYS) {
      const r = this.recs[k];
      if (r.status === "completed" && t - r.doneAt > COMPLETED_FOR) {
        const lane = this.lanes.find((l) => l.p.agents.includes(k));
        if (lane && !lane.running) {
          r.status = "idle";
          r.task = null;
          r.progress = null;
          r.runName = null;
          r.since = Date.now();
        }
      }
    }
  }

  snapshot(): OfficeSnapshot {
    const agents: Record<string, AgentState> = {};
    for (const k of OFFICE_KEYS) {
      const { doneAt, ...rest } = this.recs[k];
      void doneAt;
      agents[k] = rest;
    }
    const runs: RunLine[] = this.lanes.map((l) => {
      const total = l.p.agents.length;
      if (!l.running) return { id: l.p.id, name: l.p.name, status: l.cycle ? "done" : "queued", done: l.cycle ? total : 0, total, current: null };
      const k = l.p.agents[l.idx];
      const failed = this.recs[k]?.status === "failed";
      return { id: l.p.id, name: l.p.name, status: failed ? "failed" : "running", done: l.idx, total, current: k };
    });
    return { source: "demo", agents, runs, handoffs: this.handoffs };
  }
}

/** Plays the demo run while `running` is true (pause it when the office is off screen). */
export function useDemoFeed(running: boolean): OfficeSnapshot {
  const sim = useRef<DemoSim | null>(null);
  if (!sim.current) sim.current = new DemoSim();
  const [snap, setSnap] = useState<OfficeSnapshot>(() => sim.current!.snapshot());

  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      sim.current!.advance(Math.min(now - last, 1000));
      last = now;
      setSnap(sim.current!.snapshot());
    }, 300);
    return () => window.clearInterval(id);
  }, [running]);

  return snap;
}
