"""Admin console, operator side: add a customer, give access for an offline payment, extend it, reset a password,
remove users, the payment ledger and the guards (nobody locks every admin out; only platform admins may use it)."""

from __future__ import annotations

from datetime import datetime, timedelta

import httpx
import pytest
from sqlalchemy import select

from autoseo.core.db import session_factory
from autoseo.models import Membership, Payment, Tenant, User
from tests.conftest import ADMIN_PASSWORD, login

API = "/api/v1"


@pytest.fixture
async def admin(authed):
    async with session_factory()() as db:
        for u in (await db.execute(select(User).where(User.email == "owner@acme.example"))).scalars():
            u.is_platform_admin = True
        await db.commit()
    return authed


async def _fresh_client() -> httpx.AsyncClient:
    from autoseo.main import app

    return httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://testserver")


def _dt(s: str) -> datetime:
    return datetime.fromisoformat(s)


async def test_only_platform_admins_can_use_the_console(authed, client):
    # the owner of a workspace is not a platform admin
    for method, path, body in (("post", "/admin/users", {"email": "x@example.com", "name": "X", "company": "X Co"}),
                               ("post", "/admin/payments", {"slug": "acme", "plan": "pro", "months": 1, "amount_inr": 100}),
                               ("get", "/admin/payments", None)):
        r = await (getattr(authed, method)(f"{API}{path}", json=body) if body else getattr(authed, method)(f"{API}{path}"))
        assert r.status_code == 403, f"{path}: {r.status_code}"


async def test_add_customer_with_cash_payment_gives_access_and_a_one_time_password(admin):
    r = await admin.post(f"{API}/admin/users", json={"email": "Asha@Clinic.example", "name": "Asha Patil", "company": "Asha Dental Clinic",
                                                      "website": "https://ashadental.example", "plan": "pro", "months": 3, "amount_inr": 14997,
                                                      "method": "cash", "reference": "receipt 41"})
    assert r.status_code == 201, r.text
    out = r.json()
    assert out["workspace"]["name"] == "Asha Dental Clinic" and out["password"] and len(out["password"]) >= 10
    sub = out["subscription"]
    assert sub["plan"] == "pro" and sub["source"] == "cash" and sub["owner"]["email"] == "asha@clinic.example"
    months = (_dt(sub["expires_at"]) - datetime.now(_dt(sub["expires_at"]).tzinfo)).days
    assert 88 <= months <= 93, "three months of access"
    assert out["payment"]["amount_inr"] == 14997 and out["payment"]["recorded_by"] == "owner@acme.example"

    # the customer can sign in with the one-time password, owns their workspace and is not an admin
    c = await _fresh_client()
    async with c:
        await login(c, "asha@clinic.example", out["password"])
        me = (await c.get(f"{API}/auth/me")).json()
        assert me["role"] == "owner" and me["user"]["is_platform_admin"] is False
        assert (await c.get(f"{API}/admin/overview")).status_code == 403


async def test_add_customer_with_own_password_returns_none_and_rejects_duplicates(admin):
    body = {"email": "bob@shop.example", "name": "Bob", "company": "Bob Shop", "password": "my-own-password-1"}
    r = await admin.post(f"{API}/admin/users", json=body)
    assert r.status_code == 201 and r.json()["password"] is None and r.json()["subscription"]["plan"] == "free"
    assert (await admin.post(f"{API}/admin/users", json=body)).status_code == 409
    assert (await admin.post(f"{API}/admin/users", json={"email": "c@shop.example", "name": "C"})).status_code == 422  # needs company or workspace
    assert (await admin.post(f"{API}/admin/users", json={"email": "d@shop.example", "name": "D", "company": "D", "password": "short"})).status_code == 422


async def test_add_member_to_an_existing_workspace_with_a_role(admin):
    r = await admin.post(f"{API}/admin/users", json={"email": "view@acme.example", "name": "Viewer", "workspace_slug": "acme", "role": "viewer"})
    assert r.status_code == 201, r.text
    async with session_factory()() as db:
        u = (await db.execute(select(User).where(User.email == "view@acme.example"))).scalar_one()
        m = (await db.execute(select(Membership).where(Membership.user_id == u.id))).scalar_one()
        assert m.role == "viewer" and u.tenant.slug == "acme"


