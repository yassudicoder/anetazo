"""Platform-admin console: signup/usage stats, the user directory and manual subscription management.

There is no payment gateway. The operator grants a plan by hand: complimentary (free access), cash (paid offline),
or paid (any other manual payment), optionally until an expiry date. The terms live in `tenant.settings["subscription"]`;
`tenant.plan` stays the single source of truth for limits. Expired grants fall back to Free (worker tick + lazily here)."""

from __future__ import annotations

import re
import secrets
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any, Literal

from dateutil.relativedelta import relativedelta
from fastapi import APIRouter, Depends
from pydantic import EmailStr, Field
from sqlalchemy import delete, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from autoseo.core.audit import audit
from autoseo.core.db import utcnow
from autoseo.core.deps import Principal, get_db, platform_admin
from autoseo.core.errors import ApiError, not_found
from autoseo.core.security import hash_password
from autoseo.models import Agent, Membership, Payment, PipelineRun, Session, Tenant, User
from autoseo.services.slug import slugify
from autoseo.platform.plans import OVERRIDABLE, PLANS, UNLIMITED, limits_of
from autoseo.api.accounts import Body

router = APIRouter(prefix="/admin", tags=["admin"])

SOURCES = ("free", "complimentary", "cash", "paid")


def subscription_of(t: Tenant) -> dict[str, Any]:
    sub = dict((t.settings or {}).get("subscription") or {})
    sub.setdefault("source", "free" if (t.plan or "free") == "free" else "complimentary")
    sub.setdefault("expires_at", None)
    sub.setdefault("amount_inr", None)
    sub.setdefault("note", "")
    sub.setdefault("full_access", False)
    sub.setdefault("limits", {})
    return sub


def _expired(t: Tenant) -> bool:
    sub = subscription_of(t)
    exp = sub.get("expires_at")
    if not exp or ((t.plan or "free") == "free" and not sub.get("full_access")):
        return False
    try:
        return datetime.fromisoformat(exp) <= utcnow()
    except (ValueError, TypeError):
        return False


async def expire_subscriptions(db: AsyncSession) -> int:
    """Move workspaces whose manual grant has ended back to Free. Caller commits."""
    n = 0
    for t in (await db.execute(select(Tenant))).scalars():
        if _expired(t):
            sub = subscription_of(t)
            t.settings = {**(t.settings or {}), "subscription": {**sub, "source": "free", "expires_at": None, "full_access": False, "limits": {},
                                                                 "note": f"Expired {sub.get('expires_at')} (was {t.plan}). {sub.get('note') or ''}".strip()}}
            audit(db, tenant_id=t.id, actor_type="system", actor_id=None, action="subscription.expired", entity="tenant",
                  entity_id=t.id, detail={"was": t.plan})
            t.plan = "free"
            n += 1
    return n


def _iso(d: datetime | None) -> str | None:
    return d.isoformat() if d else None


