# Train SEO Room, auto-publish rule and quality breakdown

## Auto-publish rule (enforced on the server)

| Situation | Result |
| --- | --- |
| Quality score ≥ threshold (default **70**) | May be delivered by auto-publish |
| Score below the threshold | **Held for review**, never auto-pushed, even with Autopilot / auto-publish on |
| No score at all | **Held for review** (`no_score`), never published blindly |
| A person approved / published the item (`quality.reviewed_by`) | Delivered: the person was the review |
| "Ask me before publishing" mode | The approval gate pauses the run; the approval text lists what is pending |

- The threshold is `settings.automation.auto_publish_min_score`. **70 is both the default and the floor**: a lower value is stored as 70, a higher one makes the rule stricter. Set it in the SEO room → Train SEO room → *Auto-publish rule* (`PUT /api/v1/teams/{room}/training/publish-rule`). Editing the setup never resets it.
- Both publishers apply the rule: the Full SEO run's `publish_dispatch` sub-agent and the generic `auto_publisher` kind (`platform/quality.py`, `publish_decision`).
- Content made by an auto-publish run is created `approved`, so status alone cannot tell a reviewed item from an unreviewed one. A person's approval (Content → Approve / Publish, or approving the paused run) is recorded as `quality.reviewed_by`. That field, not the status, releases a held item.
- The exact reason is stored on the item (`quality.publish_hold`: code, score, threshold, failed checks, fixes), written to the run log, the run's notes, **What changed on your website** (state *Held*) and `GET /api/v1/content/{id}/quality`.

## Quality score breakdown

The Quality & Fact Gate stores `quality = {score, flags, checks[], threshold, passed}`. Each check has `key, label, ok, penalty, detail, fix`. The article's row in *What changed on your website* shows the score, the threshold, every passed/failed check, what to fix and a **Fix & rerun** button (one Full SEO run; never a second while one is active).

## Train SEO Room

`GET /api/v1/teams/{room}/training` is the source of truth (computed in `platform/training.py` from saved answers, brand kit, uploaded assets, connections, automation and approved Brain memory). It returns `percent`, `status` (`ready` / `needs_training`), grouped items each with a plain detail and a fix link, `blocking` gaps, the publish rule label (*Auto-publish ON (70+ only)* or *Approval required*), held-article count and the ranked advice list (`critical > high > medium`, with effort).

Groups: Business · Brand & assets · Keywords · Location / GEO · Publishing · Measurement · Agent memory.

**Required (blocking)**: business name, website, primary keywords, crawl consent, service areas **for a local business**, and a publishing connection where publishing is required. Everything else raises the score and the advice but never blocks.

What is blocked while a required item is missing (409 `training_required`, with the gaps and fix links in `details.blocking`):
- **Run full SEO** (the website-connection check keeps its own `connection_required` code),
- switching **Autopilot** on, and every Autopilot tick (the scheduler skips the workspace and posts one notification),
- switching **auto-publish** on in onboarding / Edit setup.

Onboarding's last step shows **Review training** (`POST /api/v1/onboarding/review`: the same rules over the answers on screen, saves nothing). Onboarding answers already reach every agent prompt (BUSINESS PROFILE block: business, persona, keywords, cities, competitors, tone, words to avoid, brand kit).

## "What you need to rank next"

Built only from what the workspace has: missing training, held articles, missing Search Console / backlink-provider connections. It never claims a ranking, indexing or citation.

## Not done yet (honest scope)

- Advice does not yet read audit, GSC and backlink *data*, only whether those connections exist.
- No separate keyword-intent field; no UI to author workspace/room/agent Brain skills beyond the existing Brain screen.
- New SEO modules (backlinks, image SEO, local/GEO, AEO) keep their existing agents; this change adds no new modules.
