"""AutoSEO: config-driven agents and the harness that runs them.

    autoseo/harness/    manifest loader, registry, budgets, team runner, agent call context, new tools
    autoseo/agents/     primary agents (client-visible), grouped by team
    autoseo/subagents/  reusable sub-agent steps, grouped by collect / plan / create / optimise / deliver
    autoseo/seo/        deterministic SEO libraries (city matrix, JSON-LD, link graph, live verification)
    autoseo/leads/      deterministic lead libraries (normalisation, dedupe, scoring)
    autoseo/api/        FastAPI routers for teams, rooms, registry, keyword map, leads, onboarding

The platform core (auth, tenancy, models, queue, tool registry, providers) still lives in `app/` and is reused,
not rewritten. Adding an agent = manifest (config/agents or config/subagents) + runner + contract + test."""

__version__ = "2.0.0"
