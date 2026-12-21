"""Onboarding per project (workspace): every workspace has its own configuration and files, members who may not
manage agents can read the saved configuration but never change it, and the business-type choices follow the form."""

from __future__ import annotations

import base64

import httpx

from autoseo.core import db as dbmod
from autoseo.core.security import CSRF_COOKIE, hash_password
from autoseo.models import Tenant, User
from tests.conftest import login

API = "/api/v1"
PNG = base64.b64encode(
    bytes.fromhex("89504e470d0a1a0a0000000d4948445200000001000000010806000000" "1f15c4890000000d49444154789c6360f8cfc0f00f0003030100e9f9ab9b0000000049454e44ae426082")
).decode()


async def _second_workspace() -> None:
    async with dbmod.session_factory()() as db:
        t = Tenant(slug="beta", name="Beta", domain="beta.example.com", timezone="UTC", plan="enterprise", settings={})
        db.add(t)
        await db.flush()
        db.add(User(tenant_id=t.id, email="owner@beta.example", name="Beta Owner", role="owner", password_hash=hash_password("correct-horse-battery")))
        await db.commit()


async def test_each_workspace_has_its_own_onboarding_and_files(authed):
    body = {"website": "https://acme.example.com", "answers": {"business_name": "Acme", "primary_keywords": ["acme tools"]}, "rooms": ["seo"], "step": 2}
    assert (await authed.post(f"{API}/onboarding/draft", json=body)).status_code == 200
    up = await authed.post(f"{API}/onboarding/assets", json={"kind": "image_template", "filename": "banner.png", "content_type": "image/png", "data_base64": PNG})
    assert up.status_code == 200, up.text
    assert (await authed.get(f"{API}/onboarding/catalog")).json()["draft"]["answers"]["business_name"] == "Acme"

    await _second_workspace()
    from autoseo.main import app

    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://testserver") as other:
        await login(other, "owner@beta.example")
        cat = (await other.get(f"{API}/onboarding/catalog")).json()
        assert cat["draft"] is None and cat["onboarding"] is None and cat["answers"] == {}
        assert (await other.get(f"{API}/onboarding/assets")).json()["items"] == []
        # the other project's owner cannot touch the first project's file
        first = (await authed.get(f"{API}/onboarding/assets")).json()["items"][0]["id"]
        assert (await other.delete(f"{API}/onboarding/assets/{first}")).status_code in (403, 404)
    assert len((await authed.get(f"{API}/onboarding/assets")).json()["items"]) == 1


async def test_member_without_manage_permission_can_read_but_not_change(authed, client):
    await authed.post(f"{API}/onboarding/draft", json={"website": "https://acme.example.com", "answers": {"business_name": "Acme"}, "rooms": ["seo"], "step": 1})
    client.cookies.clear()
    client.headers.pop("X-CSRF-Token", None)
    await login(client, "reviewer@acme.example")
    assert (await client.get(f"{API}/onboarding/catalog")).status_code == 200
    assert (await client.get(f"{API}/onboarding/assets")).status_code == 200
    for method, path, payload in (
        ("post", "/onboarding/draft", {"website": "https://x.example.com", "answers": {"business_name": "Hacked"}, "rooms": ["seo"], "step": 0}),
        ("post", "/onboarding/apply", {"website": "https://x.example.com", "teams": ["seo"], "answers": {"business_name": "Hacked"}}),
        ("post", "/onboarding/assets", {"kind": "image_template", "filename": "x.png", "content_type": "image/png", "data_base64": PNG}),
    ):
        r = await getattr(client, method)(f"{API}{path}", json=payload)
        assert r.status_code == 403, f"{path}: {r.status_code} {r.text}"
    # nothing was overwritten
    assert (await authed.get(f"{API}/onboarding/catalog")).json()["draft"]["answers"]["business_name"] == "Acme"


async def test_file_limit_is_fifteen_per_section(authed):
    mx = (await authed.get(f"{API}/onboarding/assets")).json()["max_per_kind"]
    assert mx == 15
    for i in range(mx):
        r = await authed.post(f"{API}/onboarding/assets", json={"kind": "image_template", "filename": f"img-{i}.png", "content_type": "image/png", "data_base64": PNG})
        assert r.status_code == 200, r.text
    over = await authed.post(f"{API}/onboarding/assets", json={"kind": "image_template", "filename": "one-too-many.png", "content_type": "image/png", "data_base64": PNG})
    assert over.status_code >= 400


async def test_business_type_both_and_countries_are_kept(authed):
    r = await authed.post(f"{API}/onboarding/draft", json={"website": "https://acme.example.com", "rooms": ["seo"], "step": 1,
                                                          "answers": {"business_type": "Both", "countries": ["India"], "industries": ["Technology", "Healthcare"]}})
    assert r.status_code == 200, r.text
    ans = (await authed.get(f"{API}/onboarding/catalog")).json()["draft"]["answers"]
    assert ans["business_type"] == "Both" and ans["countries"] == ["India"] and ans["industries"] == ["Technology", "Healthcare"]