@router.get("/overview")
async def admin_overview(_: Principal = Depends(platform_admin), db: AsyncSession = Depends(get_db)):
    if await expire_subscriptions(db):
        await db.commit()
    now = utcnow()
    async def scalar(stmt) -> int:
        return int((await db.execute(stmt)).scalar_one() or 0)

    users = await scalar(select(func.count()).select_from(User))
    day = now - timedelta(days=1)
    week = now - timedelta(days=7)
    month = now - timedelta(days=30)
    new_7d = await scalar(select(func.count()).select_from(User).where(User.created_at >= week))
    new_30d = await scalar(select(func.count()).select_from(User).where(User.created_at >= month))
    active_24h = await scalar(select(func.count()).select_from(User).where(User.last_login_at >= day))
    active_7d = await scalar(select(func.count()).select_from(User).where(User.last_login_at >= week))
    never = await scalar(select(func.count()).select_from(User).where(User.last_login_at.is_(None)))
    tenants = list((await db.execute(select(Tenant).order_by(Tenant.created_at))).scalars())

    by_plan: dict[str, int] = {k: 0 for k in PLANS}
    by_source: dict[str, int] = {k: 0 for k in SOURCES}
    ledger_tenants = {tid for tid in (await db.execute(select(Payment.tenant_id).distinct())).scalars() if tid}
    cash_inr = await scalar(select(func.coalesce(func.sum(Payment.amount_inr), 0)))
    expiring = []
    for t in tenants:
        by_plan[t.plan if t.plan in by_plan else "free"] += 1
        sub = subscription_of(t)
        by_source[sub["source"] if sub["source"] in by_source else "free"] += 1
        if (t.plan or "free") != "free" and sub["source"] in ("cash", "paid") and t.id not in ledger_tenants:
            cash_inr += int(sub.get("amount_inr") or 0)  # grants made before the payment ledger existed
        exp = sub.get("expires_at")
        if exp and (t.plan or "free") != "free":
            try:
                if datetime.fromisoformat(exp) <= now + timedelta(days=14):
                    expiring.append({"slug": t.slug, "name": t.name, "plan": t.plan, "expires_at": exp})
            except ValueError:
                pass

    start = (now - timedelta(days=29)).replace(hour=0, minute=0, second=0, microsecond=0)
    signups = {(start + timedelta(days=i)).date().isoformat(): 0 for i in range(30)}
    logins = {k: set() for k in signups}
    for created in (await db.execute(select(User.created_at).where(User.created_at >= start))).scalars():
        signups[created.date().isoformat()] = signups.get(created.date().isoformat(), 0) + 1
    for uid, created in (await db.execute(select(Session.user_id, Session.created_at).where(Session.created_at >= start))).all():
        k = created.date().isoformat()
        if k in logins:
            logins[k].add(uid)

    runs_24h = await scalar(select(func.count()).select_from(PipelineRun).where(PipelineRun.created_at >= day))
    agents = await scalar(select(func.count()).select_from(Agent))
    recent = (await db.execute(select(User).order_by(User.created_at.desc()).limit(8))).scalars()
    return {
        "totals": {"users": users, "workspaces": len(tenants), "agents": agents, "runs_24h": runs_24h,
                   "new_users_7d": new_7d, "new_users_30d": new_30d, "active_24h": active_24h, "active_7d": active_7d,
                   "never_signed_in": never, "paying": sum(v for k, v in by_source.items() if k in ("cash", "paid")),
                   "complimentary": by_source["complimentary"], "cash_collected_inr": cash_inr},
        "by_plan": [{"plan": k, "name": PLANS[k]["name"], "count": v} for k, v in by_plan.items()],
        "by_source": by_source,
        "signups_by_day": [{"day": d, "signups": signups[d], "active": len(logins[d])} for d in signups],
        "expiring": expiring,
        "recent_users": [{"id": str(u.id), "email": u.email, "name": u.name, "created_at": _iso(u.created_at)} for u in recent],
    }


@router.get("/users")
async def admin_users(q: str = "", page: int = 1, page_size: int = 25, _: Principal = Depends(platform_admin),
                      db: AsyncSession = Depends(get_db)):
    page, page_size = max(1, page), min(max(1, page_size), 100)
    stmt = select(User)
    if q.strip():
        like = f"%{q.strip().lower()}%"
        stmt = stmt.where(or_(func.lower(User.email).like(like), func.lower(func.coalesce(User.name, "")).like(like)))
    total = int((await db.execute(select(func.count()).select_from(stmt.subquery()))).scalar_one())
    users = list((await db.execute(stmt.order_by(User.created_at.desc()).offset((page - 1) * page_size).limit(page_size))).scalars())
    ids = [u.id for u in users]
    runs = dict((await db.execute(
        select(User.id, func.count(PipelineRun.id)).join(PipelineRun, PipelineRun.tenant_id == User.tenant_id)
        .where(User.id.in_(ids)).group_by(User.id))).all()) if ids else {}
    ws_count = dict((await db.execute(select(Membership.user_id, func.count()).where(Membership.user_id.in_(ids), Membership.status == "active")
                                      .group_by(Membership.user_id))).all()) if ids else {}
    items = []
    for u in users:
        t = u.tenant
        items.append({"id": str(u.id), "email": u.email, "name": u.name, "role": u.role, "active": u.active,
                      "is_platform_admin": u.is_platform_admin, "created_at": _iso(u.created_at), "last_login_at": _iso(u.last_login_at),
                      "workspace": {"slug": t.slug, "name": t.name, "plan": t.plan or "free"},
                      "workspaces": int(ws_count.get(u.id, 0)), "runs": int(runs.get(u.id, 0))})
    return {"items": items, "total": total, "page": page, "page_size": page_size}


