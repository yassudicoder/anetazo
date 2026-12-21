"use client";

import { CheckCircle2, CircleAlert, Play } from "lucide-react";
import { Badge, Banner, Button } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { useContentQuality, useRunFull } from "@/lib/autoseo-api";

/** Score, threshold, every check passed/failed with its fix, and why the article was held. Loaded only when opened. */
export function QualityBreakdown({ contentId, teamKey = "seo" }: { contentId: string; teamKey?: string }) {
  const q = useContentQuality(contentId);
  const rerun = useRunFull(teamKey);
  if (q.isPending) return <p className="text-[12px] text-muted">Loading quality breakdown…</p>;
  if (q.isError) return <p className="text-[12px] text-bad">{errorMessage(q.error)}</p>;
  const d = q.data;
  const failed = d.checks.filter((c) => !c.ok);
  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={d.would_auto_publish ? "ok" : "warn"}>{d.score == null ? "No quality score" : `Quality ${d.score}/100`}</Badge>
        <span className="text-[12px] text-muted">Auto-publish needs {d.threshold}+</span>
        {d.reviewed ? <Badge tone="ok">Reviewed by a person</Badge> : null}
      </div>
      {!d.would_auto_publish && !d.reviewed ? (
        <Banner tone="warn" title="Held for review: not auto-published">
          {d.hold?.reason ?? d.reason}
        </Banner>
      ) : null}
      {d.checks.length ? (
        <ul className="space-y-1.5">
          {d.checks.map((c) => (
            <li key={c.key} className="flex items-start gap-2 text-[12.5px]">
              {c.ok ? <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-ok" aria-hidden /> : <CircleAlert className="mt-0.5 size-3.5 shrink-0 text-warn" aria-hidden />}
              <span className="min-w-0">
                <span className="font-medium text-ink">{c.label}</span>
                {!c.ok ? <span className="text-warn"> (−{c.penalty})</span> : null}
                <span className="block text-ink-2">{c.detail}</span>
                {c.fix ? <span className="block text-muted">Fix: {c.fix}</span> : null}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[12px] text-muted">No check results are stored for this article yet. Run the quality gate to score it.</p>
      )}
      {failed.length || d.score == null ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" icon={<Play className="size-3.5" />} loading={rerun.isPending} onClick={() => rerun.mutate()}>
            Fix &amp; rerun
          </Button>
          <span className="text-[11.5px] text-muted">Starts one Full SEO run (never a second while one is active). Or open the article, edit it and approve it yourself.</span>
        </div>
      ) : null}
      {rerun.isError ? <p className="text-[12px] text-bad">{errorMessage(rerun.error)}</p> : null}
      {rerun.isSuccess ? <p className="text-[12px] text-ok">{rerun.data.already_running ? "A run is already active; it will pick this up." : "Run started."}</p> : null}
    </div>
  );
}
