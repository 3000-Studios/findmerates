# Merge Log — "Get the Repo Right" reconciliation, 2026-12-16

Run under the standing GET-THE-REPO-RIGHT protocol. Safety first: pre-merge
bundle + `backup/pre-consolidation-2026-12-16/*` tags on every branch tip live
outside the repo at `~/workspace/backups/repos/findmerates-2026-12-16/`.
No force-push, no history rewrite.

## Sources surveyed

| Source | What's new | Verdict |
|---|---|---|
| Local `main` 55e5c5b7 (desk clone) | Duplicate of origin's e46fa4ed Dec-10 sweep commit; only tree difference: `scripts/benchmarks.json` `generatedAt` 2026-12-04 (local) vs 2026-12-05 (origin) | MERGE — origin's newer regen wins the one conflicting line |
| `origin/fix/lint-playwright-deps-2026-12-03` (= antigravity clone's checked-out branch) | aaa3a6ec site-buttons test speedup, 5318054d deps range patch, 14ec38f4 AGENTS.md sweep commit | MERGE — tests + AGENTS.md kept; deps patch superseded by dependabot bump already on main, so main's package-lock wins the conflict |
| `origin/fleet-seo-features-2026-10-13` | 3 commits on an UNRELATED history (4 root commits; Oct-13 full-site snapshot: share row, sitemap, affiliate redirects) | NOT MERGED — merging would require --allow-unrelated-histories and smoosh two full site trees. Branch kept intact; needs a Boss decision (cherry-pick features vs leave as archive) |
| Stash `stash@{0}` "build-regen benchmarks 2026-12-04" | benchmarks.json blob identical to local main's copy (generatedAt 2026-12-04), superseded by origin's 2026-12-05 | DROPPED after merge — content fully preserved in commit 55e5c5b7, now in main history, and in the Phase 0 bundle |
| `~/workspace/findmerates/` (non-git) | AFFILIATE-TOGETHER-PREP.md, PROFIT-PLAN-2026-10-29.md planning docs | LEFT — not repo source; planning docs, no code |
| `~/workspace/findmerates-rebuild-2026-12-14/` (non-git) | Built-site snapshot (404.html, _headers, assets/) + benchmarks-2026-12-14.json + CF deploy tools | NOT IMPORTED — build/deploy staging output owned by the website-fleet lane, not source |

## Merge decisions (in order)

1. `integrate/2026-12-16` off origin/main; merged local `main`.
   Conflict: `scripts/benchmarks.json` (1 line). Chose origin side —
   `generatedAt: 2026-12-05` is the newer regeneration of the same data.
2. Merged `origin/fix/lint-playwright-deps-2026-12-03`.
   Conflict: `package-lock.json`. Chose integrate side — origin/main's
   dependabot merge (17 updates, incl. package.json bumps) supersedes the
   branch's within-range lockfile patch (5318054d). Kept from the branch:
   `AGENTS.md` (+13) and `tests/site-buttons.spec.ts` (single-pass DOM
   extraction + per-URL status cache).

## Proof

- `git merge-base --is-ancestor` confirms both merged branches are ancestors
  of the integrated main; `git cherry` shows no unique commits for either.
- `fleet-seo-features-2026-10-13` retains unique commits and an unrelated
  history — NOT deleted, reported for a Boss decision.

## Final state (2026-12-16)

- main fast-forwarded to the integrated history and pushed:
  local main == origin/main == cea18d37 (at push time; this addendum is the next commit).
- Remote branch `fix/lint-playwright-deps-2026-12-03` deleted after proof:
  its tip is an ancestor of main and `git cherry` shows zero unique commits.
  Its tip remains recoverable via tag
  `backup/pre-consolidation-2026-12-16/origin-fix-lint-playwright-deps-2026-12-03`
  and the Phase 0 bundle outside the repo.
- Remote branch `fleet-seo-features-2026-10-13` KEPT (unique commits,
  unrelated history — Boss decision pending).
- Verification on the integrated tree: build exit 0 (dist produced);
  lint (tsc) exit 2 — 6 errors in AdSenseSlot/ErrorBoundary/CategoryCityPage/
  CategoryPage/Rates, all pre-existing on origin/main (none in merged files);
  Playwright test exit 1 — identical 4 failures on a pristine origin/main
  baseline, all caused by the Playwright chromium binary not being installed
  on this machine (environmental, not a merge regression).
- Plain `npm ci` fails ERESOLVE on a pre-existing peer conflict
  (wrangler@4.166.0 wants @cloudflare/workers-types ^5; project pins ^4) —
  installed with --legacy-peer-deps for verification only; no repo files changed.
- No site deploy performed: the merge changed no site content
  (AGENTS.md, one test file, this log), and no deploy was in scope.