class UserPatch(Body):
    active: bool | None = None
    is_platform_admin: bool | None = None


@router.patch("/users/{user_id}")
async def admin_patch_user(user_id: str, body: UserPatch, principal: Principal = Depends(platform_admin), db: AsyncSession = Depends(get_db)):
    import uuid

    try:
        uid = uuid.UUID(user_id)
    except ValueError as exc:
        raise not_found("user") from exc
    u = (await db.execute(select(User).where(User.id == uid))).scalar_one_or_none()
    if u is None:
        raise not_found("user")
    if body.active is not None:
        if u.id == principal.user.id and not body.active:
            raise ApiError(400, "cannot_disable_self", "You can't disable your own account")
        if not body.active and u.is_platform_admin and await _other_platform_admins(db, u.id) == 0:
            raise ApiError(400, "last_platform_admin", "There must always be at least one active platform admin")
        u.active = body.active
        if not body.active:
            from sqlalchemy import delete

            await db.execute(delete(Session).where(Session.user_id == u.id))  # sign them out everywhere
        audit(db, tenant_id=u.tenant_id, actor_type="user", actor_id=principal.user.id, action="user.disabled" if not u.active else "user.enabled",
              entity="user", entity_id=u.id, detail={"email": u.email})
    if body.is_platform_admin is not None and body.is_platform_admin != u.is_platform_admin:
        if not body.is_platform_admin:
            if u.id == principal.user.id:
                raise ApiError(400, "cannot_demote_self", "You can't remove your own admin access")
            if await _other_platform_admins(db, u.id) == 0:
                raise ApiError(400, "last_platform_admin", "There must always be at least one active platform admin")
        u.is_platform_admin = body.is_platform_admin
        audit(db, tenant_id=principal.user.tenant_id, actor_type="user", actor_id=principal.user.id,
              action="user.admin_granted" if u.is_platform_admin else "user.admin_revoked", entity="user", entity_id=u.id, detail={"email": u.email})
    await db.commit()
    return {"id": str(u.id), "active": u.active, "is_platform_admin": u.is_platform_admin}


def _sub_row(t: Tenant, owner: User | None, runs_24h: int, members: int) -> dict[str, Any]:
    sub = subscription_of(t)
    return {"slug": t.slug, "name": t.name, "status": t.status or "active", "plan": t.plan or "free", "source": sub["source"],
            "expires_at": sub["expires_at"], "amount_inr": sub["amount_inr"], "note": sub["note"],
            "full_access": bool(sub.get("full_access")), "limit_overrides": dict(sub.get("limits") or {}), "limits": limits_of(t),
            "updated_at": sub.get("updated_at"), "created_at": _iso(t.created_at),
            "owner": {"email": owner.email, "name": owner.name} if owner else None, "members": members, "runs_24h": runs_24h}


@router.get("/subscriptions")
async def admin_subscriptions(_: Principal = Depends(platform_admin), db: AsyncSession = Depends(get_db)):
    if await expire_subscriptions(db):
        await db.commit()
    tenants = list((await db.execute(select(Tenant).order_by(Tenant.created_at.desc()))).scalars())
    owners: dict[Any, User] = {}
    for u in (await db.execute(select(User).order_by(User.created_at.desc()))).scalars():
        if u.role == "owner":
            owners[u.tenant_id] = u
    members = dict((await db.execute(select(Membership.tenant_id, func.count()).where(Membership.status == "active").group_by(Membership.tenant_id))).all())
    runs = dict((await db.execute(select(PipelineRun.tenant_id, func.count()).where(PipelineRun.created_at >= utcnow() - timedelta(days=1))
                                  .group_by(PipelineRun.tenant_id))).all())
    plans = [{"key": k, "name": p["name"], "price_inr_month": p["price_inr_month"], "limits": p["limits"]} for k, p in PLANS.items()]
    return {"plans": plans, "items": [_sub_row(t, owners.get(t.id), int(runs.get(t.id, 0)), int(members.get(t.id, 0))) for t in tenants]}


