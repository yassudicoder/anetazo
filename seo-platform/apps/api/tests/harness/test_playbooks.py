"""Built-in playbooks (config/skills/<room>/*.md): valid front matter, only real agents, and no agent's playbooks exceed
the prompt budget (the prompt block is capped, and the cap cuts the alphabetically last playbook)."""

from __future__ import annotations

from collections import defaultdict

from autoseo.core.config import get_settings
from autoseo.harness.install import _playbook
from autoseo.harness.registry import get_registry

PROMPT_CAP = 6000  # autoseo/harness/context.py: skills_prompt_block(cap=6000)
HEADER = len("SKILLS FOR THIS AGENT (procedures this workspace taught you; apply them when relevant)")


def _all() -> list[dict]:
    out = []
    for folder in sorted((get_settings().config_dir / "skills").iterdir()):
        if folder.is_dir():
            out += [pb for p in sorted(folder.glob("*.md")) if (pb := _playbook(p))]
    return out


def test_every_playbook_has_text_and_names_real_agents():
    reg = get_registry()
    pbs = _all()
    assert pbs
    for pb in pbs:
        assert pb["title"] and pb["description"] and pb["body"].strip(), f"{pb['name']}: needs a title, description and body"
        assert pb["agents"], f"{pb['name']}: names no agent"
        for a in pb["agents"]:
            m = reg.get(a)
            assert m is not None and m.is_primary, f"{pb['name']}: '{a}' is not a primary agent"


def test_no_agent_gets_more_playbook_text_than_the_prompt_allows():
    per: dict[str, int] = defaultdict(int)
    for pb in _all():
        size = len(f"### {pb['title']} ({pb['name']})\n{pb['body'].strip()}") + 2
        for a in pb["agents"]:
            per[a] += size
    over = {a: n + HEADER for a, n in per.items() if n + HEADER > PROMPT_CAP}
    assert not over, f"playbooks cut off in the prompt (cap {PROMPT_CAP}): {over}"
