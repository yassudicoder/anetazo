"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, Circle, Database, Plug, Rocket, ThumbsUp, TrendingUp } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { CountUp } from "@/components/dashboard/count-up";
import { SeoProgress } from "@/components/dashboard/seo-progress";
import { WelcomeDialog } from "@/components/dashboard/welcome-dialog";
import { ContentThumb } from "@/components/platform/image-gallery";
import { usePermissions } from "@/components/platform/kit";
import { RoomPreview } from "@/components/room/room-preview";
import { Button, Card, ErrorState, Skeleton, cn } from "@/components/ui";
import { useActivateTeam, useOnboardingCatalog, useTeams } from "@/lib/autoseo-api";
import { errorMessage, get, post } from "@/lib/api";
import { ago, num } from "@/lib/format";
import { useAction } from "@/lib/hooks";
import type { WorkspaceProgress } from "@/lib/platform-ops-types";
import type { ContentItem, Paged } from "@/lib/platform-types";
import { useWorkspace } from "@/lib/workspace";

const TOTAL_STEPS = 6;

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function SectionTitle({ children, action, hint }: { children: ReactNode; action?: ReactNode; hint?: ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-[17px] font-semibold tracking-tight text-ink">{children}</h2>
        {hint ? <p className="mt-0.5 text-[13px] text-ink-2">{hint}</p> : null}
      </div>
      {action}
    </div>
  );
}

function Kpi({ label, value, hint, href, tone }: { label: string; value: number | null; hint?: string; href: string; tone?: "ok" }) {
  return (
    <Link href={href} className="as-card as-card-hover block p-4">
      <p className="text-[12px] font-medium text-muted">{label}</p>
      <p className={cn("mt-2 text-[28px] leading-none font-semibold", tone === "ok" && value ? "text-ok" : "text-ink")}>
        <CountUp value={value} />
      </p>
      {hint ? <p className="mt-1.5 text-[12px] text-ink-2">{hint}</p> : null}
    </Link>
  );
}

/** Two honest next steps for a workspace with no room switched on. Nothing is pre-filled. */
function FirstRun({ canManage }: { canManage: string | null }) {
  const activate = useActivateTeam("seo");
  const router = useRouter();
  return (
    <Card className="as-card overflow-hidden">
      <div className="grid md:grid-cols-2">
        <div className="border-b border-line p-4 md:border-r md:border-b-0">
          <span className="flex size-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <Rocket className="size-5" />
          </span>
          <p className="mt-4 text-[15px] font-semibold text-ink">Onboard your website</p>
          <p className="mt-1 text-[13px] leading-relaxed text-ink-2">
            The onboarding agent reads your site and proposes cities, keywords and sources from what it finds. You review every value before anything is switched on.
          </p>
          <Button variant="primary" className="mt-4" icon={<ArrowRight className="size-3.5" />} onClick={() => router.push("/onboarding")}>
            Start onboarding
          </Button>
        </div>
        <div className="p-4">
          <span className="flex size-10 items-center justify-center rounded-xl bg-surface-2 text-ink-2">
            <TrendingUp className="size-5" />
          </span>
          <p className="mt-4 text-[15px] font-semibold text-ink">Activate the SEO room</p>
          <p className="mt-1 text-[13px] leading-relaxed text-ink-2">
            Installs the SEO team (audit, keywords, writer, images, metadata, publishing with approval, live checks) with empty datasets.
          </p>
          <Button className="mt-4" loading={activate.isPending} disabledReason={canManage} onClick={() => activate.mutate(undefined, { onSuccess: () => router.push("/teams/seo") })}>
            Activate SEO room
          </Button>
          {activate.isError ? (
            <p role="alert" className="mt-3 rounded-md bg-bad-soft px-3 py-2 text-[12.5px] text-bad">
              {errorMessage(activate.error)}
            </p>
          ) : null}
        </div>
      </div>
    </Card>
  );
}