async def test_recording_payments_extends_from_the_end_of_paid_access_and_fills_the_ledger(admin):
    first = (await admin.post(f"{API}/admin/payments", json={"slug": "acme", "plan": "starter", "months": 1, "amount_inr": 1999, "method": "upi", "reference": "UPI 123"})).json()
    end1 = _dt(first["subscription"]["expires_at"])
    assert first["subscription"]["plan"] == "starter" and first["payment"]["method"] == "upi"
    second = (await admin.post(f"{API}/admin/payments", json={"slug": "acme", "plan": "starter", "months": 2, "amount_inr": 3998, "method": "cash"})).json()
    end2 = _dt(second["subscription"]["expires_at"])
    assert 58 <= (end2 - end1).days <= 62, "paying early adds two months after the first period instead of losing days"
    ledger = (await admin.get(f"{API}/admin/payments")).json()
    assert ledger["total"] == 2 and ledger["totals"]["all_time_inr"] == 5997 and ledger["totals"]["this_month_inr"] == 5997
    assert ledger["totals"]["by_method"] == {"upi": 1999, "cash": 3998}
    assert (await admin.get(f"{API}/admin/payments?slug=nothing")).json()["total"] == 0
    assert (await admin.get(f"{API}/admin/overview")).json()["totals"]["cash_collected_inr"] == 5997


async def test_zero_amount_is_a_free_grant_without_a_ledger_row(admin):
    r = await admin.post(f"{API}/admin/payments", json={"slug": "acme", "plan": "pro", "months": 6, "amount_inr": 0, "note": "my friend"})
    assert r.status_code == 201 and r.json()["payment"] is None and r.json()["subscription"]["source"] == "complimentary"
    assert (await admin.get(f"{API}/admin/payments")).json()["total"] == 0


async def test_payment_validation(admin):
    assert (await admin.post(f"{API}/admin/payments", json={"slug": "acme", "plan": "free", "months": 1, "amount_inr": 5})).status_code == 422
    assert (await admin.post(f"{API}/admin/payments", json={"slug": "acme", "plan": "pro", "months": 0, "amount_inr": 5})).status_code == 422
    assert (await admin.post(f"{API}/admin/payments", json={"slug": "acme", "plan": "pro", "months": 1, "amount_inr": -5})).status_code == 422
    assert (await admin.post(f"{API}/admin/payments", json={"slug": "no-such", "plan": "pro", "months": 1, "amount_inr": 5})).status_code == 404


async def test_reset_password_signs_the_user_out_and_the_new_password_works(admin):
    made = (await admin.post(f"{API}/admin/users", json={"email": "eve@shop.example", "name": "Eve", "company": "Eve Shop", "password": "first-password-1"})).json()
    uid = made["user"]["id"]
    c = await _fresh_client()
    async with c:
        await login(c, "eve@shop.example", "first-password-1")
        assert (await c.get(f"{API}/auth/me")).status_code == 200
        r = await admin.post(f"{API}/admin/users/{uid}/reset-password", json={})
        assert r.status_code == 200 and r.json()["password"] and r.json()["password"] != "first-password-1"
        assert (await c.get(f"{API}/auth/me")).status_code == 401, "old session is gone"
        assert (await c.post(f"{API}/auth/login", json={"email": "eve@shop.example", "password": "first-password-1"})).status_code == 401
        await login(c, "eve@shop.example", r.json()["password"])


