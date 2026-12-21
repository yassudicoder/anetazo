"use client";

import { Brain, Link2, ShieldCheck, Sparkles, Target } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AdviceList, ItemRow, ProgressBar, StatusBadge } from "@/components/room/training-parts";
import { Badge, Banner, Button, Card, CardHeader } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { usePublishRule, useTraining } from "@/lib/autoseo-api";
import type { TeamDetail } from "@/lib/autoseo-types";

/** Train SEO Room. Everything shown here is computed by the server (GET /teams/{room}/training); the browser guesses nothing. */
export function TrainRoom({ team }: { team: TeamDetail }) {
  const t = useTraining(team.key);
  const rule = usePublishRule(team.key);
  const [score, setScore] = useState<string>("");
  const [open, setOpen] = useState<string | null>(null);

  if (t.isPending) return <Card className="p-4 text-[12.5px] text-muted">Checking your training…</Card>;
  if (t.isError) {
    return (
      <Card className="p-4">
        <Banner tone="bad" title="Could not load your training status" action={<Button size="sm" onClick={() => void t.refetch()}>Retry</Button>}>
          {errorMessage(t.error)}
        </Banner>
      </Card>
    );
  }
  const d = t.data;
  const threshold = score === "" ? d.publish.threshold : Number(score);
  const ruleDirty = score !== "" && Number(score) !== d.publish.threshold;

  return (
    <Card className="p-0">
      <CardHeader
        title="Train SEO room"
        subtitle="Better training gives better rankings, content and safer auto-publish. Nothing risky runs until the required items are done."
        actions={
          <>
            <StatusBadge t={d} />
            <Badge tone={d.publish.auto_publish ? "ok" : "neutral"} title="How publishing works for this workspace">
              <ShieldCheck className="size-3" aria-hidden /> {d.publish.label}
            </Badge>
          </>
        }
      />
      <div className="space-y-4 p-4">
        <ProgressBar pct={d.percent} />

        {d.blocking.length ? (
          <Banner tone="bad" title={`${d.blocking.length} required item${d.blocking.length > 1 ? "s" : ""} missing: the Full SEO run and Autopilot are blocked`}>
            <ul className="mt-1 space-y-1">
              {d.blocking.map((b) => (
                <li key={b.key}>
                  <span className="font-medium">{b.label}.</span> {b.detail}{" "}
                  {b.fix ? <Link href={b.fix.href} className="font-medium underline">{b.fix.label}</Link> : null}
                </li>
              ))}
            </ul>
          </Banner>
        ) : (
          <Banner tone="ok" title="Required training is done: you can run the Full SEO run and switch on Autopilot." />
        )}

        {d.held_for_review ? (
          <Banner tone="warn" title={`${d.held_for_review} article${d.held_for_review > 1 ? "s are" : " is"} held for review`} action={<Link href="/content"><Button size="sm">Review</Button></Link>}>
            Auto-publish only sends articles scoring {d.publish.threshold}+. Open the quality breakdown to see what to fix.
          </Banner>
        ) : null}

        <div className="space-y-2">
          {d.groups.map((g) => {
            const rows = d.items.filter((i) => i.group === g.key && i.applies);
            const expanded = open === g.key || (open === null && rows.some((i) => !i.ok && i.critical));
            return (
              <div key={g.key} className="rounded-xl border border-line">
                <button type="button" onClick={() => setOpen(expanded ? "" : g.key)} aria-expanded={expanded}
                  className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left">
                  <span className="text-[13px] font-semibold text-ink">{g.label}</span>
                  <Badge tone={g.done === g.total ? "ok" : "neutral"}>{g.done}/{g.total}</Badge>
                </button>
                {expanded ? <div className="grid gap-2 border-t border-line p-3 sm:grid-cols-2">{rows.map((it) => <ItemRow key={it.key} it={it} />)}</div> : null}
              </div>
            );
          })}
        </div>

        <div className="rounded-xl border border-line bg-surface/60 p-3">
          <p className="flex items-center gap-1.5 text-[12px] font-semibold text-ink"><Sparkles className="size-3.5 text-accent" aria-hidden /> What you need to rank next</p>
          <p className="mb-2 mt-0.5 text-[11.5px] text-muted">Built from your training, connections and held content. It never promises rankings, indexing or citations.</p>
          <AdviceList advice={d.advice} />
        </div>

        <div className="rounded-xl border border-line p-3">
          <p className="text-[12px] font-semibold text-ink">Auto-publish rule</p>
          <p className="mt-0.5 text-[12px] text-ink-2">
            {d.publish.auto_publish ? "Auto-publish is ON: " : "Approval is required: "}
            articles scoring below the threshold, or with no score, are always held for review, even with Autopilot on. Minimum and default: 70.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <label className="text-[12px] text-muted" htmlFor="min-score">Minimum score</label>
            <input id="min-score" type="number" min={70} max={100} value={score === "" ? d.publish.threshold : score} onChange={(e) => setScore(e.target.value)}
              className="h-8 w-20 rounded-md border border-line bg-paper px-2 text-[13px] text-ink" />
            <Button size="sm" variant="secondary" disabled={!ruleDirty} loading={rule.isPending}
              onClick={() => rule.mutate(Math.min(100, threshold), { onSuccess: () => setScore("") })}>Save</Button>
            {rule.isError ? <span className="text-[12px] text-bad">{errorMessage(rule.error)}</span> : null}
            {rule.isSuccess && !ruleDirty ? <span className="text-[12px] text-ok">{rule.data.clamped ? "Saved at 70 (the minimum)." : "Saved."}</span> : null}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/settings/setup"><Button size="sm" variant="secondary" icon={<Target className="size-3.5" />}>Edit setup &amp; training</Button></Link>
          <Link href="/brain"><Button size="sm" variant="ghost" icon={<Brain className="size-3.5" />}>Brain memory</Button></Link>
          <Link href="/connections"><Button size="sm" variant="ghost" icon={<Link2 className="size-3.5" />}>Connections</Button></Link>
        </div>
      </div>
    </Card>
  );
}
