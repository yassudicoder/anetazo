"""One-time setup and the room-first Full SEO run, through the real API:

- a fresh workspace is not onboarded; onboarding completes only with real setup data (consent, name, keywords) and only once
- automation choices become the Full SEO run's approval policy, step switches and schedule
- "Run full SEO" creates exactly ONE run with every stage; a second click returns that run; Autopilot uses the same
  pipeline and the scheduler never stacks a second run
- a switched-off step is skipped with that reason; generated files are workspace assets of the run
- Google data connection status is honest. Mocked internet only."""

from __future__ import annotations

import pytest
from sqlalchemy import select

from autoseo.core.db import session_factory
from autoseo.models import Pipeline, PipelineRun, Tenant
from autoseo.platform.net import set_fetcher_factory
from tests.conftest import make_fetcher

API = "/api/v1"
SITE = "https://facts.example.com"
ANSWERS = {"business_name": "Facts College", "primary_keywords": ["btech colleges pune"], "description": "A college guide."}
FULL_RUN_LABELS = ["Understand your business", "Crawl and technical audit", "City pages (skipped if your business is not city-based)",
                   "Check your competitors", "Backlinks (needs the DataForSEO connection)",
                   "Keyword map (city keywords only for city-based businesses)", "Keywords, Search Console data and topics", "Write the blog",
                   "Images from your brand kit", "Short branded video", "SEO title and description", "Structured data", "Internal links",
                   "Quality and fact gate", "Publish and verify the live page", "Report"]


@pytest.fixture(autouse=True)
def _net():
    set_fetcher_factory(make_fetcher)
    yield
    set_fetcher_factory(None)


async def complete(authed, **extra) -> dict:
    body = {"website": SITE, "teams": ["seo"], "crawl_consent": True, "answers": dict(ANSWERS), **extra}
    r = await authed.post(f"{API}/onboarding/apply", json=body)
    assert r.status_code == 200, r.text
    return r.json()


async def connect_site(authed) -> None:
    r = await authed.post(f"{API}/connections", json={"name": "Site hook", "kind": "webhook",
                                                       "config": {"url": "https://facts.example.com/hook", "secret": "very-secret-1"}})
    assert r.status_code in (200, 201), r.text


async def full_pipeline() -> Pipeline:
    async with session_factory()() as db:
        return (await db.execute(select(Pipeline).where(Pipeline.name == "Full SEO run"))).scalar_one()


async def test_fresh_workspace_is_not_onboarded_and_incomplete_setup_never_completes(authed):
    me = (await authed.get(f"{API}/auth/me")).json()
    assert me["tenant"]["onboarding_completed_at"] is None and me["tenant"]["crawl_consent_at"] is None
    r = await authed.post(f"{API}/onboarding/apply", json={"website": SITE, "teams": ["seo"], "answers": {"business_name": "Facts"}})
    assert r.status_code == 422 and set(r.json()["error"]["details"]["missing"]) == {"crawl_consent", "primary_keywords"}
    me = (await authed.get(f"{API}/auth/me")).json()
    assert me["tenant"]["onboarding_completed_at"] is None, "nothing is marked complete when required data is missing"
    teams = (await authed.get(f"{API}/teams/seo")).json()
    assert teams["activated"] is False, "and no room was switched on"


async def test_completion_is_stored_once_and_edit_setup_keeps_it(authed):
    first = await complete(authed)
    assert first["completed"] and first["first_time"]
    me = (await authed.get(f"{API}/auth/me")).json()["tenant"]
    assert me["onboarding_completed_at"] and me["crawl_consent_at"] and me["website"] == SITE
    cat = (await authed.get(f"{API}/onboarding/catalog")).json()
    assert cat["completed_at"] == me["onboarding_completed_at"] and cat["required"]

    again = await complete(authed, answers={**ANSWERS, "primary_keywords": ["mba colleges pune"]})
    assert again["completed"] and not again["first_time"], "Settings → Edit setup updates, it does not onboard again"
    me2 = (await authed.get(f"{API}/auth/me")).json()["tenant"]
    assert me2["onboarding_completed_at"] == me["onboarding_completed_at"]


async def test_auto_setup_never_completes_onboarding(authed, monkeypatch):
    from autoseo.api import teams as teams_api

    async def found(db, tenant, url):
        return {"ok": True, "error": None, "logs": [], "proposal": {"pages_read": 3, "cities": [], "courses": [], "seed_templates": [], "feeds": [],
                                                                     "profile": {"site_type": "saas", "local": False, "topics": ["x"]}}}

    monkeypatch.setattr(teams_api, "_discover", found)
    await authed.post(f"{API}/connections", json={"name": "Blog", "kind": "nextjs", "config": {
        "endpoint_url": "https://app.example.com/api/autoseo", "signing_secret": "s3cret-value-123"}})
    out = (await authed.post(f"{API}/teams/seo/auto-setup", json={})).json()
    assert out["status"] == "configured"
    assert (await authed.get(f"{API}/auth/me")).json()["tenant"]["onboarding_completed_at"] is None


