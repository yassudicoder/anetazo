"""Train SEO Room through the real API: readiness is computed on the server, risky actions are blocked while critical training is
missing, and the auto-publish hold is visible to the user."""

from __future__ import annotations

import json

import pytest
from sqlalchemy import select

from autoseo.core.db import session_factory
from autoseo.models import ContentItem, Tenant
from autoseo.platform.flow import FlowItem
from autoseo.platform.net import set_fetcher_factory
from tests.agents.ops_helpers import content_row, webhook_to_live
from tests.conftest import make_fetcher
from tests.fixtures.ops import HOOK_INBOX
from tests.harness_helpers import agent_call, run_agent
from tests.api.test_one_time_setup import ANSWERS, SITE, complete, connect_site

API = "/api/v1"
LOCAL_PROFILE = {"site_type": "local_business", "local": True, "summary": "A plumber"}


@pytest.fixture(autouse=True)
def _net():
    set_fetcher_factory(make_fetcher)
    yield
    set_fetcher_factory(None)


async def training(authed) -> dict:
    r = await authed.get(f"{API}/teams/seo/training")
    assert r.status_code == 200, r.text
    return r.json()


async def test_fresh_workspace_needs_training_and_nothing_is_dummy(authed):
    t = await training(authed)
    assert t["status"] == "needs_training" and t["can_run"] is False and t["percent"] == 0
    assert {"business_name", "primary_keywords", "publish_connection", "crawl_consent"} <= {b["key"] for b in t["blocking"]}
    assert t["advice"][0]["impact"] == "critical" and t["publish"]["label"] == "Approval required"


async def test_onboarding_fills_training_and_connecting_the_site_makes_it_ready(authed):
    await complete(authed)
    t = await training(authed)
    assert t["onboarding_completed"] and {b["key"] for b in t["blocking"]} == {"publish_connection"}
    assert 0 < t["percent"] < 100
    await connect_site(authed)
    t = await training(authed)
    assert t["status"] == "ready" and t["can_run"] and t["publish_connected"]
    by = {i["key"]: i for i in t["items"]}
    assert by["business_name"]["ok"] and by["business_name"]["detail"] == ANSWERS["business_name"]
    assert by["primary_keywords"]["ok"] and not by["logo"]["ok"] and by["logo"]["fix"]["href"] == "/settings/setup"


async def test_training_is_workspace_scoped(authed, tenant):
    await complete(authed)
    await connect_site(authed)
    assert (await training(authed))["status"] == "ready"
    async with session_factory()() as db:
        other = Tenant(name="Other workspace", slug="other-ws", website="https://other.example.com")
        db.add(other)
        await db.commit()
    # a second workspace's data never shows up here: the readiness reads only this tenant's rows
    t = await training(authed)
    assert t["items"][0]["detail"] == ANSWERS["business_name"]


async def test_untrained_local_business_cannot_run_or_start_autopilot(authed):
    await complete(authed, profile=LOCAL_PROFILE)
    await connect_site(authed)
    t = await training(authed)
    assert t["local_business"] and {b["key"] for b in t["blocking"]} == {"service_areas"}
    run = await authed.post(f"{API}/teams/seo/run-full")
    assert run.status_code == 409 and run.json()["error"]["code"] == "training_required"
    assert run.json()["error"]["details"]["blocking"][0]["fix"]["href"] == "/settings/setup"
    ap = await authed.post(f"{API}/teams/seo/autopilot", json={"enabled": True, "mode": "continuous", "every_minutes": 60})
    assert ap.status_code == 409 and ap.json()["error"]["code"] == "training_required"
    # train it: add cities → the same action now works
    await complete(authed, profile=LOCAL_PROFILE, answers={**ANSWERS, "cities": ["Pune"]})
    assert (await training(authed))["status"] == "ready"
    ok = await authed.post(f"{API}/teams/seo/run-full")
    assert ok.status_code == 200 and ok.json()["already_running"] is False


async def test_autopilot_scheduler_skips_untrained_workspaces(authed):
    from autoseo.platform.scheduler import _untrained

    await complete(authed, profile=LOCAL_PROFILE, automation={"autopilot": True, "frequency": "weekly"})
    from tests.api.test_one_time_setup import full_pipeline

    pipe = await full_pipeline()
    async with session_factory()() as db:
        assert await _untrained(db, pipe) is True
        await db.commit()
    await complete(authed, profile=LOCAL_PROFILE, answers={**ANSWERS, "cities": ["Pune"]}, automation={"autopilot": True, "frequency": "weekly"})
    async with session_factory()() as db:
        assert await _untrained(db, pipe) is False


