"use client";

import { useQuery } from "@tanstack/react-query";
import { AlertCircle, ArrowRight, CheckCircle2, CircleDashed, Clock, ExternalLink, Loader2, Search, XCircle } from "lucide-react";
import Link from "next/link";
import { Card, Skeleton, cn } from "@/components/ui";
import { useTeamChanges, useTeamReport } from "@/lib/autoseo-api";
import type { ChangeState } from "@/lib/autoseo-types";
import { get } from "@/lib/api";
import { ago } from "@/lib/format";
import type { Connection } from "@/lib/platform-types";

const STATE: Record<ChangeState, { label: string; tone: "ok" | "warn" | "bad" | "idle" }> = {
  draft: { label: "Draft", tone: "idle" },
  awaiting_approval: { label: "Needs your approval", tone: "warn" },
  held: { label: "Held by quality gate", tone: "warn" },
  approved: { label: "Approved", tone: "idle" },
  manual: { label: "Post manually", tone: "warn" },
  published: { label: "Live", tone: "ok" },
  verified: { label: "Live · verified", tone: "ok" },
  live_mismatch: { label: "Live · differs", tone: "warn" },
  failed: { label: "Failed", tone: "bad" },
  rejected: { label: "Rejected", tone: "bad" },
  done: { label: "Done", tone: "ok" },
};

const TONE = { ok: "bg-ok-soft text-ok", warn: "bg-warn-soft text-warn", bad: "bg-bad-soft text-bad", idle: "bg-surface-2 text-muted" } as const;

function StepIcon({ status }: { status: string }) {
  if (status === "succeeded") return <CheckCircle2 className="size-4 shrink-0 text-ok" aria-hidden />;
  if (status === "failed") return <XCircle className="size-4 shrink-0 text-bad" aria-hidden />;
  if (status === "running") return <Loader2 className="size-4 shrink-0 animate-spin text-accent" aria-hidden />;
  if (status === "awaiting_approval") return <Clock className="size-4 shrink-0 text-warn" aria-hidden />;
  return <CircleDashed className="size-4 shrink-0 text-muted" aria-hidden />;
}

function Panel({ title, hint, href, linkLabel, children }: { title: string; hint?: string; href?: string; linkLabel?: string; children: React.ReactNode }) {
  return (
    <Card className="flex flex-col">
      <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
        <div>
          <h3 className="text-[14px] font-semibold text-ink">{title}</h3>
          {hint ? <p className="mt-0.5 text-[12px] text-muted">{hint}</p> : null}
        </div>
        {href ? (
          <Link href={href} className="inline-flex shrink-0 items-center gap-1 text-[12.5px] text-ink-2 hover:text-accent">
            {linkLabel ?? "Open"} <ArrowRight className="size-3.5" />
          </Link>
        ) : null}
      </div>
      <div className="min-h-0 flex-1">{children}</div>
    </Card>
  );
}