async def test_automation_choices_shape_the_one_full_run(authed):
    auto = {"autopilot": True, "frequency": "weekly", "auto_publish": False, "auto_video": False, "backlinks": False,
            "auto_images": True, "content_team": True, "site_audit": True, "stock_photos": False}
    out = await complete(authed, automation=auto)
    assert out["automation"]["trigger"] == "schedule" and out["automation"]["every_minutes"] == 10080
    pipe = await full_pipeline()
    assert pipe.require_approval is True and pipe.enabled and pipe.next_run_at is not None
    agents = {a["id"]: a["kind"] for a in (await authed.get(f"{API}/agents")).json()["items"]}
    off = {agents[s["agent_id"]] for s in pipe.steps if s.get("enabled") is False}
    assert off == {"video_maker", "backlink_monitor"}
    pub = next(a for a in (await authed.get(f"{API}/agents")).json()["items"] if a["kind"] == "publisher_verifier")
    assert pub["config"]["approve_publish"] is True, "ask before publishing"
    img = next(a for a in (await authed.get(f"{API}/agents")).json()["items"] if a["kind"] == "image_agent")
    assert img["config"]["use_stock_photos"] is False

    await complete(authed, automation={**auto, "autopilot": False, "auto_publish": True, "auto_video": True})
    pipe = await full_pipeline()
    assert pipe.trigger_type == "manual" and pipe.next_run_at is None and pipe.require_approval is False
    assert all(s.get("enabled") is not False for s in pipe.steps if agents.get(s["agent_id"]) == "video_maker")


async def test_run_full_creates_one_run_with_every_stage_and_never_a_duplicate(authed):
    early = await authed.post(f"{API}/teams/seo/run-full")
    assert early.status_code == 409 and early.json()["error"]["code"] == "onboarding_required"
    await complete(authed)
    blocked = await authed.post(f"{API}/teams/seo/run-full")
    assert blocked.status_code == 409 and blocked.json()["error"]["code"] == "connection_required", "connect the website before the agents run"
    await connect_site(authed)
    first = (await authed.post(f"{API}/teams/seo/run-full")).json()
    assert first["already_running"] is False
    run = first["run"]
    assert [s["label"] for s in run["steps"]] == FULL_RUN_LABELS, "one parent run, every stage an ordered step"
    second = (await authed.post(f"{API}/teams/seo/run-full")).json()
    assert second["already_running"] is True and second["run"]["id"] == run["id"]
    async with session_factory()() as db:
        assert len((await db.execute(select(PipelineRun))).scalars().all()) == 1

    history = (await authed.get(f"{API}/teams/seo/runs")).json()["items"]
    assert [h["id"] for h in history] == [run["id"]] and history[0]["steps_total"] == len(FULL_RUN_LABELS)
    assert history[0]["name"] == "Full SEO run"

    # Autopilot switches on this SAME pipeline, and the scheduler does not start a second run while this one is queued.
    on = (await authed.post(f"{API}/teams/seo/autopilot", json={"enabled": True, "mode": "schedule", "every_minutes": 60})).json()
    assert [w["pipeline_id"] for w in on["workflows"]] == [run["pipeline_id"]]
    from datetime import timedelta

    from autoseo.core.db import utcnow
    from autoseo.platform.scheduler import tick_pipelines

    async with session_factory()() as db:
        p = await db.get(Pipeline, (await full_pipeline()).id)
        p.next_run_at = utcnow() - timedelta(minutes=1)
        await db.commit()
        assert await tick_pipelines(db) == 0, "busy: no second run"
        r = (await db.execute(select(PipelineRun))).scalar_one()
        r.status = "awaiting_approval"
        p.next_run_at = utcnow() - timedelta(minutes=1)
        await db.commit()
        assert await tick_pipelines(db) == 0, "waiting for approval: no second run either"
        assert len((await db.execute(select(PipelineRun))).scalars().all()) == 1


