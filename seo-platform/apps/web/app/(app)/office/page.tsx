"use client";

// The office: every agent of the workspace at a desk in one of five departments, shown in 3D (a floor plan on
// low-end devices or with reduced motion). Everything on it comes from the workspace's real runs; see
// components/office/live-feed.ts for how statuses, tasks and progress are read.
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Office } from "@/components/office/Office";
import { useLiveOffice } from "@/components/office/live-feed";
import { OFFICE_KEYS } from "@/components/office/office-data";
import { PageHeader } from "@/components/ui";
import { get } from "@/lib/api";
import { useTeams } from "@/lib/autoseo-api";
import { ms } from "@/lib/format";
import type { AgentExecution } from "@/lib/platform-ops-types";

const EXEC_LABEL: Record<AgentExecution["status"], string> = {
  queued: "Queued",
  running: "Running",
  succeeded: "Done",
  failed: "Failed",
  skipped: "Skipped",
  awaiting_approval: "Needs approval",
  cancelled: "Cancelled",
};

function since(at: number, now: number) {
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 10) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} h ago` : `${Math.round(h / 24)} d ago`;
}

/** The selected agent's last few executions, inside the office panel. */
function RecentRuns({ agentId }: { agentId: string }) {
  const q = useQuery({
    queryKey: ["office", "executions", agentId],
    queryFn: () => get<{ items: AgentExecution[] }>(`/agents/${agentId}/executions`, { limit: 5 }),
    refetchInterval: 20_000,
  });
  const items = q.data?.items ?? [];
  return (
    <section className="ow-sec" aria-label="Recent runs">
      <h4>Recent runs</h4>
      {q.isLoading ? (
        <p className="ow-empty">Loading…</p>
      ) : items.length ? (
        <ul className="ow-outs">
          {items.map((x) => (
            <li key={`${x.run_id}:${x.step_id}`}>
              <a href={`/runs/${x.run_id}`}>{x.pipeline_name ?? "Ran on its own"}</a>
              <span>
                {EXEC_LABEL[x.status] ?? x.status}
                {x.duration_ms !== null ? ` · ${ms(x.duration_ms)}` : ""}
                {x.items_out ? ` · ${x.items_out} out` : ""}
                {x.started_at ? ` · ${since(Date.parse(x.started_at), Date.now())}` : ""}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="ow-empty">{q.error ? "Couldn't load its runs." : "It hasn't run in this workspace yet."}</p>
      )}
    </section>
  );
}

export default function OfficePage() {
  const router = useRouter();
  const [active, setActive] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const { snap, agentId } = useLiveOffice(active, selected);
  const teams = useTeams();

  // the room each agent belongs to, for "Open agent page"
  const roomOf = useMemo(() => {
    const m = new Map<string, string>();
    for (const t of teams.data ?? []) for (const a of t.agents) m.set(a.key, t.key);
    return m;
  }, [teams.data]);

  const openAgent = useCallback(
    (key: string) => {
      const room = roomOf.get(key);
      router.push(room ? `/teams/${room}/${key}` : "/teams");
    },
    [roomOf, router],
  );

  const renderExtra = useCallback(
    (key: string) => {
      const id = agentId(key);
      return id ? <RecentRuns key={id} agentId={id} /> : null;
    },
    [agentId],
  );

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 10_000);
    return () => window.clearInterval(id);
  }, []);

  const off = OFFICE_KEYS.filter((k) => snap.agents[k]?.status === "off").length;
  const busy = OFFICE_KEYS.some((k) => ["working", "queued", "waiting"].includes(snap.agents[k]?.status ?? ""));

  const sourceNote = snap.loading ? (
    <>Loading your workspace…</>
  ) : snap.problem ? (
    <>
      <b>Can&apos;t refresh:</b> {snap.problem}
      {snap.updatedAt ? ` Showing what was true ${since(snap.updatedAt, now)}.` : ""}
    </>
  ) : (
    <>
      <b>Live</b> from this workspace&apos;s runs{snap.updatedAt ? `, checked ${since(snap.updatedAt, now)}` : ""}.
      {off ? ` ${off} ${off === 1 ? "agent isn't" : "agents aren't"} installed here.` : ""}
      {!busy ? " Nothing is running right now; start a run in a room and the office follows it." : ""}
    </>
  );

  return (
    <div>
      <PageHeader
        title="Office"
        subtitle="Every agent at its desk, in five departments. Pick a department to zoom in, or an agent to see its current task, its steps and what it produced."
      />
      <Office
        snap={snap}
        onActiveChange={setActive}
        onSelectChange={setSelected}
        onOpenAgent={openAgent}
        openLabel="Open agent page"
        sourceNote={sourceNote}
        renderExtra={renderExtra}
      />
    </div>
  );
}
