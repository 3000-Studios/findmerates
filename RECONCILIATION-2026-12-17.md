# findmerates.com — production truth (2026-12-17)

**Live is authoritative. Do NOT deploy this repo's React SPA (`src/`, Vite)
over findmerates.com.** That SPA is older and different; redeploying it would
destroy the live crypto site.

## Verified live 2026-12-17 ~03:20 EST
- `/`, `/ads.txt`, `/sitemap.xml`, `/robots.txt` all 200.
- Homepage title: "FindMeRates — Live Crypto: Moonshots, Most Volatile,
  24h Movers & Top 100". The Dec-16 snapshot is already stale: live is now
  an Astro static build (`/_astro/…`, `/premium-3000.css/js`) with a new
  `/tools/` section (crypto profit, DCA, ROI, inflation, percentage-change
  calculators) and a 34-URL sitemap.
- Fresh capture: `live-snapshot-2026-12-17/` — 41 files, 873,378 bytes,
  SHA-256 manifest. Note: Cloudflare injects a per-request challenge script
  into HTML, so page hashes vary slightly between fetches; content is stable.

## How main represents live safely
The snapshot lives in a subfolder. Merging this branch into main changes no
deployable root, build config, or hosting, so it cannot break production —
hosting is a Pages project in another Cloudflare account and is not deployed
from this repo. What main gains is the true production record plus this guard.

## Still missing
The Astro source that builds live is not in this repo and not on the Tim desk.
Until whoever deployed the crypto upgrade commits that source, edits here are
snapshot edits only. Long-term homepage direction is settled by events: live
went all-crypto, twice.

## Branch `fleet-seo-features-2026-10-13`
Orphan history (no merge base with main), 3 commits, an entirely different
October static site (`scripts/build.mjs`, `content/offers.json`). Not
mergeable as a feature. Its ideas — `/out/<offer-id>` affiliate redirects,
share row, sitemap lastmod — are not in live or main; if wanted, they need
re-implementing in the live Astro source. Branch left intact.
