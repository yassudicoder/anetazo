"""Search Console connect flow: Google consent redirect, callback stores the refresh token encrypted (never returned),
picks the property that matches the workspace website, and Test connection checks access. Google hosts are mocked."""

from __future__ import annotations

import pytest

from autoseo.platform.net import set_fetcher_factory
from tests.conftest import make_fetcher

API = "/api/v1"


@pytest.fixture(autouse=True)
def _mock_google():
    from autoseo.core.config import reset_settings_cache

    set_fetcher_factory(make_fetcher)
    yield
    set_fetcher_factory(None)
    reset_settings_cache()  # monkeypatch restores the env after this; drop the cached Google settings


def _google_on(monkeypatch):
    from autoseo.core.config import reset_settings_cache

    monkeypatch.setenv("GOOGLE_CLIENT_ID", "cid.apps.googleusercontent.com")
    monkeypatch.setenv("GOOGLE_CLIENT_SECRET", "csecret")
    reset_settings_cache()


async def test_start_needs_google_to_be_configured(authed, monkeypatch):
    from autoseo.core.config import reset_settings_cache

    monkeypatch.setenv("GOOGLE_CLIENT_ID", "")
    monkeypatch.setenv("GOOGLE_CLIENT_SECRET", "")
    reset_settings_cache()
    r = await authed.get(f"{API}/integrations/gsc/start", follow_redirects=False)
    assert r.status_code == 400 and r.json()["error"]["code"] == "google_disabled"


async def test_connect_flow_stores_token_and_picks_the_property(authed, monkeypatch):
    _google_on(monkeypatch)
    made = await authed.post(f"{API}/connections", json={"name": "Site", "kind": "nextjs", "config": {
        "endpoint_url": "https://facts.example.com/api/autoseo", "signing_secret": "s", "site_url": "https://facts.example.com"}})
    assert made.status_code == 200
    start = await authed.get(f"{API}/integrations/gsc/start", follow_redirects=False)
    assert start.status_code == 303
    loc = start.headers["location"]
    assert loc.startswith("https://accounts.google.com/") and "webmasters.readonly" in loc and "access_type=offline" in loc
    state = authed.cookies.get("lf_gsc_state").strip('"').split("|")[0]
    assert state

    bad = await authed.get(f"{API}/integrations/gsc/callback?code=c&state=wrong", follow_redirects=False)
    assert bad.headers["location"].endswith("gsc=state")

    await authed.get(f"{API}/integrations/gsc/start", follow_redirects=False)  # a failed callback clears the state; start again
    state = authed.cookies.get("lf_gsc_state").strip('"').split("|")[0]
    ok = await authed.get(f"{API}/integrations/gsc/callback?code=c&state={state}", follow_redirects=False)
    assert ok.status_code == 303 and ok.headers["location"].endswith("gsc=connected")
    conns = [c for c in (await authed.get(f"{API}/connections")).json()["items"] if c["kind"] == "google_search_console"]
    assert len(conns) == 1
    c = conns[0]
    assert c["config"]["property"] == "sc-domain:facts.example.com", "the property matching the website is chosen"
    assert "refresh_token" in c["secrets_set"] and "rt-1" not in str(c), "the token is stored but never returned"
    assert c["status"] == "connected"

    test = (await authed.post(f"{API}/connections/{c['id']}/test")).json()
    assert test["ok"] is True and "facts.example.com" in test["detail"]


async def test_connect_reuses_the_one_registered_redirect_uri_and_the_sign_in_callback(authed, monkeypatch):
    """No second redirect URI: Search Console uses the sign-in redirect URI (GOOGLE_REDIRECT_URI_OVERRIDE), and the
    sign-in callback hands the request to the Search Console flow when the state is a Search Console state."""
    from urllib.parse import parse_qs, urlsplit

    _google_on(monkeypatch)
    registered = "https://seo.example.com/v1/integrations/google/callback"
    monkeypatch.setenv("GOOGLE_REDIRECT_URI_OVERRIDE", registered)
    from autoseo.core.config import reset_settings_cache

    reset_settings_cache()
    start = await authed.get(f"{API}/integrations/gsc/start?back=/onboarding", follow_redirects=False)
    q = parse_qs(urlsplit(start.headers["location"]).query)
    assert q["redirect_uri"] == [registered] and q["client_id"] == ["cid.apps.googleusercontent.com"]
    assert "webmasters.readonly" in q["scope"][0] and "profile" not in q["scope"][0], "data scope only, read-only"
    login = await authed.get(f"{API}/auth/google/start", follow_redirects=False)
    lq = parse_qs(urlsplit(login.headers["location"]).query)
    assert lq["redirect_uri"] == [registered] and lq["scope"] == ["openid email profile"], "sign-in is unchanged"

    await authed.get(f"{API}/integrations/gsc/start?back=/onboarding", follow_redirects=False)
    state = authed.cookies.get("lf_gsc_state").strip('"').split("|")[0]
    done = await authed.get(f"{API}/auth/google/callback?code=c&state={state}", follow_redirects=False)
    assert done.status_code == 303 and done.headers["location"] == "/onboarding?gsc=pick", "connected; no website yet to pick the property"
    status = (await authed.get(f"{API}/integrations/google/status")).json()
    assert status["connected"] is True and status["redirect_uri"] == registered
