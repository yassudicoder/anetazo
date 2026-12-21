"use client";
// Live office feed. Maps the workspace's real data onto the office snapshot:
//   GET /teams   per-agent status, computed by the backend from the step records of recent runs
//   GET /agents  agent rows (kind = office key), paused/disabled, the running message, the last error
//   GET /runs    recent runs with their steps and sub-steps (current task, progress, queue, run board)
//   SSE /events/stream  refreshes the above as soon as something happens
// The selected agent also loads its own events (/agents/{id}/events) and outputs (/agents/{id}/outputs).
// Nothing is simulated: an agent the data says nothing about is idle, and one that is not set up is "Not installed".
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { useExecutionEvents } from "@/components/platform/live-events";
import { activeWorkspace, apiUrl, errorMessage, get } from "@/lib/api";
import { roomKeys, useTeams } from "@/lib/autoseo-api";
import type { SubStepRow, TeamAgentSummary } from "@/lib/autoseo-types";
import type { AgentOutputs, ExecutionEvent, ManagedAgent } from "@/lib/platform-ops-types";
import type { PipelineRun, RunStep } from "@/lib/platform-types";
import {
  AGENT_DOING,
  OFFICE_KEYS,
  type ActivityLine,
  type AgentState,
  type Handoff,
  type Level,
  type OfficeSnapshot,
  type OutputLine,
  type RunLine,
  type StepLine,
} from "./office-data";

export const OFFICE_RUNS_KEY = ["office", "runs"] as const;
/** how long a finished agent shows as "Completed" before it goes back to idle */
const COMPLETED_FOR = 15 * 60_000;
/** finished runs stay on the lounge board this long */
const BOARD_FOR = 10 * 60_000;
const ACTIVE_RUN = new Set<PipelineRun["status"]>(["queued", "running", "awaiting_approval"]);
const OFFICE_SET = new Set(OFFICE_KEYS);

const time = (iso: string | null | undefined) => (iso ? Date.parse(iso) : NaN);
const firstLine = (s: string | null | undefined) => (s ? s.split("\n")[0].trim() : null);

function logLevel(level: "info" | "warn" | "error"): Level {
  return level === "error" ? "error" : level === "warn" ? "warn" : "info";
}

function eventLevel(e: ExecutionEvent): Level {
  if (e.level !== "info") return logLevel(e.level);
  return e.type === "step.finished" || e.type === "run.finished" ? "success" : "info";
}

const SUB_STATE: Record<SubStepRow["status"], StepLine["state"]> = {
  pending: "todo",
  running: "now",
  succeeded: "done",
  failed: "fail",
  skipped: "skip",
  off: "off",
  awaiting_approval: "wait",
};

function subKey(s: SubStepRow) {
  return s.self ? "@self" : s.key;
}

function stepLines(step: RunStep | undefined): StepLine[] | undefined {
  const subs = step?.substeps;
  if (!subs?.length) return undefined;
  return subs.map((s) => ({ key: subKey(s), text: s.doing || s.name, state: SUB_STATE[s.status] ?? "todo" }));
}

function stepProgress(step: RunStep | undefined): AgentState["progress"] {
  const subs = (step?.substeps ?? []).filter((s) => s.status !== "off");
  if (!subs.length) return null;
  return { done: subs.filter((s) => s.status === "succeeded" || s.status === "skipped").length, total: subs.length };
}

function logLines(step: RunStep | undefined, runId: string): ActivityLine[] {
  return (step?.logs ?? [])
    .slice(-8)
    .reverse()
    .map((l, i) => ({ id: `${runId}:${step?.step_id}:${i}:${l.at}`, at: time(l.at), text: l.message, level: logLevel(l.level) }));
}

interface Found {
  run: PipelineRun;
  step: RunStep;
}

interface Ctx {
  key: string;
  row: TeamAgentSummary | undefined;
  agents: ManagedAgent[]; // this kind's agent rows, oldest first
  ids: Set<string>;
  runs: PipelineRun[]; // newest first
  now: number;
}

