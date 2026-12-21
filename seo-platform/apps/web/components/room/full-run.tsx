"use client";

// The SEO Room's one button: "Run full SEO" starts ONE run with every stage as an ordered step (the same pipeline
// Autopilot uses). A second press while a run is queued, running or waiting for approval opens that run instead.
// Below: the run history (each opens its detail in the room) and the pictures and videos a run made.
import { Ban, Film, Image as ImageIcon, Play, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { StatusPill, formatEvery, usePermissions } from "@/components/platform/kit";
import { Badge, Banner, Button, Card, CardHeader, Spinner, cn } from "@/components/ui";
import { useRunFull, useTeamAssets, useTeamRuns } from "@/lib/autoseo-api";
import type { TeamDetail, TeamWorkflowSummary } from "@/lib/autoseo-types";
import { ApiError, errorMessage, post } from "@/lib/api";
import { ago, until } from "@/lib/format";
import { useAction } from "@/lib/hooks";
import { useToast } from "@/lib/toast";

const ACTIVE = new Set(["queued", "running", "awaiting_approval"]);

export function fullRunOf(team: TeamDetail): TeamWorkflowSummary | undefined {
  return team.workflows.find((w) => w.full_run);
}

export function FullRunCard({ team, runId }: { team: TeamDetail; runId: string | null }) {
  const router = useRouter();
  const toast = useToast();
  const perms = usePermissions();
  const w = fullRunOf(team);
  const start = useRunFull(team.key);
  const active = w?.last_run && ACTIVE.has(w.last_run.status) ? w.last_run : null;
  const cancel = useAction(() => post(`/runs/${active?.id}/cancel`, {}), { success: "Run cancelled", invalidate: [["teams"]] });
  if (!w) return null;
  const err = start.error instanceof ApiError ? start.error : null;
  const needsSetup = err && ["onboarding_required", "crawl_consent_required"].includes(err.code ?? "");
  const needsConnection = err?.code === "connection_required";
  const run = () =>
    start.mutate(undefined, {
      onSuccess: (r) => {
        if (r.already_running) toast.info("A full run is already in progress", "Showing that run instead of starting a second one.");
        else toast.success("Full SEO run started", "Watch every stage in the room.");
        router.replace(`/teams/${team.key}?run=${r.run.id}`);
      },
    });
  const stages = w.stages ?? [];
  return (
    <Card>
      <CardHeader
        title="Full SEO run"
        subtitle={
          w.autopilot
            ? `Autopilot on: ${formatEvery(w.every_minutes).toLowerCase()}${w.next_run_at ? `, next ${until(w.next_run_at)}` : ""}. The same run as the button.`
            : "One run, every stage in order. Turn on Autopilot in Settings → Edit setup to run it on a schedule."
        }
        actions={
          <div className="flex items-center gap-2">
            {active ? (
              <>
                <Link href={`/teams/${team.key}?run=${active.id}`} title="Show this run">
                  <StatusPill status={active.status} />
                </Link>
                <Button size="sm" variant="ghost" icon={<Ban className="size-3.5" />} loading={cancel.isPending} disabledReason={perms.reason("agents.run")} onClick={() => cancel.mutate(undefined)}>
                  Cancel
                </Button>
              </>
            ) : null}
            <Button
              variant="primary"
              icon={active ? <Play className="size-4" /> : w.last_run && ["failed", "cancelled"].includes(w.last_run.status) ? <RotateCcw className="size-4" /> : <Play className="size-4" />}
              loading={start.isPending}
              disabledReason={!w.pipeline_id ? "The room is not set up yet" : perms.reason("agents.run")}
              onClick={run}
            >
              {active ? "Open the running run" : w.last_run && ["failed", "cancelled"].includes(w.last_run.status) ? "Run again" : "Run full SEO"}
            </Button>
          </div>
        }
      />
      <div className="space-y-3 p-4">
        {start.isError ? (
          <Banner tone={needsSetup || needsConnection ? "warn" : "bad"} title={needsConnection ? "Connect your website first" : needsSetup ? "Finish the setup first" : "The run could not start"}>
            {errorMessage(start.error)}{" "}
            {needsConnection ? (
              <Link href="/connections" className="underline">
                Open Connections
              </Link>
            ) : null}
            {needsSetup ? (
              <Link href="/settings/setup" className="underline">
                Open the setup
              </Link>
            ) : null}
          </Banner>
        ) : null}
        <ol className="grid gap-1.5 sm:grid-cols-2 xl:grid-cols-4">
          {stages.map((s, i) => (
            <li key={`${i}-${s.label}`} className={cn("flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[12px]", s.enabled ? "border-line text-ink" : "border-dashed border-line text-muted line-through")}>
              <span className="tabular w-5 shrink-0 text-right text-muted">{i + 1}.</span>
              <span className="min-w-0 truncate" title={s.enabled ? s.label : `${s.label}: switched off in your setup`}>
                {s.label}
              </span>
            </li>
          ))}
        </ol>
        <p className="text-[12px] text-muted">
          Crossed-out stages are switched off in your setup and are skipped with that reason. Stages that need a connection you have not added say so in
          the run instead of showing numbers.
        </p>
      </div>
      <RunHistory teamKey={team.key} runId={runId} />
    </Card>
  );
}

function RunHistory({ teamKey, runId }: { teamKey: string; runId: string | null }) {
  const runs = useTeamRuns(teamKey);
  const items = runs.data?.items ?? [];
  return (
    <div className="border-t border-line">
      <p className="px-4 pt-3 text-[12.5px] font-semibold text-ink">Run history</p>
      {runs.isPending ? (
        <div className="p-4">
          <Spinner />
        </div>
      ) : !items.length ? (
        <p className="px-4 pt-1 pb-4 text-[12.5px] text-muted">No runs yet.</p>
      ) : (
        <ul className="max-h-72 divide-y divide-line overflow-y-auto">
          {items.map((r) => (
            <li key={r.id}>
              <Link
                href={`/teams/${teamKey}?run=${r.id}`}
                className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-[12.5px] hover:bg-surface-2", runId === r.id && "bg-accent-soft/50")}
              >
                <StatusPill status={r.status} />
                <span className="min-w-0 flex-1 truncate font-medium text-ink">{r.name}</span>
                <span className="text-muted">
                  {r.steps_done}/{r.steps_total} stages{r.steps_failed ? ` · ${r.steps_failed} failed` : ""}
                  {r.content_created ? ` · ${r.content_created} article(s)` : ""}
                </span>
                <span className="text-muted">
                  {r.trigger === "schedule" ? "Autopilot" : "Manual"} · {ago(r.created_at ?? r.started_at ?? "")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Pictures and videos the chosen run made (or the latest ones), plus the brand files read from the site. */
export function RunMedia({ teamKey, runId }: { teamKey: string; runId: string | null }) {
  const media = useTeamAssets(teamKey, runId);
  const items = media.data?.items ?? [];
  const made = items.filter((a) => a.kind === "generated_image" || a.kind === "generated_video");
  const brand = items.filter((a) => a.kind === "brand_logo" || a.kind === "site_image");
  if (media.isPending) return null;
  return (
    <Card>
      <CardHeader
        title="Pictures and videos"
        subtitle={runId ? "Made by the run shown above." : "Latest pictures and videos made for your articles, and your brand files."}
      />
      <div className="space-y-4 p-4">
        {!made.length ? (
          <p className="text-[12.5px] text-muted">{runId ? "This run made no pictures or videos." : "Nothing made yet: a run adds pictures (and videos, if switched on) to each article."}</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {made.map((a) => (
              <li key={a.id} className="overflow-hidden rounded-xl border border-line bg-surface">
                {a.kind === "generated_video" ? (
                  <video src={a.url} controls preload="metadata" className="aspect-[9/16] w-full bg-black object-contain" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.url} alt={a.title ?? a.filename} loading="lazy" className="aspect-video w-full object-cover" />
                )}
                <div className="flex items-center gap-1.5 px-2.5 py-2 text-[11.5px] text-ink-2">
                  {a.kind === "generated_video" ? <Film className="size-3.5 shrink-0" /> : <ImageIcon className="size-3.5 shrink-0" />}
                  <span className="min-w-0 truncate" title={a.title ?? a.filename}>
                    {a.title || a.filename}
                  </span>
                  {a.seconds ? <Badge className="ml-auto">{Math.round(a.seconds)}s</Badge> : null}
                </div>
              </li>
            ))}
          </ul>
        )}
        {brand.length && !runId ? (
          <div>
            <p className="mb-2 text-[12px] font-medium text-ink-2">Brand files from your website</p>
            <ul className="flex flex-wrap gap-2">
              {brand.map((a) => (
                <li key={a.id} className="size-16 overflow-hidden rounded-lg border border-line bg-surface" title={a.source_url ?? a.filename}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.url} alt={a.title ?? a.filename} loading="lazy" className={cn("size-full", a.kind === "brand_logo" ? "object-contain p-1" : "object-cover")} />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