class SubscriptionIn(Body):
    plan: Literal["free", "starter", "pro", "business", "enterprise"]
    source: Literal["free", "complimentary", "cash", "paid"] = "complimentary"
    expires_at: datetime | None = None
    amount_inr: int | None = Field(default=None, ge=0, le=100_000_000)
    note: str = Field(default="", max_length=500)
    # Everything unlimited, every agent available (no plan limit applies).
    full_access: bool = False
    # Per-workspace limits on top of the plan: agents, concurrent_runs, runs_per_day, records, members,
    # api_calls_per_day. -1 = unlimited; a missing / null key = the plan's value.
    limits: dict[str, int | None] = Field(default_factory=dict)


@router.put("/subscriptions/{slug}")
async def admin_set_subscription(slug: str, body: SubscriptionIn, principal: Principal = Depends(platform_admin),
                                 db: AsyncSession = Depends(get_db)):
    t = (await db.execute(select(Tenant).where(Tenant.slug == slug))).scalar_one_or_none()
    if t is None:
        raise not_found("workspace")
    granted = body.plan != "free" or body.full_access
    source = "free" if not granted else (body.source if body.source != "free" else "complimentary")
    exp = body.expires_at if granted else None
    if exp is not None:
        exp = exp.replace(tzinfo=UTC) if exp.tzinfo is None else exp.astimezone(UTC)
        if exp <= utcnow():
            raise ApiError(400, "expiry_in_past", "The expiry date must be in the future")
    bad = [k for k in body.limits if k not in OVERRIDABLE]
    if bad:
        raise ApiError(422, "unknown_limit", f"Not a limit you can set: {', '.join(bad)}")
    limits = {k: int(v) for k, v in body.limits.items() if v is not None}
    if any(v < UNLIMITED for v in limits.values()):
        raise ApiError(422, "invalid_limit", "A limit is a number of 0 or more, or -1 for unlimited")
    old = t.plan
    t.plan = body.plan
    t.settings = {**(t.settings or {}), "subscription": {
        "source": source, "expires_at": _iso(exp), "amount_inr": body.amount_inr if source in ("cash", "paid") else None,
        "note": body.note.strip(), "updated_at": utcnow().isoformat(), "updated_by": principal.user.email,
        "full_access": body.full_access, "limits": limits}}
    audit(db, tenant_id=t.id, actor_type="user", actor_id=principal.user.id, action="subscription.updated", entity="tenant", entity_id=t.id,
          detail={"plan": body.plan, "was": old, "source": source, "expires_at": _iso(exp), "amount_inr": body.amount_inr,
                  "full_access": body.full_access, "limits": limits})
    await db.commit()
    owner = (await db.execute(select(User).where(User.tenant_id == t.id, User.role == "owner").order_by(User.created_at).limit(1))).scalar_one_or_none()
    return _sub_row(t, owner, 0, 0)


# ---------------------------------------------------------------- helpers shared by the new endpoints
async def _other_platform_admins(db: AsyncSession, user_id: uuid.UUID) -> int:
    """Active platform admins other than this user."""
    return int((await db.execute(select(func.count()).select_from(User).where(
        User.is_platform_admin.is_(True), User.active.is_(True), User.id != user_id))).scalar_one())


def _temp_password() -> str:
    return secrets.token_urlsafe(12)  # 16 characters, above the 10-character minimum


async def _owner_of(db: AsyncSession, t: Tenant) -> User | None:
    return (await db.execute(select(User).where(User.tenant_id == t.id, User.role == "owner").order_by(User.created_at).limit(1))).scalar_one_or_none()