export default function HomePage() {
  const ws = useWorkspace();
  const router = useRouter();
  const perms = usePermissions();
  const teams = useTeams();
  const onboarding = useOnboardingCatalog();
  const progress = useQuery({ queryKey: ["progress", ws.slug], queryFn: () => get<WorkspaceProgress>("/progress"), refetchInterval: 15_000 });
  const drafts = useQuery({ queryKey: ["content", "home-drafts"], queryFn: () => get<Paged<ContentItem>>("/content", { status: "draft", limit: 3 }), refetchInterval: 15_000 });
  const approve = useAction((c: ContentItem) => post<ContentItem>(`/content/${c.id}/approve`), {
    success: (r) => `Approved “${r.title.slice(0, 48)}${r.title.length > 48 ? "…" : ""}”`,
    invalidate: [["content"], ["progress"], ["activity"], ["notifications"], ["runs"], ["teams"]],
  });
  const p = progress.data;
  const first = ws.me?.user.name?.split(" ")[0];
  const steps = p?.next_steps ?? [];
  const stepsLeft = steps.filter((s) => !s.done).length;
  const anyActive = (teams.data ?? []).some((t) => t.activated);
  const seo = (teams.data ?? []).find((t) => t.key === "seo");
  const waiting = (teams.data ?? []).reduce((n, t) => n + t.live.awaiting_approval, 0);
  const running = (teams.data ?? []).reduce((n, t) => n + t.live.running, 0);
  const canManage = !perms.reason("agents.manage");
  const meReady = Boolean(ws.me?.user);
  // Completion is stored on the workspace (set once by the setup), not guessed from saved answers.
  const ob = onboarding.data ? { completed: Boolean(ws.me?.tenant.onboarding_completed_at ?? onboarding.data.completed_at), step: onboarding.data.draft?.step ?? 0 } : undefined;
  const headline = running ? `${running} run${running === 1 ? "" : "s"} in progress` : waiting ? "Some work is waiting for your approval" : "Your AI SEO team is ready";
  const setupPct = ob && !ob.completed ? Math.max(6, Math.round((Math.min(ob.step, TOTAL_STEPS - 1) / TOTAL_STEPS) * 100)) : 0;

  return (
    <div className="w-full max-w-none space-y-6 pb-6">
      <WelcomeDialog workspace={ws.slug ?? "default"} ready={meReady && canManage && Boolean(ob)} completed={Boolean(ob?.completed)} step={ob?.step ?? 0} name={first} />

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-ink-2">
            {greeting()}
            {first ? `, ${first}` : ""}
            {ws.name ? <span className="text-muted"> · {ws.name}</span> : null}
          </p>
          <h1 className="mt-1 font-display text-[1.75rem] leading-tight font-[560] tracking-[-0.02em] text-ink md:text-[2rem]">{headline}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {waiting ? (
            <Link href="/runs?status=awaiting_approval" className="inline-flex items-center gap-1.5 rounded-xl border border-warn/40 bg-warn-soft px-3 py-2 text-[13px] font-medium text-warn hover:border-warn">
              {waiting} waiting for approval <ArrowRight className="size-3.5" />
            </Link>
          ) : null}
          {seo?.activated ? (
            <Link href="/teams/seo" className="as-gradient-fill inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[14px] font-semibold shadow-sm transition-transform hover:-translate-y-0.5">
              <Rocket className="size-4" /> Open the SEO room
            </Link>
          ) : null}
        </div>
      </header>

      {ob && !ob.completed ? (
        <Link href="/onboarding" className="as-card as-card-hover flex flex-wrap items-center gap-4 p-4">
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold text-ink">{ob.step > 0 ? "Finish your setup" : "Set up your website"}</p>
            <p className="mt-0.5 text-[12.5px] text-ink-2">
              {ob.step > 0 ? `Step ${Math.min(ob.step + 1, TOTAL_STEPS)} of ${TOTAL_STEPS}. Your draft is saved.` : "6 short steps. You review every value the AI fills in."}
            </p>
            <div className="mt-2.5 h-2 max-w-md overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-label="Onboarding progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={setupPct}>
              <div className="as-progress h-full rounded-full" style={{ width: `${setupPct}%` }} />
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-accent">
            {ob.step > 0 ? "Continue" : "Start"} <ArrowRight className="size-4" />
          </span>
        </Link>
      ) : null}

      <section aria-label="Today">
        {progress.isError ? (
          <ErrorState error={progress.error} onRetry={() => progress.refetch()} />
        ) : !p ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[96px] rounded-[18px]" />
            ))}
          </div>
        ) : (
          <div className="as-stagger grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Kpi label="Runs today" value={p.today.runs} hint={`${num(p.week.runs)} this week`} href="/runs" />
            <Kpi label="Items processed" value={p.today.items} hint={`${num(p.week.items)} this week`} href="/activity" />
            <Kpi label="Blogs written" value={p.today.content} hint={`${num(p.week.content)} this week`} href="/content" />
            <Kpi label="Published" value={p.today.published} hint={`${num(p.week.published)} this week`} href="/content?status=published" tone="ok" />
          </div>
        )}
      </section>

      {teams.isPending ? null : <SeoProgress active={Boolean(seo?.activated)} />}

      {drafts.data?.items.length ? (
        <section>
          <SectionTitle
            action={
              <Link href="/content?status=draft" className="inline-flex items-center gap-1 text-[13px] text-ink-2 hover:text-accent">
                All {drafts.data.total} <ArrowRight className="size-3.5" />
              </Link>
            }
          >
            Needs your OK
          </SectionTitle>
          <div className="as-stagger grid gap-4 md:grid-cols-3">
            {drafts.data.items.map((c) => (
              <div key={c.id} className="as-card as-card-hover flex flex-col overflow-hidden">
                <ContentThumb src={c.image_url ?? c.images?.[0]?.thumb_url ?? c.images?.[0]?.url} alt={c.title} className="h-32 w-full rounded-none" />
                <div className="flex flex-1 flex-col p-4">
                  <p className="line-clamp-2 text-[14px] leading-snug font-semibold text-ink">{c.title}</p>
                  <p className="mt-1 line-clamp-2 flex-1 text-[12.5px] text-ink-2">{c.summary}</p>
                  <p className="mt-2 text-[11.5px] text-muted">
                    {c.variants.length} formats · ready {ago(c.created_at)}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Button variant="primary" size="lg" className="flex-1" icon={<ThumbsUp className="size-4" />} loading={approve.isPending && approve.variables?.id === c.id} disabledReason={perms.reason("content.approve")} onClick={() => approve.mutate(c)}>
                      Approve
                    </Button>
                    <Button size="lg" onClick={() => router.push(`/content/${c.id}`)}>
                      Look first
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section>
        <SectionTitle
          hint="Each room is a team of agents. Open one to watch them work, step by step."
          action={
            <Link href="/teams" className="inline-flex items-center gap-1 text-[13px] text-ink-2 hover:text-accent">
              All rooms <ArrowRight className="size-3.5" />
            </Link>
          }
        >
          Rooms
        </SectionTitle>
        {teams.isPending ? (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
            <Skeleton className="h-[220px] rounded-2xl" />
            <Skeleton className="h-[220px] rounded-2xl" />
            <Skeleton className="h-[220px] rounded-2xl" />
          </div>
        ) : teams.isError ? (
          <ErrorState error={teams.error} onRetry={() => teams.refetch()} />
        ) : (
          <div className="space-y-3.5">
            {!anyActive ? <FirstRun canManage={perms.reason("agents.manage")} /> : null}
            <div className="as-stagger grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
              {teams.data.map((t) => (
                <RoomPreview key={t.key} team={t} />
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="grid gap-4 md:grid-cols-2" aria-label="Your data and connections">
        <Link href="/datasets" className="as-card as-card-hover flex items-center gap-3 p-4">
          <span className="flex size-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <Database className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] font-semibold text-ink">Datasets</span>
            <span className="block text-[12.5px] text-ink-2">Everything your agents collected. Export to Excel, CSV or PDF.</span>
          </span>
          <ArrowRight className="size-4 text-muted" />
        </Link>
        <Link href="/connections" className="as-card as-card-hover flex items-center gap-3 p-4">
          <span className="flex size-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <Plug className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] font-semibold text-ink">Connections</span>
            <span className="block text-[12.5px] text-ink-2">Your website, Google Search Console, WordPress, social and chat apps.</span>
          </span>
          <ArrowRight className="size-4 text-muted" />
        </Link>
      </section>

      {p && stepsLeft > 0 ? (
        <section>
          <SectionTitle action={<span className="text-[13px] text-muted">{steps.length - stepsLeft} of {steps.length} done</span>}>Getting started</SectionTitle>
          <div className="as-card as-stagger divide-y divide-line overflow-hidden">
            {steps.map((s) => (
              <Link key={s.key} href={s.href} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-surface-2/60">
                {s.done ? <CheckCircle2 className="size-5 shrink-0 text-ok" /> : <Circle className="size-5 shrink-0 text-line-strong group-hover:text-accent" />}
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-[14px] font-medium", s.done ? "text-muted line-through" : "text-ink")}>{s.title}</span>
                  <span className="block text-[12.5px] text-muted">{s.description}</span>
                </span>
                {!s.done ? <ArrowRight className="size-4 text-muted group-hover:text-accent" /> : null}
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