async def test_a_switched_off_step_is_skipped_with_the_reason(authed, worker):
    await complete(authed, automation={"auto_video": False, "content_team": False, "backlinks": False, "site_audit": False})
    await connect_site(authed)
    run = (await authed.post(f"{API}/teams/seo/run-full")).json()["run"]
    await worker.drain()
    run = (await authed.get(f"{API}/runs/{run['id']}")).json()
    video = next(s for s in run["steps"] if s["label"] == "Short branded video")
    assert video["status"] == "skipped" and video["enabled"] is False
    assert any("Switched off in your setup" in (log.get("message") or "") for log in video["logs"])
    assert not any(s["status"] == "running" for s in run["steps"])


async def test_room_assets_are_listed_per_run_and_served(authed):
    from autoseo.platform.assets import record_generated

    await complete(authed)
    async with session_factory()() as db:
        tenant = (await db.execute(select(Tenant))).scalars().first()
    data = b"\x00\x00\x00\x18ftypmp42" + b"\x00" * 200
    row = await record_generated(tenant.id, kind="generated_video", filename="video-abc.mp4", content_type="video/mp4", data=data,
                                 meta={"run_id": "run-1", "content_id": "c-1", "title": "Teeth whitening", "seconds": 10})
    again = await record_generated(tenant.id, kind="generated_video", filename="video-abc.mp4", content_type="video/mp4", data=data,
                                   meta={"run_id": "run-1"})
    assert again.id == row.id, "the same file is stored once"
    items = (await authed.get(f"{API}/teams/seo/assets", params={"run_id": "run-1"})).json()["items"]
    assert [a["id"] for a in items] == [str(row.id)] and items[0]["content_id"] == "c-1" and items[0]["seconds"] == 10
    assert (await authed.get(f"{API}/teams/seo/assets", params={"run_id": "other"})).json()["items"] == []
    full = await authed.get(f"/api/public/v1/assets/{row.id}")
    assert full.status_code == 200 and full.headers["content-type"] == "video/mp4" and full.headers["accept-ranges"] == "bytes"
    part = await authed.get(f"/api/public/v1/assets/{row.id}", headers={"Range": "bytes=0-9"})
    assert part.status_code == 206 and part.content == data[:10] and part.headers["content-range"] == f"bytes 0-9/{len(data)}"


async def test_typed_brand_values_fill_gaps_only(authed):
    await complete(authed, profile={"site_type": "education", "local": True, "brand": "Facts College",
                                    "brand_kit": {"colors": {"primary": "#123456"}, "fonts": {}, "logo": {}}},
                   brand={"primary": "#ff0000", "secondary": "#00ff00", "heading_font": "Inter"})
    from autoseo.harness.tools import load_profile

    async with session_factory()() as db:
        tenant = (await db.execute(select(Tenant))).scalars().first()
    kit = (await load_profile(tenant.id))["brand_kit"]
    assert (kit["colors"]["primary"], kit["colors"]["secondary"]) == ("#123456", "#00ff00"), "the site's colour wins; a typed one fills a gap"
    assert kit["colors"]["palette"] == ["#123456", "#00ff00"] and kit["contacts"]["emails"] == [] and kit["logo"]["url"] is None
    assert kit["fonts"]["heading"] == "Inter" and kit["name"] == "Facts College"


async def test_google_data_status_is_honest(authed):
    st = (await authed.get(f"{API}/integrations/google/status")).json()
    assert st["connected"] is False and st["connection_id"] is None and st["scopes"] == ["webmasters.readonly"]


async def test_autopilot_waits_for_a_connected_website_then_starts(authed):
    from datetime import timedelta

    from autoseo.core.db import utcnow
    from autoseo.models import Notification
    from autoseo.platform.scheduler import tick_pipelines

    await complete(authed)
    await authed.post(f"{API}/teams/seo/autopilot", json={"enabled": True, "mode": "schedule", "every_minutes": 60})

    async def due() -> None:
        async with session_factory()() as db:
            p = await db.get(Pipeline, (await full_pipeline()).id)
            p.next_run_at = utcnow() - timedelta(minutes=1)
            await db.commit()

    await due()
    async with session_factory()() as db:
        assert await tick_pipelines(db) == 0, "no connected website: Autopilot must not start the agents"
        assert (await db.execute(select(PipelineRun))).scalars().all() == []
        notes = (await db.execute(select(Notification).where(Notification.kind == "connection"))).scalars().all()
        assert len(notes) == 1 and notes[0].link == "/connections"
    await due()
    async with session_factory()() as db:
        await tick_pipelines(db)
        assert len((await db.execute(select(Notification).where(Notification.kind == "connection"))).scalars().all()) == 1, "told once, not every tick"
    await connect_site(authed)
    await due()
    async with session_factory()() as db:
        assert await tick_pipelines(db) == 1, "connected: Autopilot runs"