/** What the SEO team did last, what it changed on the website, and whether Google Search Console is connected. */
export function SeoProgress({ active }: { active: boolean }) {
  const report = useTeamReport("seo", active);
  const changes = useTeamChanges("seo", active);
  const conns = useQuery({ queryKey: ["connections"], queryFn: () => get<{ items: Connection[] }>("/connections"), staleTime: 60_000 });

  const gsc = conns.data?.items.find((c) => c.kind === "google_search_console");
  const gscConnected = Boolean(gsc && gsc.status !== "needs_setup");
  const steps = report.data?.steps ?? [];
  const run = report.data?.run ?? null;
  const items = (changes.data?.items ?? []).slice(0, 6);
  const counts = changes.data?.counts ?? {};
  const live = (counts.published ?? 0) + (counts.verified ?? 0);
  const waiting = (counts.awaiting_approval ?? 0) + (counts.held ?? 0);

  return (
    <section aria-label="SEO progress" className="grid gap-4 xl:grid-cols-[1.1fr_1fr]">
      <Panel
        title="What the SEO team did last"
        hint={run ? `${run.name ?? "Latest run"} · ${run.finished_at ? `finished ${ago(run.finished_at)}` : run.started_at ? `started ${ago(run.started_at)}` : run.status}` : "Nothing has run yet."}
        href={run ? `/runs/${run.id}` : "/teams/seo"}
        linkLabel={run ? "Full run" : "Open SEO room"}
      >
        {!active ? (
          <p className="px-4 py-8 text-center text-[13px] text-muted">Switch on the SEO room and press Run. Each step shows up here.</p>
        ) : report.isPending ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-8 rounded-lg" />
            ))}
          </div>
        ) : !steps.length ? (
          <p className="px-4 py-8 text-center text-[13px] text-muted">No finished run yet. Press Run in the SEO room and the steps appear here.</p>
        ) : (
          <ul className="divide-y divide-line">
            {steps.slice(0, 8).map((s, i) => (
              <li key={i} className="flex items-start gap-3 px-4 py-2.5">
                <span className="mt-0.5">
                  <StepIcon status={s.status} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-ink">{s.name}</p>
                  <p className={cn("line-clamp-2 text-[12px]", s.error ? "text-bad" : "text-ink-2")}>{s.error ?? s.summary ?? `${s.items} item${s.items === 1 ? "" : "s"} processed`}</p>
                </div>
                <span className="shrink-0 text-[11.5px] text-muted tabular">{s.items}</span>
              </li>
            ))}
            {steps.length > 8 ? <li className="px-4 py-2 text-[12px] text-muted">+ {steps.length - 8} more steps in the full run</li> : null}
          </ul>
        )}
      </Panel>

      <div className="flex flex-col gap-4">
        <Panel title="What changed on your website" hint={active ? `${live} live · ${waiting} waiting` : undefined} href="/teams/seo" linkLabel="All changes">
          {!active ? (
            <p className="px-4 py-6 text-center text-[13px] text-muted">Posts, fixes and pings appear here once the SEO room runs.</p>
          ) : changes.isPending ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-8 rounded-lg" />
              ))}
            </div>
          ) : !items.length ? (
            <p className="px-4 py-6 text-center text-[13px] text-muted">Nothing changed yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {items.map((c) => {
                const st = STATE[c.state] ?? STATE.draft;
                return (
                  <li key={c.id} className="flex items-center gap-3 px-4 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-ink">{c.title}</p>
                      <p className="truncate text-[11.5px] text-muted">{c.at ? ago(c.at) : "—"}{c.reason ? ` · ${c.reason}` : ""}</p>
                    </div>
                    <span className={cn("shrink-0 rounded-full px-2 py-[3px] text-[11px] font-medium", TONE[st.tone])}>{st.label}</span>
                    {c.url ? (
                      <a href={c.url} target="_blank" rel="noreferrer" aria-label={`Open ${c.title}`} className="shrink-0 text-muted hover:text-accent">
                        <ExternalLink className="size-3.5" />
                      </a>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Card className="flex items-start gap-3 p-4">
          <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", gscConnected ? "bg-ok-soft text-ok" : "bg-accent-soft text-accent")}>
            <Search className="size-[18px]" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold text-ink">Google Search Console</p>
            <p className="mt-0.5 text-[12.5px] text-ink-2">
              {conns.isPending
                ? "Checking…"
                : gscConnected
                  ? "Connected. Topics and the growth report use your real search data."
                  : "Optional. Connect it so topics and reports use your real clicks, impressions and rankings."}
            </p>
          </div>
          <Link href="/connections?kind=google_search_console" className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[10px] border border-line bg-surface px-2.5 text-[13px] font-medium text-ink shadow-sm hover:bg-surface-2">
            {gscConnected ? "Manage" : "Connect"}
            {!gscConnected && !conns.isPending ? <AlertCircle className="size-3.5 text-warn" aria-hidden /> : null}
          </Link>
        </Card>
      </div>
    </section>
  );
}