async def _row(db: AsyncSession, t: Tenant) -> dict[str, Any]:
    members = int((await db.execute(select(func.count()).select_from(Membership).where(Membership.tenant_id == t.id, Membership.status == "active"))).scalar_one())
    runs = int((await db.execute(select(func.count()).select_from(PipelineRun).where(PipelineRun.tenant_id == t.id,
                                                                                      PipelineRun.created_at >= utcnow() - timedelta(days=1)))).scalar_one())
    return _sub_row(t, await _owner_of(db, t), runs, members)


def _payment_out(p: Payment) -> dict[str, Any]:
    return {"id": str(p.id), "workspace_slug": p.workspace_slug, "workspace_name": p.workspace_name, "owner_email": p.owner_email,
            "amount_inr": p.amount_inr, "method": p.method, "reference": p.reference, "plan": p.plan, "months": p.months,
            "period_start": _iso(p.period_start), "period_end": _iso(p.period_end), "note": p.note, "recorded_by": p.recorded_by,
            "created_at": _iso(p.created_at)}


async def grant_access(db: AsyncSession, t: Tenant, *, plan: str, months: int, amount_inr: int, method: str, reference: str,
                       note: str, by: Principal) -> Payment | None:
    """Give a workspace `months` of a paid plan, counted from today or, if it is still paid up, from the day its
    current access ends (so paying early never loses days). Money received (> 0) is written to the ledger; 0 means a
    free grant (complimentary), which has no ledger row. The caller commits."""
    sub = subscription_of(t)
    now = utcnow()
    start = now
    if (t.plan or "free") != "free" and sub.get("expires_at"):
        try:
            cur = datetime.fromisoformat(sub["expires_at"])
            cur = cur if cur.tzinfo else cur.replace(tzinfo=UTC)
            if cur > now:
                start = cur
        except ValueError:
            pass
    end = start + relativedelta(months=months)
    source = ("cash" if method == "cash" else "paid") if amount_inr > 0 else "complimentary"
    old = t.plan
    t.plan = plan
    t.settings = {**(t.settings or {}), "subscription": {
        **sub, "source": source, "expires_at": _iso(end), "amount_inr": amount_inr if amount_inr > 0 else None,
        "note": note.strip() or sub.get("note", ""), "updated_at": now.isoformat(), "updated_by": by.user.email}}
    pay = None
    if amount_inr > 0:
        owner = await _owner_of(db, t)
        pay = Payment(tenant_id=t.id, workspace_slug=t.slug, workspace_name=t.name, owner_email=owner.email if owner else None,
                      amount_inr=amount_inr, method=method, reference=reference.strip(), plan=plan, months=months, period_start=start,
                      period_end=end, note=note.strip(), recorded_by=by.user.email)
        db.add(pay)
    audit(db, tenant_id=t.id, actor_type="user", actor_id=by.user.id, action="payment.recorded" if pay else "subscription.updated",
          entity="tenant", entity_id=t.id, detail={"plan": plan, "was": old, "months": months, "amount_inr": amount_inr, "method": method,
                                                   "expires_at": _iso(end)})
    return pay


# ---------------------------------------------------------------- payments (offline money received)
class PaymentIn(Body):
    slug: str = Field(min_length=1, max_length=64)
    plan: Literal["starter", "pro", "business", "enterprise"]
    months: int = Field(ge=1, le=60)
    amount_inr: int = Field(ge=0, le=100_000_000)  # 0 = free access, no ledger entry
    method: Literal["cash", "upi", "bank", "card", "other"] = "cash"
    reference: str = Field(default="", max_length=120)
    note: str = Field(default="", max_length=500)


@router.post("/payments", status_code=201)
async def admin_record_payment(body: PaymentIn, principal: Principal = Depends(platform_admin), db: AsyncSession = Depends(get_db)):
    t = (await db.execute(select(Tenant).where(Tenant.slug == body.slug))).scalar_one_or_none()
    if t is None:
        raise not_found("workspace")
    pay = await grant_access(db, t, plan=body.plan, months=body.months, amount_inr=body.amount_inr, method=body.method,
                             reference=body.reference, note=body.note, by=principal)
    await db.commit()
    return {"payment": _payment_out(pay) if pay else None, "subscription": await _row(db, t)}