async def test_auto_publish_cannot_be_switched_on_for_an_untrained_local_business(authed):
    body = {"website": SITE, "teams": ["seo"], "crawl_consent": True, "answers": dict(ANSWERS), "profile": LOCAL_PROFILE,
            "automation": {"auto_publish": True}}
    r = await authed.post(f"{API}/onboarding/apply", json=body)
    assert r.status_code == 409 and r.json()["error"]["code"] == "training_required"
    me = (await authed.get(f"{API}/auth/me")).json()["tenant"]
    assert me["onboarding_completed_at"] is None, "nothing was half-saved as complete"
    ok = await authed.post(f"{API}/onboarding/apply", json={**body, "answers": {**ANSWERS, "cities": ["Pune"]}})
    assert ok.status_code == 200
    assert (await training(authed))["publish"]["label"] == "Auto-publish ON (70+ only)"


async def test_publish_threshold_is_configurable_with_a_70_floor(authed):
    await complete(authed)
    r = await authed.put(f"{API}/teams/seo/training/publish-rule", json={"auto_publish_min_score": 40})
    assert r.json() == {"auto_publish_min_score": 70, "floor": 70, "clamped": True}
    r = await authed.put(f"{API}/teams/seo/training/publish-rule", json={"auto_publish_min_score": 85})
    assert r.json()["auto_publish_min_score"] == 85 and not r.json()["clamped"]
    assert (await training(authed))["publish"]["threshold"] == 85
    assert (await authed.put(f"{API}/teams/seo/training/publish-rule", json={"auto_publish_min_score": 101})).status_code == 422


# ---------------------------------------------------------------- the auto-publish rule through the real publisher step
AUTO = {"approve_publish": False}  # auto-publish: no human gate, the quality score decides


async def test_auto_publish_delivers_70_plus_and_holds_lower_or_missing_scores(authed, tenant):
    conn = await webhook_to_live(authed)
    good = await content_row(tenant, title="Strong guide", slug="strong-guide", quality={"score": 70, "flags": [], "checks": []})
    weak = await content_row(tenant, title="Weak guide", slug="weak-guide", quality={"score": 69, "flags": ["banned_phrases"], "checks": [
        {"key": "banned_phrases", "label": "No banned or salesy phrases", "ok": False, "penalty": 20, "detail": "banned: best ever", "fix": "Rewrite them."}]})
    unscored = await content_row(tenant, title="Unscored guide", slug="unscored-guide")
    items = [FlowItem(title="Strong guide", content_id=good), FlowItem(title="Weak guide", content_id=weak), FlowItem(title="Unscored guide", content_id=unscored)]
    for it, cid in zip(items, (good, weak, unscored), strict=True):
        async with session_factory()() as db:
            row = await db.get(ContentItem, __import__("uuid").UUID(cid))
            it.data["quality"] = dict(row.quality or {}) if row.quality else {}
    before = len(HOOK_INBOX)
    async with agent_call(tenant, "publish_dispatch", config={"connections": [conn], **AUTO}, persist=True) as call:
        out = await run_agent(call, items)
    sent = [json.loads(m.content)["content"]["title"] for m in HOOK_INBOX[before:]]
    assert sent == ["Strong guide"], "only the 70+ item is delivered"
    assert "held_for_quality" in out[1].flags and "held_for_quality" in out[2].flags and "held_for_quality" not in out[0].flags
    async with session_factory()() as db:
        weak_row = await db.get(ContentItem, __import__("uuid").UUID(weak))
        unscored_row = await db.get(ContentItem, __import__("uuid").UUID(unscored))
    hold = weak_row.quality["publish_hold"]
    assert hold["score"] == 69 and hold["threshold"] == 70 and hold["failed_checks"] == ["banned_phrases"] and "69" in hold["reason"] and hold["fixes"]
    assert unscored_row.quality["publish_hold"]["code"] == "no_score"
    assert any("held for review" in n for n in call.notes)


