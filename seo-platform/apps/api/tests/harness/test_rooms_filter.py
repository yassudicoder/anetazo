"""ENABLED_ROOMS: the SEO product serves only the SEO room and the rooms its workflows need, with no registry problems."""

from __future__ import annotations

from autoseo.core.config import Settings
from autoseo.harness.registry import Registry, config_root

SEO_ONLY = frozenset({"seo", "quality", "platform", "images"})


def test_default_setting_is_seo_only():
    assert Settings(enabled_rooms="seo,quality,platform,images").rooms == SEO_ONLY
    assert Settings.model_fields["enabled_rooms"].default == "seo,quality,platform,images"
    assert Settings(enabled_rooms="all").rooms is None
    assert Settings(enabled_rooms="").rooms is None


def test_seo_only_registry_loads_cleanly_and_hides_other_rooms():
    reg = Registry(config_root(), SEO_ONLY).load()
    assert reg.problems == [], "\n".join(reg.problems)
    assert {t.key for t in reg.ordered_teams()} == SEO_ONLY
    assert reg.ordered_teams()[0].key == "seo"
    teams_of_primaries = {m.team for m in reg.primaries()}
    assert teams_of_primaries <= SEO_ONLY
    for gone in ("lead_finder", "lead_scorer", "web_collector", "field_extractor"):
        assert reg.get(gone) is None
    # Every SEO workflow step still resolves (the quality gate lives in the quality room).
    seo = reg.teams["seo"]
    for w in seo.workflows:
        for s in w.steps:
            if s.get("agent") not in (None, "approval") and s.get("type") != "approval":
                assert reg.get(s["agent"]) is not None, f"{w.key}: {s['agent']}"
    assert reg.check_runners() == []


def test_all_rooms_still_load():
    reg = Registry(config_root(), None).load()
    assert reg.problems == []
    assert {"seo", "leads", "scraper"} <= {t.key for t in reg.ordered_teams()}
