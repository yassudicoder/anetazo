"use client";

import { ArrowRight, CheckCircle2, CircleAlert } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui";
import type { TrainingAdvice, TrainingItem, TrainingOut } from "@/lib/autoseo-types";

export function ProgressBar({ pct }: { pct: number }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[11.5px] text-muted">
        <span>Training completeness</span>
        <span className="font-medium text-ink">{pct}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function StatusBadge({ t }: { t: Pick<TrainingOut, "status" | "percent"> }) {
  return t.status === "ready" ? <Badge tone="ok">Ready</Badge> : <Badge tone="warn">Needs training</Badge>;
}

export function ItemRow({ it }: { it: TrainingItem }) {
  const Icon = it.ok ? CheckCircle2 : CircleAlert;
  return (
    <div className="flex items-start gap-3 rounded-xl border border-line bg-paper/60 p-3">
      <Icon className={`mt-0.5 size-4 shrink-0 ${it.ok ? "text-ok" : it.critical ? "text-bad" : "text-warn"}`} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium text-ink">
          {it.label}
          {it.critical && !it.ok ? <span className="ml-1.5 text-[11px] font-semibold text-bad">Required</span> : null}
        </p>
        <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{it.detail}</p>
        {!it.ok && it.fix ? (
          <Link href={it.fix.href} className="mt-1.5 inline-flex items-center gap-1 text-[12px] font-medium text-accent hover:underline">
            {it.fix.label} <ArrowRight className="size-3" aria-hidden />
          </Link>
        ) : null}
      </div>
    </div>
  );
}

const IMPACT_TONE = { critical: "bad", high: "warn", medium: "neutral" } as const;

export function AdviceList({ advice }: { advice: TrainingAdvice[] }) {
  return (
    <ul className="space-y-2">
      {advice.map((a) => (
        <li key={a.title} className="rounded-lg border border-line bg-paper/60 p-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={IMPACT_TONE[a.impact]}>{a.impact}</Badge>
            <span className="text-[12px] text-muted">{a.effort} effort</span>
            <span className="text-[12.5px] font-medium text-ink">{a.title}</span>
          </div>
          <p className="mt-1 text-[12px] leading-relaxed text-ink-2">{a.why}</p>
          <Link href={a.fix.href} className="mt-1 inline-flex items-center gap-1 text-[12px] font-medium text-accent hover:underline">
            {a.fix.label} <ArrowRight className="size-3" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}
