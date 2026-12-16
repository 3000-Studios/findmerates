# findmerates.com deploy-source reconciliation — 2026-12-16

## Verdict
Live findmerates.com is NEWER and authoritative. It was NOT deployed from
this repo's HEAD. Do NOT redeploy this repo over live — that would replace
the live site with an older, different one. This branch commits a full
snapshot of the live site (`live-snapshot-2026-12-16/`, 36 files,
~505 KB, with `MANIFEST.json` SHA-256s) so the live state is preserved in
the canonical repo. Per repo AGENTS.md (main is production, branch/PR,
owner merges), this lands on branch `reconcile/live-2026-12-16` for owner
merge; live was not touched.

## Evidence
| | Live (findmerates.com) | Repo HEAD 8acdff8 (main) |
|---|---|---|
| Homepage | "FindMeRates — Live Crypto Prices, Top Gainers, Biggest Losers & Highest-Risk Coins"; Live Crypto Monitor (CoinGecko, 60s refresh) + benchmark rates | React SPA, title "FindMeRates.com — Compare Today's Best Mortgage, CD & Loan Rates"; no crypto monitor in source |
| Build style | Static HTML pages, `/assets/crypto.css?v=20261214`, `/assets/style.css` | Vite React app (`src/pages/*.tsx`), prerender script |
| Sitemap | 28 URLs, lastmod 2026-12-14, trailing-slash routes (`/rates/mortgage/`, `/crypto/ai-tools/`, `/brief/`) | `public/sitemap.xml` 38 URLs, lastmod 2026-11-27, no trailing slash, no /crypto or /brief |
| Benchmark data | Brief dated week ending Dec 10, 2026 | `scripts/benchmarks.json` generatedAt 2026-12-05 |
| ads.txt | Correct line, also served via Worker route `ads-txt-findmerates-com` | Correct line in `public/ads.txt` (same publisher) |
| Privacy | `/privacy/` static page, 200 | React PrivacyPolicy page |

Hosting: zone findmerates.com (chelsea/seamus NS) CNAMEs to
`findmerates.pages.dev`, a Pages project in a different Cloudflare
account than the mr.jwswain account (not in its 10-project list) — same
pattern as calistique.xyz. So this desk cannot redeploy live from the
Pages project either; the Dec-14 static rebuild source
(`~/workspace/findmerates-rebuild-2026-12-14/` per MERGE_LOG.md) lives on
another desk and was never committed here.

## What was done
- Captured every sitemap URL (28) + robots.txt + ads.txt + sitemap.xml +
  referenced CSS/JS assets from live on 2026-12-16 into
  `live-snapshot-2026-12-16/` with a SHA-256 manifest. The snapshot is a
  faithful static copy that could be re-uploaded as-is to restore live.
- No live changes, no main changes.

## Owner decisions needed
1. Merge this branch (snapshot + this report) into main, or keep as record.
2. Supply/commit the Dec-14 rebuild SOURCE (the generator that produced
   the live static pages) so future edits are source edits, not snapshot
   edits; until then, live content changes have no source home in this repo.
3. Decide the long-term homepage: live crypto monitor vs repo rates SPA.
   Until decided, live stays as-is.