@router.get("/payments")
async def admin_payments(slug: str = "", page: int = 1, page_size: int = 25, _: Principal = Depends(platform_admin),
                         db: AsyncSession = Depends(get_db)):
    page, page_size = max(1, page), min(max(1, page_size), 100)
    stmt = select(Payment)
    if slug.strip():
        stmt = stmt.where(Payment.workspace_slug == slug.strip())
    total = int((await db.execute(select(func.count()).select_from(stmt.subquery()))).scalar_one())
    rows = list((await db.execute(stmt.order_by(Payment.created_at.desc()).offset((page - 1) * page_size).limit(page_size))).scalars())
    month_start = utcnow().replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    async def total_where(*cond) -> int:
        return int((await db.execute(select(func.coalesce(func.sum(Payment.amount_inr), 0)).where(*cond))).scalar_one() or 0)

    by_method = {m: int(v) for m, v in (await db.execute(select(Payment.method, func.coalesce(func.sum(Payment.amount_inr), 0)).group_by(Payment.method))).all()}
    return {"items": [_payment_out(p) for p in rows], "total": total, "page": page, "page_size": page_size,
            "totals": {"all_time_inr": await total_where(), "this_month_inr": await total_where(Payment.created_at >= month_start),
                       "count": int((await db.execute(select(func.count()).select_from(Payment))).scalar_one()), "by_method": by_method}}


# ---------------------------------------------------------------- add / reset / remove a user
ROLE_CHOICES = Literal["owner", "admin", "developer", "operator", "analyst", "viewer"]
LEGACY_OF = {"owner": "owner", "admin": "editor", "developer": "editor", "operator": "editor", "analyst": "reviewer", "viewer": "reviewer"}


class CustomerIn(Body):
    email: EmailStr
    name: str = Field(min_length=1, max_length=120)
    # Either a new workspace for this customer (company) or an existing one to add them to (workspace_slug).
    company: str | None = Field(default=None, min_length=1, max_length=120)
    workspace_slug: str | None = Field(default=None, max_length=64)
    website: str | None = Field(default=None, max_length=300)
    role: ROLE_CHOICES = "owner"
    # Left empty, a one-time password is generated and returned once.
    password: str | None = Field(default=None, min_length=10, max_length=200)
    # Optional access to give right away (a new workspace starts on Free).
    plan: Literal["free", "starter", "pro", "business", "enterprise"] = "free"
    months: int = Field(default=1, ge=1, le=60)
    amount_inr: int = Field(default=0, ge=0, le=100_000_000)
    method: Literal["cash", "upi", "bank", "card", "other"] = "cash"
    reference: str = Field(default="", max_length=120)
    note: str = Field(default="", max_length=500)


@router.post("/users", status_code=201)
async def admin_add_user(body: CustomerIn, principal: Principal = Depends(platform_admin), db: AsyncSession = Depends(get_db)):
    email = str(body.email).lower()
    if (body.company is None) == (body.workspace_slug is None):
        raise ApiError(422, "workspace_choice", "Give either a company (new workspace) or an existing workspace")
    if (await db.execute(select(User.id).where(func.lower(User.email) == email).limit(1))).scalar_one_or_none():
        raise ApiError(409, "email_taken", "An account with this email already exists")
    if body.workspace_slug:
        t = (await db.execute(select(Tenant).where(Tenant.slug == body.workspace_slug))).scalar_one_or_none()
        if t is None:
            raise not_found("workspace")
        role = body.role
    else:
        base = re.sub(r"-+", "-", slugify(body.company or "", max_words=4)).strip("-")[:36] or "workspace"
        slug, n = base, 2
        while (await db.execute(select(Tenant.id).where(Tenant.slug == slug))).scalar_one_or_none() is not None:
            slug, n = f"{base}-{n}", n + 1
        website = (body.website or "").strip() or None
        domain = website.removeprefix("https://").removeprefix("http://").split("/")[0] if website else None
        t = Tenant(slug=slug, name=body.company or slug, domain=domain, website=website, timezone="Asia/Kolkata", industry="other",
                   modules=["pipelines", "datasets", "assistant"], plan="free",
                   settings={"brand": {"name": body.company, "short_name": (body.company or "")[:24], **({"site_url": website} if website else {})}})
        db.add(t)
        await db.flush()
        role = "owner"
    password = body.password or _temp_password()
    user = User(tenant_id=t.id, email=email, name=body.name, role=LEGACY_OF[role], password_hash=hash_password(password))
    db.add(user)
    await db.flush()
    db.add(Membership(user_id=user.id, tenant_id=t.id, role=role, status="active"))
    pay = None
    if body.plan != "free":
        pay = await grant_access(db, t, plan=body.plan, months=body.months, amount_inr=body.amount_inr, method=body.method,
                                 reference=body.reference, note=body.note, by=principal)
    audit(db, tenant_id=t.id, actor_type="user", actor_id=principal.user.id, action="user.created_by_admin", entity="user", entity_id=user.id,
          detail={"email": email, "role": role, "workspace": t.slug, "plan": body.plan})
    await db.commit()
    return {"user": {"id": str(user.id), "email": user.email, "name": user.name, "role": role},
            "workspace": {"slug": t.slug, "name": t.name}, "password": None if body.password else password,
            "payment": _payment_out(pay) if pay else None, "subscription": await _row(db, t)}


