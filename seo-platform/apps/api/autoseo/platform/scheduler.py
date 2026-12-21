"""Scheduled work: the worker's scheduler tick starts every enabled `schedule` pipeline and every active agent
with a schedule whose `next_run_at` has passed. Something that still has a queued/running run is not started
again (no pile-up when a run outlasts its interval); its next slot simply moves on. A `schedule` pipeline whose last
run waits for approval is not started again either. Paused agents are skipped.
A workspace over its quota (or suspended) gets a notification instead of a run.

`continuous` pipelines (autopilot) run again `every_minutes` after the previous run ENDS: while a run is busy the next
slot keeps moving forward, so the cooldown counts from the finish. They pause on their own while
`CONTINUOUS_MAX_WAITING` runs wait for approval, so an unattended room never buries the reviewer."""

from __future__ import annotations

import uuid
from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from autoseo.core.db import utcnow
from autoseo.core.errors import ApiError
from autoseo.models import Agent, Notification, Pipeline, PipelineRun
from autoseo.platform.runtime import start_run

CONTINUOUS_MAX_WAITING = 3


async def _busy(db: AsyncSession, **where: uuid.UUID) -> bool:
    stmt = select(PipelineRun.id).where(PipelineRun.status.in_(("queued", "running")))
    for k, v in where.items():
        stmt = stmt.where(getattr(PipelineRun, k) == v)
    return (await db.execute(stmt.limit(1))).scalar_one_or_none() is not None


async def _no_connection(db: AsyncSession, pipe: Pipeline) -> bool:
    """A room's Full SEO run (manual or Autopilot) needs a connected website. Tell the workspace once, then skip."""
    from autoseo.harness.registry import get_registry
    from autoseo.platform.connections import has_publish_connection

    names = {n for t in get_registry().teams.values() for w in t.workflows if w.autopilot for n in (w.name, *w.formerly)}
    if pipe.name not in names or await has_publish_connection(db, pipe.tenant_id):
        return False
    open_note = (await db.execute(select(Notification.id).where(Notification.tenant_id == pipe.tenant_id, Notification.kind == "connection",
                                                                Notification.read.is_(False)).limit(1))).scalar_one_or_none()
    if open_note is None:
        db.add(Notification(tenant_id=pipe.tenant_id, kind="connection", title="Connect your website to start the agents",
                            body="Autopilot is waiting: the agents need a connected website (WordPress, Next.js, Ghost or a webhook) to deliver to.",
                            link="/connections"))
    return True


async def _untrained(db: AsyncSession, pipe: Pipeline) -> bool:
    """Autopilot never runs a workspace whose critical training is missing (business, keywords, location for a local
    business, crawl consent). Tell the workspace once, then skip; the next tick re-checks."""
    from autoseo.api.teams import load_training
    from autoseo.harness.registry import get_registry
    from autoseo.models import Tenant
    from autoseo.platform.training import blockers

    names = {n for t in get_registry().teams.values() for w in t.workflows if w.autopilot for n in (w.name, *w.formerly)}
    if pipe.name not in names:
        return False
    tenant = await db.get(Tenant, pipe.tenant_id)
    blocking = blockers(await load_training(db, tenant), need_publish=False) if tenant is not None else []
    if not blocking:
        return False
    open_note = (await db.execute(select(Notification.id).where(Notification.tenant_id == pipe.tenant_id, Notification.kind == "training",
                                                                Notification.read.is_(False)).limit(1))).scalar_one_or_none()
    if open_note is None:
        db.add(Notification(tenant_id=pipe.tenant_id, kind="training", title="Train your SEO room to start Autopilot",
                            body="Autopilot is waiting. Missing: " + ", ".join(b["label"] for b in blocking), link="/teams/seo"))
    return True


async def _waiting(db: AsyncSession, pipeline_id: uuid.UUID) -> int:
    from sqlalchemy import func

    return int((await db.execute(select(func.count(PipelineRun.id)).where(
        PipelineRun.pipeline_id == pipeline_id, PipelineRun.status == "awaiting_approval"))).scalar_one())


async def tick_pipelines(db: AsyncSession) -> int:
    now = utcnow()
    started = 0
    due = (await db.execute(select(Pipeline).where(
        Pipeline.trigger_type.in_(("schedule", "continuous")), Pipeline.enabled.is_(True), Pipeline.next_run_at.is_not(None),
        Pipeline.next_run_at <= now
    ))).scalars().all()
    agents = (await db.execute(select(Agent).where(
        Agent.status == "active", Agent.every_minutes.is_not(None), Agent.next_run_at.is_not(None), Agent.next_run_at <= now
    ))).scalars().all()
    targets: list[Pipeline | Agent] = [*due, *agents]
    for target in targets:
        target.next_run_at = now + timedelta(minutes=max(5, int(target.every_minutes or 60)))
        is_pipe = isinstance(target, Pipeline)
        if is_pipe and await _no_connection(db, target):
            continue  # Autopilot waits until the website is connected: the agents would have nowhere to deliver
        if is_pipe and await _untrained(db, target):
            continue  # ...and until the critical training exists: untrained agents would produce generic work
        if await _busy(db, **({"pipeline_id": target.id} if is_pipe else {"agent_id": target.id})):
            continue
        if is_pipe and target.trigger_type == "continuous" and await _waiting(db, target.id) >= CONTINUOUS_MAX_WAITING:
            continue
        if is_pipe and target.trigger_type == "schedule" and await _waiting(db, target.id):
            continue  # the last scheduled run still waits for a human: never stack a second one on top of it
        try:
            if is_pipe:
                await start_run(db, target, trigger="schedule")
            else:
                await start_run(db, agent=target, trigger="schedule")
            started += 1
        except ApiError as exc:  # quota exceeded / workspace suspended: tell the workspace, skip this slot
            db.add(Notification(tenant_id=target.tenant_id, kind="quota", title=f"Scheduled run of {target.name} skipped",
                                body=exc.message, link="/usage"))
    # Autopilot cooldown counts from the end of the run: push the slot of every busy continuous pipeline forward.
    busy_cont = (await db.execute(select(Pipeline).where(
        Pipeline.trigger_type == "continuous", Pipeline.enabled.is_(True),
        Pipeline.id.in_(select(PipelineRun.pipeline_id).where(PipelineRun.status.in_(("queued", "running"))))
    ))).scalars().all()
    for p in busy_cont:
        p.next_run_at = max(p.next_run_at or now, now + timedelta(minutes=max(5, int(p.every_minutes or 30))))
    if due or agents or busy_cont:
        await db.commit()
    return started
