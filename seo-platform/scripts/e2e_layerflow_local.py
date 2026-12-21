#!/usr/bin/env python3
"""
End-to-end acceptance run (docs/ACCEPTANCE.md A3–A9) against REAL services, no mocks:
  fresh DB `layerflow_e2e` → API + TS worker + engine API + engine worker + web →
  register → add site → crawl a live site → issues → (synthetic GSC rows) → opportunities →
  agent run (template provider, no Ollama) → approve → mark applied → measurements → RBAC → web pages → re-crawl idempotency.

Usage:  pnpm build && python3 scripts/e2e_local.py [--site https://layerflow.dev] [--pages 25]
Needs:  scripts/dev-infra.sh running (Postgres :54329, Redis :63799). Ports 4000, 8000, 3100 free.
Stdlib only. Stops every process it started, also on failure.
"""
from __future__ import annotations

import argparse
import datetime as dt
import http.cookiejar
import json
import os
import signal
import subprocess
import sys
import time
import urllib.error
import urllib.request
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DB = "postgresql://layerflow@127.0.0.1:54329/layerflow_e2e"
REDIS = "redis://127.0.0.1:63799/3"
WEB = "http://127.0.0.1:3100"
PSQL = ["psql", "-h", "127.0.0.1", "-p", "54329", "-U", "layerflow", "-v", "ON_ERROR_STOP=1", "-tA"]
LOGS = ROOT / ".local" / "e2e-logs"

results: list[tuple[str, bool, str]] = []
procs: list[subprocess.Popen[bytes]] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    results.append((name, ok, detail))
    print(f"  {'PASS' if ok else 'FAIL'}  {name}" + (f"  — {detail}" if detail else ""), flush=True)
    if not ok:
        raise SystemExit(1)


def sql(q: str, db: str = "layerflow_e2e") -> str:
    return subprocess.run([*PSQL, "-d", db, "-c", q], check=True, capture_output=True, text=True).stdout.strip()


class Client:
    """Cookie-jar HTTP client that talks to the API through the web app's same-origin /v1 rewrite."""

    def __init__(self, base: str) -> None:
        self.base = base
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))

    def req(self, method: str, path: str, body: object | None = None, raw: bool = False) -> tuple[int, object]:
        data = json.dumps(body).encode() if body is not None else None
        r = urllib.request.Request(self.base + path, data=data, method=method)
        if data is not None:
            r.add_header("content-type", "application/json")
            r.add_header("origin", WEB)
        try:
            with self.opener.open(r, timeout=60) as resp:
                text = resp.read().decode()
                return resp.status, (text if raw else (json.loads(text) if text else None))
        except urllib.error.HTTPError as e:
            text = e.read().decode()
            try:
                return e.code, json.loads(text)
            except json.JSONDecodeError:
                return e.code, text

    def get(self, p: str) -> tuple[int, object]:
        return self.req("GET", p)

    def post(self, p: str, b: object | None = None) -> tuple[int, object]:
        return self.req("POST", p, b if b is not None else {})


def start(name: str, cmd: list[str], cwd: Path, env: dict[str, str]) -> None:
    LOGS.mkdir(parents=True, exist_ok=True)
    log = open(LOGS / f"{name}.log", "wb")
    procs.append(subprocess.Popen(cmd, cwd=cwd, env=env, stdout=log, stderr=subprocess.STDOUT, start_new_session=True))


def wait_http(url: str, timeout: float = 60) -> bool:
    end = time.time() + timeout
    while time.time() < end:
        try:
            with urllib.request.urlopen(url, timeout=3) as r:
                if r.status == 200:
                    return True
        except Exception:
            time.sleep(0.5)
    return False


def poll(fn, until, timeout: float, every: float = 2.0):
    end = time.time() + timeout
    while True:
        v = fn()
        if until(v) or time.time() > end:
            return v
        time.sleep(every)