async def test_a_person_approving_a_held_item_releases_it(authed, tenant):
    conn = await webhook_to_live(authed)
    cid = await content_row(tenant, title="Needs a human", slug="needs-a-human", quality={"score": 30, "flags": ["too_short"]})
    first = FlowItem(title="Needs a human", content_id=cid, data={"quality": {"score": 30, "flags": ["too_short"]}})
    async with agent_call(tenant, "publish_dispatch", config={"connections": [conn], **AUTO}, persist=True) as call:
        await run_agent(call, [first])
    r = await authed.post(f"{API}/content/{cid}/approve")
    assert r.status_code == 200
    q = (await authed.get(f"{API}/content/{cid}/quality")).json()
    assert q["reviewed"] and q["hold"] is None and q["score"] == 30 and q["would_auto_publish"] is False
    before = len(HOOK_INBOX)
    again = FlowItem(title="Needs a human", content_id=cid, data={"quality": {"score": 30}})
    async with agent_call(tenant, "publish_dispatch", config={"connections": [conn], **AUTO}, persist=True) as call:
        await run_agent(call, [again])
    assert len(HOOK_INBOX) == before + 1, "a human review is the review: the item is delivered"


async def test_quality_breakdown_endpoint_and_changes_feed_show_the_exact_reason(authed, tenant):
    await complete(authed)
    cid = await content_row(tenant, title="Held guide", slug="held-guide", status="approved", quality={
        "score": 55, "flags": ["too_short"], "checks": [{"key": "too_short", "label": "Long enough to be useful", "ok": False, "penalty": 20,
                                                          "detail": "120 words (< 600)", "fix": "Add sections."},
                                                         {"key": "duplicate", "label": "Not a copy of recent content", "ok": True, "penalty": 0, "detail": "Passed", "fix": None}],
        "publish_hold": {"code": "below_threshold", "reason": "Quality score 55 is below the auto-publish threshold 70. Failed checks: Long enough to be useful.",
                         "score": 55, "threshold": 70, "fixes": ["Add sections."], "failed_checks": ["too_short"], "at": "2026-01-01T00:00:00+00:00"}})
    q = (await authed.get(f"{API}/content/{cid}/quality")).json()
    assert q["score"] == 55 and q["threshold"] == 70 and not q["would_auto_publish"]
    assert [c["ok"] for c in q["checks"]] == [False, True] and q["fixes"] == ["Add sections."] and "55" in q["reason"]
    feed = (await authed.get(f"{API}/teams/seo/changes")).json()
    art = next(i for i in feed["items"] if i.get("content_id") == cid)
    assert art["state"] == "held" and "55" in art["reason"] and "Add sections." in art["reason"]
    assert art["detail"]["hold"]["threshold"] == 70 and art["detail"]["quality_checks"][0]["key"] == "too_short"


async def test_quality_endpoint_never_leaks_another_workspace(authed, tenant):
    async with session_factory()() as db:
        other = Tenant(name="Other", slug="other-two", website="https://o.example.com")
        db.add(other)
        await db.flush()
        row = ContentItem(tenant_id=other.id, title="Secret", slug="secret", status="draft", variants=[])
        db.add(row)
        await db.commit()
        foreign = str(row.id)
    assert (await authed.get(f"{API}/content/{foreign}/quality")).status_code == 404


async def test_review_step_previews_unsaved_answers_without_saving_anything(authed):
    body = {"website": SITE, "crawl_consent": True, "answers": {"business_name": "Facts College", "primary_keywords": ["btech colleges pune"]},
            "automation": {"auto_publish": True}}
    r = await authed.post(f"{API}/onboarding/review", json=body)
    assert r.status_code == 200, r.text
    out = r.json()
    assert out["publish"]["label"] == "Auto-publish ON (70+ only)" and {b["key"] for b in out["blocking"]} == {"publish_connection"}
    assert next(i for i in out["items"] if i["key"] == "crawl_consent")["ok"] and out["advice"]
    me = (await authed.get(f"{API}/auth/me")).json()["tenant"]
    assert me["onboarding_completed_at"] is None and me["crawl_consent_at"] is None and me["website"] != SITE, "a preview saves nothing"


async def test_edit_setup_keeps_a_custom_threshold(authed):
    await complete(authed, automation={"autopilot": False, "auto_publish": False})
    await authed.put(f"{API}/teams/seo/training/publish-rule", json={"auto_publish_min_score": 88})
    await complete(authed, automation={"autopilot": False, "auto_publish": False})  # the wizard never sends the threshold
    assert (await training(authed))["publish"]["threshold"] == 88
