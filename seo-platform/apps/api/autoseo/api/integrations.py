"""Google Search Console connect flow (read-only OAuth). The browser is sent to Google, comes back to the ONE redirect
URI registered on the Google OAuth client (the same one "Continue with Google" uses), and the refresh token is stored
encrypted in the workspace's `google_search_console` connection.

The sign-in callback (api/auth.py) tells the two flows apart by their one-time state cookies: `lf_gsc_state` means
"connect Search Console", and it calls `finish()` here. Scopes: webmasters.readonly (+ openid email). Sign-in keeps
openid email profile only."""

from __future__ import annotations

import json
import secrets as pysecrets
from urllib.parse import urlencode

from fastapi import APIRouter, Depends, Request
from fastapi.responses import RedirectResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from autoseo.core.audit import audit
from autoseo.core.config import get_settings
from autoseo.core.deps import Principal, current_principal, get_db, require, resolve_workspace
from autoseo.core.errors import ApiError
from autoseo.core.security import encrypt_secret
from autoseo.models import Connection, Tenant
from autoseo.platform import gsc
from autoseo.platform.connections import read_secrets
from autoseo.platform.net import new_fetcher

router = APIRouter(tags=["integrations"])
STATE_COOKIE = "lf_gsc_state"
BACK = "/connections"
BACK_ALLOWED = ("/connections", "/onboarding", "/settings")


def _safe_back(value: str | None) -> str:
    v = (value or "").strip()
    return v if any(v == p or v.startswith(p + "/") or v.startswith(p + "?") for p in BACK_ALLOWED) else BACK


def _back(status: str, back: str = BACK) -> RedirectResponse:
    sep = "&" if "?" in back else "?"
    resp = RedirectResponse(f"{back}{sep}{urlencode({'gsc': status})}", status_code=303)
    resp.delete_cookie(STATE_COOKIE, path="/")
    return resp


def pending_state(request: Request, state: str | None) -> tuple[str, str] | None:
    """(workspace slug, page to return to) when `state` belongs to a Search Console connection started here."""
    raw = request.cookies.get(STATE_COOKIE) or ""
    expected, _, rest = raw.partition("|")
    slug, _, back = rest.partition("|")
    if not expected or not state or not pysecrets.compare_digest(expected, state):
        return None
    return slug, _safe_back(back)


@router.get("/integrations/gsc/start")
async def gsc_start(back: str | None = None, principal: Principal = Depends(require("integrations.manage"))):
    """Send the browser to Google's consent screen for read-only Search Console access. `back` = the page to return to
    (onboarding, settings or connections)."""
    s = get_settings()
    if not s.google_enabled:
        raise ApiError(400, "google_disabled", "Google sign-in is not configured on this server, so Search Console cannot be connected")
    state = pysecrets.token_urlsafe(24)
    resp = RedirectResponse(gsc.auth_url(state), status_code=303)
    resp.set_cookie(STATE_COOKIE, f"{state}|{principal.tenant.slug}|{_safe_back(back)}", max_age=600, httponly=True, samesite="lax",
                    secure=s.secure_cookies, path="/")
    return resp


async def finish(request: Request, db: AsyncSession, *, code: str | None, state: str | None, error: str | None) -> RedirectResponse:
    """Complete a Search Console connection (called by the shared Google callback and by the legacy route below)."""
    pending = pending_state(request, state)
    if pending is None:
        return _back("state")
    slug, back = pending
    if error or not code:
        return _back("cancelled", back)
    try:
        home = await current_principal(request, db)
        principal = await resolve_workspace(request, db, home.user, home.session_id, slug=slug) if slug else home
    except ApiError:
        return _back("signed_out", back)
    if not principal.can("integrations.manage"):
        return _back("forbidden", back)
    fetcher = new_fetcher()
    try:
        tok = await gsc.exchange_code(fetcher, code)
        sites = await gsc.list_sites(fetcher, tok["access_token"])
    except gsc.GscError:
        return _back("failed", back)
    finally:
        await fetcher.close()
    tenant = await db.get(Tenant, principal.tenant_id)
    conn = (await db.execute(select(Connection).where(Connection.tenant_id == principal.tenant_id, Connection.kind == gsc.KIND)
                             .order_by(Connection.created_at).limit(1))).scalar_one_or_none()
    if conn is None:
        conn = Connection(tenant_id=principal.tenant_id, name="Google Search Console", kind=gsc.KIND, config={})
        db.add(conn)
    sec = read_secrets(conn)
    sec["refresh_token"] = tok["refresh_token"]
    conn.secrets_enc = encrypt_secret(json.dumps(sec))
    cfg = dict(conn.config or {})
    from autoseo.api.teams import workspace_website

    chosen = gsc.pick_property(sites, await workspace_website(db, tenant))
    if chosen and not cfg.get("property"):
        cfg["property"] = chosen
    cfg["properties"] = [x["property"] for x in sites][:50]
    conn.config = cfg
    conn.last_error = None
    audit(db, tenant_id=principal.tenant_id, actor_type="user", actor_id=principal.user.id, action="connection.gsc_connected", entity="connection",
          entity_id=conn.id, detail={"message": "Google Search Console connected (read-only)", "properties": len(sites)})
    await db.commit()
    return _back("connected" if cfg.get("property") else "pick", back)


@router.get("/integrations/gsc/callback")
async def gsc_callback(request: Request, code: str | None = None, state: str | None = None, error: str | None = None,
                       db: AsyncSession = Depends(get_db)):
    """Legacy direct callback (only used if this exact URI is also registered on the OAuth client)."""
    return await finish(request, db, code=code, state=state, error=error)


@router.get("/integrations/google/status")
async def google_status(principal: Principal = Depends(current_principal), db: AsyncSession = Depends(get_db)):
    """Is Google data connected for this workspace? Used by onboarding and settings (no secrets in the answer)."""
    s = get_settings()
    conn = (await db.execute(select(Connection).where(Connection.tenant_id == principal.tenant_id, Connection.kind == gsc.KIND)
                             .order_by(Connection.created_at).limit(1))).scalar_one_or_none()
    connected = bool(conn is not None and read_secrets(conn).get("refresh_token"))
    cfg = (conn.config if conn is not None else None) or {}
    return {"available": s.google_enabled, "connected": connected, "connection_id": str(conn.id) if conn else None,
            "property": cfg.get("property"), "properties": list(cfg.get("properties") or [])[:50],
            "last_error": conn.last_error if conn is not None else None, "scopes": ["webmasters.readonly"],
            "redirect_uri": s.google_redirect_uri if s.google_enabled else None}