function deriveAgent({ key, row, agents, ids, runs, now }: Ctx): AgentState {
  const primary = agents[0];
  const base: AgentState = { key, status: "idle", task: null, stepKey: null, progress: null, runName: null, activity: [], outputs: [], error: null };
  const installed = !!primary || (!!row && row.status !== "not_installed");
  if (!installed) return { ...base, status: "off" };

  const mine = (s: RunStep) => (s.type ?? "agent") !== "approval" && (ids.size ? ids.has(s.agent_id) : s.kind === key);
  const find = (runOk: (r: PipelineRun) => boolean, stepOk: (s: RunStep) => boolean): Found | null => {
    for (const run of runs) {
      if (!runOk(run)) continue;
      const step = (run.steps ?? []).find((s) => mine(s) && stepOk(s));
      if (step) return { run, step };
    }
    return null;
  };
  const withStep = (f: Found, extra: Partial<AgentState>): AgentState => ({
    ...base,
    runName: f.run.pipeline_name,
    steps: stepLines(f.step),
    progress: stepProgress(f.step),
    activity: logLines(f.step, f.run.id),
    ...extra,
  });

  // 1. running now
  const running = find((r) => r.status === "running", (s) => s.status === "running");
  if (running) {
    const sub = running.step.substeps?.find((s) => s.status === "running");
    return withStep(running, {
      status: "working",
      task: sub?.doing || sub?.name || primary?.live?.message || row?.doing || AGENT_DOING[key] || null,
      stepKey: sub ? subKey(sub) : "@self",
      since: time(sub?.started_at ?? running.step.started_at) || undefined,
    });
  }
  if (primary?.live) {
    // the agent runs on its own, outside the recent runs list
    return { ...base, status: "working", task: primary.live.message || row?.doing || AGENT_DOING[key] || null, stepKey: "@self", since: time(primary.live.started_at) || undefined };
  }

  // 2. waiting for a person to approve
  const approval =
    find((r) => r.status === "awaiting_approval", (s) => !!s.substeps?.some((x) => x.status === "awaiting_approval")) ??
    (row?.status === "awaiting_approval" ? find((r) => r.status === "awaiting_approval", () => true) : null);
  if (approval) {
    const sub = approval.step.substeps?.find((s) => s.status === "awaiting_approval");
    return withStep(approval, {
      status: "waiting",
      task: sub ? `Waiting for approval: ${sub.doing || sub.name}` : `Waiting for approval in ${approval.run.pipeline_name}.`,
      stepKey: sub ? subKey(sub) : null,
      since: time(approval.step.finished_at ?? approval.run.started_at) || undefined,
    });
  }

  // 3. queued in a run that is waiting to start or still going
  const queued = find((r) => ACTIVE_RUN.has(r.status), (s) => s.status === "pending");
  const paused = primary && primary.status !== "active";
  if (queued && !paused) {
    return withStep(queued, {
      status: "queued",
      task: queued.run.status === "queued" ? `Waiting for ${queued.run.pipeline_name} to start.` : `Next in line in ${queued.run.pipeline_name}.`,
      since: time(queued.run.created_at) || undefined,
    });
  }

  if (paused) {
    return { ...base, status: "paused", task: primary.status === "disabled" ? "Switched off in this workspace." : "Paused in this workspace." };
  }

  // 4. the last thing it finished
  const last = find(() => true, (s) => s.status === "succeeded" || s.status === "failed");
  if (last) {
    const at = time(last.step.finished_at);
    if (last.step.status === "failed") {
      return withStep(last, {
        status: "failed",
        task: `Its last run (${last.run.pipeline_name}) failed.`,
        error: firstLine(last.step.error) ?? firstLine(primary?.last_error),
        since: at || undefined,
      });
    }
    const recent = Number.isFinite(at) && now - at < COMPLETED_FOR;
    return withStep(last, {
      status: recent ? "completed" : "idle",
      task: recent ? `Finished its part of ${last.run.pipeline_name}.` : null,
      since: at || undefined,
    });
  }

  // 5. older than the runs we loaded: fall back to the backend's own summary
  if (row?.status === "failed") {
    return { ...base, status: "failed", task: "Its last run failed.", error: firstLine(primary?.last_error), since: time(row.last_run_at) || undefined };
  }
  return base;
}

function runLine(run: PipelineRun, nameOf: (s: RunStep) => string): RunLine {
  const steps = (run.steps ?? []).filter((s) => (s.type ?? "agent") !== "approval" && s.status !== "skipped");
  const current = steps.find((s) => s.status === "running");
  return {
    id: run.id,
    name: run.pipeline_name,
    status:
      run.status === "running"
        ? "running"
        : run.status === "queued"
          ? "queued"
          : run.status === "awaiting_approval"
            ? "waiting"
            : run.status === "succeeded"
              ? "done"
              : "failed",
    done: steps.filter((s) => s.status === "succeeded").length,
    total: steps.length,
    current: current ? nameOf(current) : null,
  };
}

