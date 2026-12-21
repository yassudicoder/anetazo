"""code_patch_build: a Next.js metadata diff from the SEO block — dry run first, never applied without a human
approving that exact diff, then a pull request through the GitHub REST API connection. Without a repository it only
prepares a snippet."""

from __future__ import annotations

import pytest

from autoseo.harness.contracts import check_output
from autoseo.core.db import session_factory
from autoseo.models import Connection
from autoseo.platform.runtime import AwaitingApproval
from tests.agents.seo_create_helpers import article_item
from tests.fixtures import seo_create as gh
from tests.harness_helpers import agent_call, run_agent


async def _github_connection(tenant) -> str:
    async with session_factory()() as db:
        conn = Connection(tenant_id=tenant.id, name="GitHub (site repo)", kind="rest_api", config={"base_url": "https://api.github.com"})
        db.add(conn)
        await db.commit()
        return str(conn.id)


def _repo_config(conn_id: str) -> dict:
    return {"repo_connection": [conn_id], "repo": gh.REPO, "repo_branch": "main", "page_path_pattern": "app/blog/{slug}/page.tsx"}


async def test_without_a_repository_only_a_snippet_is_prepared(tenant):
    gh.GITHUB_CALLS.clear()
    async with agent_call(tenant, "code_patch_build", config={}) as call:
        out = await run_agent(call, [article_item()])
    patch = out[0].data["patch"]
    assert patch["status"] == "suggestion" and "export const metadata" in patch["snippet"]
    assert "BTech Colleges in Pune: Fees, Placements and Ranks" in patch["snippet"]
    assert gh.GITHUB_CALLS == []
    assert check_output(call.manifest, out) == []


async def test_dry_run_diff_from_the_live_page_file(tenant):
    gh.GITHUB_CALLS.clear()
    conn_id = await _github_connection(tenant)
    async with agent_call(tenant, "code_patch_build", config=_repo_config(conn_id)) as call:
        out = await run_agent(call, [article_item()])
    patch = out[0].data["patch"]
    assert patch["status"] == "dry_run" and patch["files"] == [gh.PAGE_PATH] and patch["pr_url"] is None
    assert '+  title: "BTech Colleges in Pune: Fees, Placements and Ranks",' in patch["diff"]
    assert '-  title: "Old title",' in patch["diff"] and '+  title: "Old title",' in patch["rollback_diff"]
    assert '+import type { Metadata } from "next";' in patch["diff"]
    assert patch["diff_hash"] and call.shared["code_patch"]["diff_hash"] == patch["diff_hash"]
    assert gh.calls("POST", "/pulls") == [] and gh.calls("PUT", "/contents/") == [], "a test run never touches the repository"
    assert check_output(call.manifest, out) == []


async def test_nothing_is_applied_without_approval_then_a_pull_request_after(tenant):
    gh.GITHUB_CALLS.clear()
    conn_id = await _github_connection(tenant)
    step: dict = {}
    shared: dict = {}
    async with agent_call(tenant, "code_patch_build", config=_repo_config(conn_id), persist=True, step=step, shared=shared) as call:
        with pytest.raises(AwaitingApproval) as waiting:
            await run_agent(call, [article_item()])
    assert "pull request" in (waiting.value.reason or "")
    assert gh.calls("POST", "/git/refs") == [] and gh.calls("PUT", "/contents/") == [] and gh.calls("POST", "/pulls") == []

    step["approved"] = True  # a human approved this exact diff in the dashboard
    async with agent_call(tenant, "code_patch_build", config=_repo_config(conn_id), persist=True, step=step, shared=shared) as call:
        out = await run_agent(call, [article_item()])
    patch = out[0].data["patch"]
    assert patch["status"] == "applied" and patch["pr_url"] == f"https://github.com/{gh.REPO}/pull/7"
    assert len(gh.calls("POST", "/pulls")) == 1 and len(gh.calls("PUT", f"/contents/{gh.PAGE_PATH}")) == 1
    assert check_output(call.manifest, out) == []


async def test_low_risk_pull_request_opens_without_waiting_only_when_the_owner_switched_it_on(tenant):
    gh.GITHUB_CALLS.clear()
    conn_id = await _github_connection(tenant)

    # Off (the default): the same tiny patch still waits for a human.
    async with agent_call(tenant, "code_patch_build", config=_repo_config(conn_id), persist=True, step={}, shared={}) as call:
        with pytest.raises(AwaitingApproval):
            await run_agent(call, [article_item()])
    assert gh.calls("POST", "/pulls") == []

    # On: a metadata-only change to one page file opens a pull request (never merged) and nothing waits.
    async with agent_call(tenant, "code_patch_build", config={**_repo_config(conn_id), "auto_open_low_risk_pr": True}, persist=True, step={}, shared={}) as call:
        out = await run_agent(call, [article_item()])
    assert out[0].data["patch"]["status"] == "applied" and len(gh.calls("POST", "/pulls")) == 1
    assert gh.calls("PUT", "/merge") == [] and not [c for c in gh.GITHUB_CALLS if "merge" in str(c)], "AutoSEO never merges"

    # On, but a test run (not persisted) never sends anything.
    gh.GITHUB_CALLS.clear()
    async with agent_call(tenant, "code_patch_build", config={**_repo_config(conn_id), "auto_open_low_risk_pr": True}) as call:
        out = await run_agent(call, [article_item()])
    assert out[0].data["patch"]["status"] == "dry_run" and gh.calls("POST", "/pulls") == []
    assert any("Test run" in n for n in call.notes)


def test_what_counts_as_low_risk():
    from autoseo.harness.repo_rules import FileChange, Patch
    from autoseo.seo.nextjs import IMPORT_TYPE, metadata_only_change

    page = 'export const metadata = {\n  title: "Old",\n};\n\nexport default function P() {\n  return null;\n}\n'
    new_meta = page.replace("Old", "New")
    assert metadata_only_change(page, new_meta)
    assert metadata_only_change(page, IMPORT_TYPE + "\n" + new_meta), "the type import is the only allowed change outside the block"
    assert not metadata_only_change(page, new_meta.replace("return null", "return 1")), "code outside the block changed"
    assert not metadata_only_change("export default function P() {}\n", "export const metadata = {\n  title: \"x\",\n};\nexport default function P() {}\n")
    assert Patch("t", [FileChange("app/blog/a/page.tsx", page, new_meta)]).low_risk() is None
    assert "not a page file" in Patch("t", [FileChange("app/layout.tsx", page, new_meta)]).low_risk()
    assert "files" in Patch("t", [FileChange(f"app/blog/{i}/page.tsx", page, new_meta) for i in range(4)]).low_risk()
    assert "repository rule" in Patch("t", [FileChange("package.json", page, new_meta)]).low_risk()