async def test_delete_user_and_optionally_their_workspace_but_keep_the_payment(admin):
    made = (await admin.post(f"{API}/admin/users", json={"email": "zed@shop.example", "name": "Zed", "company": "Zed Shop", "plan": "starter",
                                                          "months": 1, "amount_inr": 1999})).json()
    uid, slug = made["user"]["id"], made["workspace"]["slug"]
    # a second person in the same workspace: the workspace cannot go with the first user
    await admin.post(f"{API}/admin/users", json={"email": "zed2@shop.example", "name": "Zed 2", "workspace_slug": slug, "role": "viewer"})
    assert (await admin.delete(f"{API}/admin/users/{uid}?delete_workspace=true")).status_code == 409
    # removing only the account keeps the workspace
    assert (await admin.delete(f"{API}/admin/users/{uid}")).json() == {"ok": True, "workspace_deleted": False}
    async with session_factory()() as db:
        assert (await db.execute(select(Tenant).where(Tenant.slug == slug))).scalar_one_or_none() is not None
        assert (await db.execute(select(User).where(User.email == "zed@shop.example"))).scalar_one_or_none() is None
    # a lone customer's workspace can be removed with them
    solo = (await admin.post(f"{API}/admin/users", json={"email": "solo@shop.example", "name": "Solo", "company": "Solo Shop"})).json()
    r = await admin.delete(f"{API}/admin/users/{solo['user']['id']}?delete_workspace=true")
    assert r.json() == {"ok": True, "workspace_deleted": True}
    async with session_factory()() as db:
        assert (await db.execute(select(Tenant).where(Tenant.slug == solo["workspace"]["slug"]))).scalar_one_or_none() is None
        assert (await db.execute(select(Payment))).scalars().first() is not None, "the ledger keeps the payment"
    assert (await admin.delete(f"{API}/admin/users/{uid}")).status_code == 404


async def test_nobody_can_lock_every_admin_out(admin):
    me = (await admin.get(f"{API}/auth/me")).json()["user"]["id"]
    assert (await admin.delete(f"{API}/admin/users/{me}")).status_code == 400
    assert (await admin.patch(f"{API}/admin/users/{me}", json={"active": False})).status_code == 400
    assert (await admin.patch(f"{API}/admin/users/{me}", json={"is_platform_admin": False})).status_code == 400
    # promote the reviewer: now there are two, and the second can be removed again
    async with session_factory()() as db:
        rid = str((await db.execute(select(User.id).where(User.email == "reviewer@acme.example"))).scalar_one())
    assert (await admin.patch(f"{API}/admin/users/{rid}", json={"is_platform_admin": True})).json()["is_platform_admin"] is True
    assert (await admin.patch(f"{API}/admin/users/{rid}", json={"is_platform_admin": False})).json()["is_platform_admin"] is False


async def test_cli_promote_and_create_admin_platform_flag(tenant):
    from autoseo.cli import create_user, promote_user

    async with session_factory()() as db:
        t = (await db.execute(select(Tenant).where(Tenant.slug == "acme"))).scalar_one()
    assert await promote_user("nobody@example.com") == "not found"
    assert await promote_user("reviewer@acme.example", "a-new-long-password") == "promoted"
    async with session_factory()() as db:
        u = (await db.execute(select(User).where(User.email == "reviewer@acme.example"))).scalar_one()
        assert u.is_platform_admin is True and u.active
    assert await create_user(t, "boss@example.com", "long-enough-password", role="owner") == "created"
    assert await promote_user("boss@example.com") == "promoted"
    from autoseo.main import app

    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://testserver") as c:
        await login(c, "reviewer@acme.example", "a-new-long-password")
        assert (await c.get(f"{API}/admin/overview")).status_code == 200


async def test_expired_paid_access_falls_back_to_free(admin):
    await admin.post(f"{API}/admin/payments", json={"slug": "acme", "plan": "pro", "months": 1, "amount_inr": 4999})
    async with session_factory()() as db:
        t = (await db.execute(select(Tenant).where(Tenant.slug == "acme"))).scalar_one()
        sub = dict(t.settings["subscription"])
        sub["expires_at"] = (datetime.now().astimezone() - timedelta(days=1)).isoformat()
        t.settings = {**t.settings, "subscription": sub}
        await db.commit()
    rows = (await admin.get(f"{API}/admin/subscriptions")).json()["items"]
    assert [r["plan"] for r in rows if r["slug"] == "acme"] == ["free"]