def stop_all() -> None:
    for p in procs:
        try:
            os.killpg(p.pid, signal.SIGTERM)
        except ProcessLookupError:
            pass
    for p in procs:
        try:
            p.wait(timeout=10)
        except subprocess.TimeoutExpired:
            os.killpg(p.pid, signal.SIGKILL)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--site", default="https://layerflow.dev")
    ap.add_argument("--pages", type=int, default=25)
    args = ap.parse_args()

    print("1. fresh database + services")
    sql("DROP DATABASE IF EXISTS layerflow_e2e WITH (FORCE)", db="postgres")
    sql("CREATE DATABASE layerflow_e2e", db="postgres")
    subprocess.run(["redis-cli", "-p", "63799", "-n", "3", "flushdb"], check=True, capture_output=True)
    env = {**os.environ, "DATABASE_URL": DB, "REDIS_URL": REDIS, "NODE_ENV": "development", "LOG_LEVEL": "info",
           "AI_PROVIDER": "template", "WEB_PUBLIC_URL": WEB, "API_PUBLIC_URL": "http://localhost:4000",
           "CRAWLER_ALLOW_PRIVATE_HOSTS": "false", "PORT": "3100", "API_INTERNAL_URL": "http://127.0.0.1:4000"}
    mig = subprocess.run(["npx", "prisma", "migrate", "deploy"], cwd=ROOT / "packages/db", env=env, capture_output=True, text=True)
    check("migrations apply on an empty database", mig.returncode == 0, mig.stderr[-300:] if mig.returncode else "")
    envfile = str(ROOT / ".env")
    start("api", ["node", f"--env-file={envfile}", "dist/server.js"], ROOT / "apps/api", env)
    start("api-worker", ["node", f"--env-file={envfile}", "dist/worker.js"], ROOT / "apps/api", env)
    start("engine", ["uv", "run", "uvicorn", "seo_engine.api:app", "--port", "8000"], ROOT / "services/seo-engine", env)
    start("engine-worker", ["uv", "run", "python", "-m", "seo_engine.workers"], ROOT / "services/seo-engine", env)
    start("web", ["pnpm", "exec", "next", "start", "-p", "3100"], ROOT / "apps/web", env)
    check("api /readyz (db+redis)", wait_http("http://127.0.0.1:4000/readyz"))
    check("engine /readyz", wait_http("http://127.0.0.1:8000/readyz"))
    check("web serves landing", wait_http(WEB + "/"))

    print("2. account, workspace, site")
    c = Client(WEB)
    email = f"e2e-{uuid.uuid4().hex[:8]}@example.com"
    s, reg = c.post("/v1/auth/register", {"email": email, "password": "e2e-password-123", "name": "E2E"})
    check("register through web /v1 rewrite → OWNER workspace", s == 201 and reg["workspace"]["role"] == "OWNER", str(s))
    ws = reg["workspace"]["id"]
    s, bad = c.post(f"/v1/workspaces/{ws}/onboarding", {"url": "http://localhost:8080"})
    check("onboarding refuses private hosts with a human code", s == 400 and bad["error"]["code"] == "PRIVATE_HOST", str(bad)[:120])
    s, bad = c.post(f"/v1/workspaces/{ws}/onboarding", {"url": "not a url"})
    check("onboarding refuses garbage with INVALID_URL", s == 400 and bad["error"]["code"] == "INVALID_URL")
    s, onb = c.post(f"/v1/workspaces/{ws}/onboarding", {"url": args.site, "name": "E2E site"})
    check("onboarding: paste URL → site + first crawl queued (202)", s == 202 and onb["created"] is True and onb["crawl_run"], str(onb)[:160])
    site = onb["site"]
    started = {"crawl_run": onb["crawl_run"]}
    s, again = c.post(f"/v1/workspaces/{ws}/onboarding", {"url": args.site})
    check("onboarding again reuses the site (no duplicate)", s in (200, 202) and again["created"] is False and again["site"]["id"] == site["id"])
    sid = site["id"]
    base = f"/v1/workspaces/{ws}/sites/{sid}"

    print(f"3. crawl {args.site} (live) → audit")
    s, dup = c.post(f"{base}/crawls", {})
    check("manual crawl while one is active is refused (409)", s == 409)
    run = poll(lambda: c.get(f"{base}/crawls/{started['crawl_run']['id']}")[1], lambda r: r["status"] in ("SUCCEEDED", "FAILED"), 300, 3)
    check("crawl succeeded via Python worker", run["status"] == "SUCCEEDED", f"{run['pages_crawled']} pages, {run['issues_found']} findings, error={run['error']}")
    s, issues = c.get(f"{base}/issues?limit=500")
    by_sev = issues["summary"]["by_severity"]
    check("issues listed with evidence + fix", s == 200 and issues["items"] and all(i["evidence"] and i["fix"] for i in issues["items"]), json.dumps(by_sev))
    cats = set(issues["summary"]["by_category"])
    check("multiple engines produced findings", len(cats) >= 4, ", ".join(sorted(cats)))
    first_open = sum(by_sev.values())
    s, sc = c.get(f"{base}/scores")
    check("health score + category scores", s == 200 and sc["overall"] is not None and sc["categories"], f"overall={sc['overall']}")
    one = issues["items"][0]
    s, det = c.get(f"{base}/issues/{one['id']}")
    check("issue detail has how-to-fix steps + docs", s == 200 and det["how_to_fix"]["steps"] and det["how_to_fix"]["docs"], one["check_id"])
    s, ask = c.post(f"{base}/ask", {"question": "What are the most important issues on this site?"})
    check("ask-your-data answers with citations or says ungrounded", s in (200, 202) and ("grounded" in ask), f"grounded={ask.get('grounded')}")

    print("4. search data → opportunities")
    pages = [p["url"] for p in c.get(f"{base}/pages")[1]["items"] if p["snapshot"] and p["snapshot"]["indexable"]][:6]
    check("crawled indexable pages available", len(pages) >= 2, f"{len(pages)} pages")
    # SYNTHETIC rows (no Google credentials in e2e): one page has a strong CTR gap, one sits in striking distance.
    rows = []
    today = dt.date.today()
    for d in range(3, 60):
        day = today - dt.timedelta(days=d)
        for i, (page, q, impr, pos, ctr) in enumerate([(pages[0], "ai seo platform", 120, 3.0, 0.02), (pages[1], "seo automation tool", 90, 9.5, 0.015)]):
            clicks = round(impr * ctr)
            rows.append(f"('{sid}','{day}','web','{page}','{q}',{clicks},{impr},{ctr},{pos})")
            rows.append(f"('{sid}','{day}','web','{page}','',{clicks},{impr + 10},{clicks / (impr + 10)},{pos})")
    sql("INSERT INTO gsc_metrics_daily (site_id,date,search_type,page,query,clicks,impressions,ctr,position) VALUES " + ",".join(rows))
    s, summ = c.get(f"{base}/search/summary?days=28")
    check("search summary reads stored rows", summ["totals"] and summ["totals"]["impressions"] > 0, f"impr={summ['totals']['impressions']}")
    s, job = c.post(f"{base}/opportunities/detect", {})
    check("opportunity detection queued", s == 202)
    opps = poll(lambda: c.get(f"{base}/opportunities")[1]["items"], lambda o: len(o) > 0, 60)
    types = sorted({o["type"] for o in opps})
    check("opportunities ranked from stored evidence", len(opps) > 0 and all(o["evidence"] for o in opps), f"{len(opps)}: {', '.join(types)}")

    print("5. agent proposals (template provider — Ollama not used)")
    s, ar = c.post(f"{base}/agents/run", {"agent": "orchestrator", "goal": "Propose fixes for the top opportunities"})
    check("agent run queued", s == 202)
    run = poll(lambda: next((r for r in c.get(f"/v1/workspaces/{ws}/agent-runs")[1]["items"] if r["id"] == ar["agent_run"]["id"]), {}),
               lambda r: r.get("status") in ("SUCCEEDED", "FAILED"), 120)
    check("agent run succeeded and was recorded", run.get("status") == "SUCCEEDED", f"model={run.get('model')} tool_calls={len(run.get('tool_calls') or [])} error={run.get('error')}")
    s, acts = c.get(f"{base}/actions?status=PENDING_APPROVAL")
    acts = acts["items"]
    check("proposals waiting for approval", len(acts) > 0, "; ".join(f"{a['type']}" for a in acts))
    check("every proposal cites evidence", all(a["payload"]["citations"] for a in acts))
    check("nothing executed without approval", sql(f"SELECT count(*) FROM actions WHERE site_id='{sid}' AND status IN ('EXECUTED','EXECUTING')") == "0")

    print("6. approval gate → applied → measurement scheduled")
    a = acts[0]
    s, _ = c.post(f"{base}/actions/{a['id']}/mark-applied", {})
    check("cannot mark applied before approval (409)", s == 409)
    s, approved = c.post(f"{base}/actions/{a['id']}/approve", {"comment": "e2e approve"})
    check("owner approves", s == 200 and approved["status"] == "APPROVED")
    s, applied = c.post(f"{base}/actions/{a['id']}/mark-applied", {"note": "applied by e2e"})
    check("marked applied → EXECUTED with 4 measurement windows", s == 200 and applied["status"] == "EXECUTED" and len(applied["measurements"]) == 4)
    delayed = subprocess.run(["redis-cli", "-p", "63799", "-n", "3", "zcard", "bull:actions.measure:delayed"], capture_output=True, text=True).stdout.strip()
    check("delayed measurement job in queue", delayed == "1", f"delayed={delayed}")
    if len(acts) > 1:
        s, rej = c.req("POST", f"{base}/actions/{acts[1]['id']}/reject", {"comment": "e2e reject"})
        check("reject records decision", s == 200 and rej["status"] == "REJECTED")
    s, audit = c.get(f"/v1/workspaces/{ws}/audit-events?limit=200")
    acts_logged = {e["action"] for e in audit["items"]}
    check("audit trail", {"site.created", "crawl.requested", "action.approved", "action.executed"} <= acts_logged, ", ".join(sorted(acts_logged)))
    agent_actor = sql(f"SELECT count(*) FROM audit_events WHERE workspace_id='{ws}' AND actor_type='AGENT'")
    check("agent proposals audited as AGENT actor", int(agent_actor) > 0, agent_actor)

    print("7. tenancy")
    other = Client(WEB)
    other.post("/v1/auth/register", {"email": f"e2e-other-{uuid.uuid4().hex[:6]}@example.com", "password": "e2e-password-123"})
    check("another user cannot see this workspace (404)", other.get(f"{base}/issues")[0] == 404)
    check("anonymous request rejected (401)", Client(WEB).get(f"{base}/issues")[0] == 401)

    print("8. dashboard pages (server-rendered with session)")
    for path in ["", "/issues", "/opportunities", "/actions", "/integrations"]:
        s, html = c.req("GET", f"/app/{ws}/sites/{sid}{path}", raw=True)
        visible = html if isinstance(html, str) else ""
        check(f"web /app/…/sites/…{path or '/'} renders", s == 200 and "Application error" not in visible, f"{len(visible)} bytes")
    s, html = c.req("GET", f"/app/{ws}/settings", raw=True)
    check("web settings renders", s == 200)

    print("9. re-crawl is idempotent")
    s, again = c.post(f"{base}/crawls", {})
    run2 = poll(lambda: c.get(f"{base}/crawls/{again['crawl_run']['id']}")[1], lambda r: r["status"] in ("SUCCEEDED", "FAILED"), 300, 3)
    s, issues2 = c.get(f"{base}/issues?limit=1")
    second_open = sum(issues2["summary"]["by_severity"].values())
    dup_fp = sql(f"SELECT count(*) - count(DISTINCT fingerprint) FROM issues WHERE site_id='{sid}'")
    check("second crawl succeeded, no duplicate issues", run2["status"] == "SUCCEEDED" and dup_fp == "0", f"open issues {first_open} → {second_open}")

    print("10. worker logs clean")
    for name in ["api", "api-worker", "engine", "engine-worker"]:
        text = (LOGS / f"{name}.log").read_text(errors="replace")
        bad = [ln for ln in text.splitlines() if '"level":50' in ln or '"level": "error"' in ln or "Traceback" in ln]
        check(f"{name} log has no errors", not bad, bad[0][:200] if bad else "")


if __name__ == "__main__":
    code = 0
    try:
        main()
    except SystemExit as e:
        code = int(e.code or 0)
    except Exception as e:  # report, then clean up
        print(f"  FAIL  unexpected: {e!r}")
        code = 1
    finally:
        stop_all()
    passed = sum(1 for _, ok, _ in results if ok)
    print(f"\n{passed}/{len(results)} checks passed · logs in {LOGS}")
    sys.exit(code or (0 if passed == len(results) else 1))
