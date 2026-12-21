"use client";

import { useEffect, useState } from "react";
import { AdviceList, ItemRow, ProgressBar, StatusBadge } from "@/components/room/training-parts";
import { Banner } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { useTrainingReview } from "@/lib/autoseo-api";
import type { AutomationPrefs, OnboardingAnswers } from "@/lib/autoseo-types";

/** Final onboarding step: what is trained and what is missing for the answers on screen (server rules, nothing saved). */
export function TrainingReview({ website, consent, answers, automation }: { website: string; consent: boolean; answers: OnboardingAnswers; automation: AutomationPrefs }) {
  const body = { website, crawl_consent: consent, answers, automation };
  const [debounced, setDebounced] = useState(body);
  const key = JSON.stringify(body);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(JSON.parse(key)), 600);
    return () => clearTimeout(id);
  }, [key]);
  const q = useTrainingReview(debounced, Boolean(website));
  if (!website) return null;
  if (q.isError) return <Banner tone="bad" title="Could not check your training">{errorMessage(q.error)}</Banner>;
  if (!q.data) return <p className="text-[12.5px] text-muted">Checking your training…</p>;
  const d = q.data;
  const missing = d.items.filter((i) => i.applies && !i.ok);
  return (
    <div className="space-y-3 rounded-xl border border-line p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] font-semibold text-ink">Review training</p>
        <StatusBadge t={d} />
      </div>
      <ProgressBar pct={d.percent} />
      {d.blocking.length ? (
        <Banner tone="warn" title="Still needed before the agents can run">
          {d.blocking.map((b) => b.label).join(", ")}. {d.blocking.some((b) => b.key === "publish_connection") ? "Connect your website after finishing; the agents wait for it." : ""}
        </Banner>
      ) : null}
      {missing.length ? <div className="grid gap-2 sm:grid-cols-2">{missing.slice(0, 8).map((it) => <ItemRow key={it.key} it={it} />)}</div> : <p className="text-[12.5px] text-ok">Everything is trained.</p>}
      <AdviceList advice={d.advice.slice(0, 3)} />
      <p className="text-[11.5px] text-muted">{d.publish.label}. You can finish now and complete the rest later in the SEO room, under Train SEO room.</p>
    </div>
  );
}