function outputLines(o: AgentOutputs | undefined): OutputLine[] {
  if (!o) return [];
  const lines: OutputLine[] = [];
  for (const it of o.items.slice(0, 4)) {
    lines.push({
      id: it.id,
      title: it.title || it.url || "Untitled item",
      // published_at is the source's date, not when the agent made this, so no time is shown
      detail: it.source_name ?? (it.url && it.title ? it.url : undefined),
      href: it.url ?? undefined,
    });
  }
  if (o.dataset_changes) {
    const d = o.dataset_changes;
    lines.push({ id: `ds:${d.dataset_id}`, title: "Dataset updated", detail: `${d.created} new, ${d.updated} updated`, href: `/datasets/${d.dataset_id}` });
  }
  if (o.content_ids.length) {
    lines.push({ id: "content", title: `${o.content_ids.length} content ${o.content_ids.length === 1 ? "item" : "items"}`, detail: "In Content", href: "/content" });
  }
  if (o.report) lines.push({ id: "report", title: "Report", detail: firstLine(o.report.replace(/^#+\s*/, "")) ?? undefined });
  return lines;
}

/**
 * The office's live snapshot. `active` = the office is on screen and the tab is visible (polling and the event
 * stream stop otherwise). `selected` = the agent whose panel is open (loads its events and outputs).
 */
export function useLiveOffice(active: boolean, selected: string | null): { snap: OfficeSnapshot; agentId: (key: string) => string | null } {
  const qc = useQueryClient();
  const teams = useTeams();
  const agentsQ = useQuery({
    queryKey: ["agents"],
    queryFn: () => get<{ items: ManagedAgent[] }>("/agents"),
    refetchInterval: active ? 15_000 : false,
  });
  const runsQ = useQuery({
    queryKey: OFFICE_RUNS_KEY,
    queryFn: async () => (await get<{ items: PipelineRun[] }>("/runs", { limit: 40 })).items,
    refetchInterval: active ? (q) => (q.state.data?.some((r) => ACTIVE_RUN.has(r.status)) ? 4_000 : 15_000) : false,
  });

  // the moment something happens, refresh (throttled; polling above stays as the fallback)
  useEffect(() => {
    if (!active || typeof EventSource === "undefined") return;
    const es = new EventSource(apiUrl("/events/stream", { workspace: activeWorkspace() ?? undefined }), { withCredentials: true });
    let timer: ReturnType<typeof setTimeout> | null = null;
    let all = false;
    const bump = (everything: boolean) => () => {
      all = all || everything;
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        void qc.invalidateQueries({ queryKey: OFFICE_RUNS_KEY });
        if (all) {
          void qc.invalidateQueries({ queryKey: roomKeys.teams });
          void qc.invalidateQueries({ queryKey: ["agents"] });
        }
        all = false;
      }, 700);
    };
    for (const t of ["run.queued", "run.started", "step.started", "step.finished", "step.failed", "step.skipped", "run.retrying"]) es.addEventListener(t, bump(false));
    for (const t of ["run.awaiting_approval", "run.finished", "run.failed", "run.cancelled"]) es.addEventListener(t, bump(true));
    es.onmessage = bump(false);
    let errors = 0;
    es.onerror = () => {
      errors += 1;
      if (errors >= 3) es.close();
    };
    return () => {
      es.close();
      if (timer) clearTimeout(timer);
    };
  }, [active, qc]);

  // which agent rows belong to which desk
  const byKey = useMemo(() => {
    const m = new Map<string, { row?: TeamAgentSummary; agents: ManagedAgent[]; ids: Set<string> }>();
    for (const k of OFFICE_KEYS) m.set(k, { agents: [], ids: new Set() });
    for (const team of teams.data ?? []) {
      for (const row of team.agents) {
        const e = m.get(row.key);
        if (!e) continue;
        e.row = row;
        if (row.agent_id) e.ids.add(row.agent_id);
      }
    }
    for (const a of agentsQ.data?.items ?? []) {
      const e = m.get(a.kind);
      if (!e) continue;
      e.agents.push(a);
      e.ids.add(a.id);
    }
    for (const e of m.values()) e.agents.sort((a, b) => time(a.created_at) - time(b.created_at));
    return m;
  }, [teams.data, agentsQ.data]);

  const idToKey = useMemo(() => {
    const m = new Map<string, string>();
    for (const [k, e] of byKey) for (const id of e.ids) m.set(id, k);
    return m;
  }, [byKey]);

  const keyOfStep = (s: RunStep) => idToKey.get(s.agent_id) ?? (OFFICE_SET.has(String(s.kind)) ? String(s.kind) : null);

  // handoffs: only transitions seen while watching (agent B starts right after agent A finished, in the same run)
  const [handoffs, setHandoffs] = useState<Handoff[]>([]);
  const seenRunning = useRef(new Map<string, Set<string>>());
  const primed = useRef(false);
  useEffect(() => {
    const runs = runsQ.data;
    if (!runs) return;
    const fresh: Handoff[] = [];
    for (const run of runs) {
      if (run.status !== "running") continue;
      const steps = run.steps ?? [];
      const now = new Set<string>();
      steps.forEach((s, i) => {
        if (s.status !== "running") return;
        const to = keyOfStep(s);
        if (!to) return;
        now.add(to);
        if (!primed.current || seenRunning.current.get(run.id)?.has(to)) return;
        const prev = steps
          .slice(0, i)
          .reverse()
          .find((p) => p.status === "succeeded" && (p.type ?? "agent") !== "approval");
        const from = prev ? keyOfStep(prev) : null;
        if (from && from !== to) fresh.push({ id: `${run.id}:${s.step_id}`, from, to });
      });
      seenRunning.current.set(run.id, now);
    }
    primed.current = true;
    if (fresh.length) setHandoffs((h) => [...h, ...fresh].slice(-6));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runsQ.data, idToKey]);

  // the open panel: this agent's own events and outputs
  const selectedId = selected ? (byKey.get(selected)?.agents[0]?.id ?? byKey.get(selected)?.row?.agent_id ?? null) : null;
  const events = useExecutionEvents({ agentId: selectedId ?? undefined }, { enabled: active && !!selectedId, intervalMs: 4000 });
  const outputsQ = useQuery({
    queryKey: ["agent-outputs", selectedId],
    queryFn: () => get<AgentOutputs>(`/agents/${selectedId}/outputs`),
    enabled: !!selectedId,
    refetchInterval: active ? 20_000 : false,
  });

  // "Completed" turns back into idle after a while, so re-derive now and then
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setClock(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, [active]);

  const snap = useMemo<OfficeSnapshot>(() => {
    const runs = runsQ.data ?? [];
    const now = Math.max(clock, runsQ.dataUpdatedAt || 0, teams.dataUpdatedAt || 0);
    const agents: Record<string, AgentState> = {};
    for (const key of OFFICE_KEYS) {
      const e = byKey.get(key)!;
      agents[key] = deriveAgent({ key, row: e.row, agents: e.agents, ids: e.ids, runs, now });
    }
    if (selected && agents[selected]) {
      const own = events.events
        .slice(-8)
        .reverse()
        .map<ActivityLine>((ev) => ({
          id: `ev:${ev.id}`,
          at: time(ev.at),
          text: ev.message,
          code: typeof ev.data?.substep === "string" ? ev.data.substep : ev.type,
          level: eventLevel(ev),
        }));
      agents[selected] = {
        ...agents[selected],
        activity: own.length ? own : agents[selected].activity,
        outputs: outputLines(outputsQ.data),
      };
    }
    const nameOf = (s: RunStep) => {
      const k = keyOfStep(s);
      return (k && byKey.get(k)?.row?.name) || s.label || s.agent_name;
    };
    const board = runs
      .filter((r) => ACTIVE_RUN.has(r.status) || now - time(r.finished_at) < BOARD_FOR)
      .slice(0, 4)
      .map((r) => runLine(r, nameOf));
    const err = teams.error ?? runsQ.error ?? agentsQ.error;
    return {
      source: "live",
      agents,
      runs: board,
      handoffs,
      updatedAt: Math.max(teams.dataUpdatedAt || 0, runsQ.dataUpdatedAt || 0) || undefined,
      problem: err ? errorMessage(err) : null,
      loading: teams.isLoading || runsQ.isLoading,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [byKey, runsQ.data, runsQ.dataUpdatedAt, runsQ.error, runsQ.isLoading, teams.dataUpdatedAt, teams.error, teams.isLoading, agentsQ.error, handoffs, selected, events.events, outputsQ.data, clock]);

  const agentId = (key: string) => byKey.get(key)?.agents[0]?.id ?? byKey.get(key)?.row?.agent_id ?? null;
  return { snap, agentId };
}
