# Backlinks (DataForSEO)

The **Backlink Monitor** in the SEO room reads link data from [DataForSEO](https://dataforseo.com) with the client's own
account. AutoSEO never builds links, posts comments or buys links: it reads, counts and tells you who to ask.

## What you get

| Result | How it is decided |
| --- | --- |
| **New** domains | first seen within *new_days* (default 30) |
| **Lost** domains | DataForSEO reports the domain's last link as gone |
| **Risky** domains | average spam score of the domain's links ≥ *toxic_spam_score* (default 60). Review first: Google ignores most bad links, so disavow only what is clearly paid or spammy |
| **Link-building targets** | domain links to ≥ *min_competitors* of your competitors, not to you, is not risky and has domain rank ≥ *min_domain_rank* |

Rows land in two datasets you can open, search and export (Excel, CSV, PDF): **Backlinks (referring domains)** and
**Link-building targets**. The **Backlink Watch** workflow runs weekly; run it by hand from the SEO room any time.

## Set up (2 minutes)

1. Create a DataForSEO account (pay as you go; a few dollars covers many checks).
2. Open <https://app.dataforseo.com/api-access> and copy the **API login** and **API password** (not the account password).
3. In AutoSEO: **Connections → Add connection → DataForSEO (backlinks)**, paste both, **Test**. The test only checks the login and shows your balance.
4. In the SEO room's settings add up to five **competitor domains for backlinks**.

## Cost control

Each check reads your live domains, your lost domains and each competitor: about 3 + *competitors* paid requests, roughly
$0.02 each plus a small per-row fee. *Stop after spending* (default $1) ends a run before it goes over. In the Full SEO run
the backlink stage runs only when the setup switches backlinks on; without DataForSEO it says "connection required"
and shows no numbers.

## Limits

- DataForSEO's index is not Google's: counts differ from Search Console's "Links" report.
- Rank and spam scores are DataForSEO's; they are signals, not Google metrics, and nothing here predicts rankings.
- Not connected: the agent says so and does nothing. No data is invented.

Code: `autoseo/platform/dataforseo.py` (client), tool `backlinks.fetch`, agent `autoseo/agents/seo/backlink_monitor.py`.