class PasswordReset(Body):
    password: str | None = Field(default=None, min_length=10, max_length=200)


async def _user_or_404(db: AsyncSession, user_id: str) -> User:
    try:
        uid = uuid.UUID(user_id)
    except ValueError as exc:
        raise not_found("user") from exc
    u = (await db.execute(select(User).where(User.id == uid))).scalar_one_or_none()
    if u is None:
        raise not_found("user")
    return u


@router.post("/users/{user_id}/reset-password")
async def admin_reset_password(user_id: str, body: PasswordReset, principal: Principal = Depends(platform_admin), db: AsyncSession = Depends(get_db)):
    u = await _user_or_404(db, user_id)
    password = body.password or _temp_password()
    u.password_hash = hash_password(password)
    u.active = True
    await db.execute(delete(Session).where(Session.user_id == u.id))  # every device is signed out
    audit(db, tenant_id=u.tenant_id, actor_type="user", actor_id=principal.user.id, action="user.password_reset", entity="user", entity_id=u.id,
          detail={"email": u.email})
    await db.commit()
    return {"email": u.email, "password": None if body.password else password}


@router.delete("/users/{user_id}")
async def admin_delete_user(user_id: str, delete_workspace: bool = False, principal: Principal = Depends(platform_admin),
                            db: AsyncSession = Depends(get_db)):
    """Remove an account. With delete_workspace, also remove their workspace and all its data, but only when nobody
    else belongs to it. Payments stay in the ledger."""
    from autoseo.api.workspaces import TABLES_WITHOUT_FK

    u = await _user_or_404(db, user_id)
    if u.id == principal.user.id:
        raise ApiError(400, "cannot_delete_self", "You can't delete your own account")
    if u.is_platform_admin and await _other_platform_admins(db, u.id) == 0:
        raise ApiError(400, "last_platform_admin", "There must always be at least one active platform admin")
    t = u.tenant
    others = int((await db.execute(select(func.count()).select_from(User).where(User.tenant_id == t.id, User.id != u.id))).scalar_one())
    if delete_workspace:
        if others:
            raise ApiError(409, "workspace_has_users", f"{others} other user(s) belong to this workspace, so it can't be deleted with this account")
        if t.id == principal.user.tenant_id:
            raise ApiError(409, "home_workspace", "Your own workspace can't be deleted")
    email, slug = u.email, t.slug
    await db.execute(delete(User).where(User.id == u.id))
    if delete_workspace:
        for model in TABLES_WITHOUT_FK:
            await db.execute(delete(model).where(model.tenant_id == t.id))
        await db.execute(delete(Tenant).where(Tenant.id == t.id))
    audit(db, tenant_id=principal.user.tenant_id, actor_type="user", actor_id=principal.user.id, action="user.deleted", entity="user",
          entity_id=user_id, detail={"email": email, "workspace": slug, "workspace_deleted": delete_workspace})
    await db.commit()
    return {"ok": True, "workspace_deleted": delete_workspace}
