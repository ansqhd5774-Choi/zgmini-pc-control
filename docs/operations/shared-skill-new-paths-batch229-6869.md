# #6869 Shared skill survey — Batch229

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch228 commit: `12bd269b0eb2d6b29bfa4392cdebd30a7588f47e`.
- Previous Batch228 ledger blob: `7b4c7d685b57b8b94323dfc6bff18ad4a7acc705`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous cumulative count: 1,063 / 3,485 = 30.50%, Controller 292 / Product 771.
- Eight complete Product test-contract files were inspected. Each was fetched twice from the pinned Product commit; repeated Blob SHA values matched 8/8.
- Static source/test-contract analysis only. No tests/scripts were executed; no provider/API/database calls, PC access, production changes, publication, installation, workflow or schedule/configuration changes.
- Denominator remains the inherited 3,485 historical survey units, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch228 ledger blob `7b4c7d685b57b8b94323dfc6bff18ad4a7acc705`; control branch HEAD before Batch229: `12bd269b0eb2d6b29bfa4392cdebd30a7588f47e`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Product baseline contains 124 paths. Consolidated index blob: `88bf0d514330f701bf518785629468a825225d48`. Checkpoint blob: `2f3302d0303237eea28570b38c8d8693787b2f4a`.
- Retrieved all 231 #6869 issue comments. Selected exact-path comparisons against returned comment bodies: 0.
- Product source tree at pinned commit: 3,057 entries; recursive listing `truncated=false`.
- All eight selected paths exist in the pinned Product tree and are absent from B75 Product baseline, B76–B164 consolidated index and all 231 returned issue-comment bodies. Exact-path duplicates: 0.
- Two-fetch source SHA verification: 8/8 matched; partial/failed selected reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/ci-architecture-boundary.test.mjs` | `b1ed87a01c283ee1728853bdf4ce855dcb4da749` | 4,428 | AST-based architecture audit blocks direct private PC Writer/Controller imports from public app/components while allowing approved worker projections and Cloudflare modules. Detects static imports, re-exports, dynamic imports and require; reports exact file/line; runs within existing Node CI. | Enforce architectural boundaries on parsed source rather than text-only matches. Scope exclusions and alias resolution must be explicit; public app cannot acquire private writer authority by import. |
| 2 | `tests/ci-browser-tools.test.mjs` | `da568c35ff873a3dbe5d67103809fc19fca07807` | 3,815 | Installs Playwright and optional axe tooling in an isolated runner-temp directory and links only test/script node_modules. Confirms app dependency tree and lockfile remain unchanged; retired community browser workflow stays absent; viewport workflow uses the isolated tool installer. | Browser tooling must not mutate application dependency state. Keep tool versions pinned and isolated; do not restore retired workflows or use broad npm install in the app tree. |
| 3 | `tests/ci-bundle-baseline-resolve.test.mjs` | `0385981ce83832d852cc0cfae74895bf4fe90e82` | 4,842 | Resolves a prior main-push bundle artifact through bounded official GET resources. Expired/missing artifacts remain unavailable, malformed or duplicate artifacts fail closed, and optional compare steps do not replace existing audit/unit tests. Supports bounded CLI args without shell interpolation. | Missing history must not be treated as a zero-sized baseline. Artifact lookup is read-only, bounded and unambiguous; do not scrape repository-wide logs or use shell-composed arguments. |
| 4 | `tests/ci-continuous-benchmark-r2.test.mjs` | `b43e200d041048a8117e98437face70e5473f0a0` | 6,338 | Compares two five-run windows, measures queue/execution percentiles and uses exact bounded recent main-push runs. Insufficient comparable history, skipped/cancelled jobs and invalid timestamps remain unverified; requests are allowlisted GETs with limited concurrency and stable run order. | Do not invent zero duration or performance improvement from absent data. A benchmark is descriptive and does not become an automatic budget/deployment gate by itself. |
| 5 | `tests/ci-cross-browser-core.test.mjs` | `ca031c4ddedbe71599bebac26c753b85ba9362ce` | 2,149 | Requires an exact matrix of two browser engines, two routes and two viewports (eight observations); missing/duplicate observations, HTTP failures, layout corruption and measurement errors fail closed. Browser-specific overflow and JS errors remain observations; report does not claim production verification or approved baseline. | Partial matrix is not PASS. Separate observed browser behavior from production release approval; retired workflows remain retired. |
| 6 | `tests/ci-data-contract-r2.test.mjs` | `37d5b08f7b9d69bd1ef0f83681954fa2f2c79098` | 4,292 | Measures published projection contracts across seven availability states without provider calls or writes. Distinguishes zero from null, validates date/version metadata and exact unavailable reasons, rejects wrong storage keys/unexpected reads, and checks required projection IDs/cadence. | Synthetic contract measurements must not be called operational verification. Preserve zero/null distinction, exact status classes and read budget; projection mapping additions are allowed only while required IDs remain complete. |
| 7 | `tests/ci-eight-area-standard.test.mjs` | `522df93eddfa0661d040a3701b7c944f6c9cdb85` | 1,257 | Lists eight standard evidence areas—Lint, Type Check, Build, Unit, Integration, E2E, Security and Secret—and confirms their existing applicable CI sources without creating new workflows. Explicitly states CI evidence does not replace operational collection/publication/deployment certification. | A standards matrix is an evidence index, not a substitute for workflow results or operational receipts. Avoid adding duplicate workflows simply to fill a checklist. |
| 8 | `tests/ci-failure-log-diagnostics.test.mjs` | `063ab12764213d270cdeb6642b94003fae1bc996` | 7,094 | Classifies known failure signatures and extracts only the explicitly failed step from stored/deflated archives. Unknown, empty, ambiguous, malformed or oversized logs stay unclassified; raw excerpts/secrets are not returned, and unrelated successful-step logs cannot supply a diagnosis. | Diagnostics must identify failure scope without reproducing raw logs or secrets. Never guess a root cause when the signal is ambiguous, and never borrow evidence from another step. |

## Cross-file conclusions and reuse boundaries

1. **Architecture checks should validate dependency direction structurally.** Private PC Writer/Controller modules stay out of public runtime imports; the audit should parse import forms and report precise source location while retaining approved boundaries.
2. **CI toolchains should be isolated from application dependencies.** Pin browser tools in temporary runner storage and protect app lockfiles/dependency trees; retired workflows should remain retired.
3. **Historical baselines must be evidence-backed.** Missing/expired artifacts and insufficient comparable runs remain unavailable/unverified, not zero or artificial performance gains. Use bounded official read-only APIs.
4. **Cross-browser certification requires a complete observation matrix.** Keep browser/route/viewport results explicit and distinguish measured behavior from release approval or production verification.
5. **Projection contracts need deterministic status and read budgets.** Distinguish zero and null, preserve exact unavailable reasons, reject wrong keys and unexpected reads, and label synthetic checks as non-operational.
6. **CI evidence standards should reuse existing workflows.** A checklist aggregates applicable Lint, Type Check, Build, Unit, Integration, E2E, Security and Secret evidence; it does not create operational certification.
7. **Failure diagnosis must be evidence-scoped and secret-safe.** Read only the failed step, classify known signatures, keep unknowns unknown and never expose raw log content or secret-bearing excerpts.

These are reusable contracts observed in test sources. No CI workflow was run, browser matrix executed, bundle artifact fetched, benchmark submitted, projection endpoint called or production verification performed during this batch.

## Accounting and resume

- Previous cumulative count: **1,063 / 3,485 = 30.50%**, Controller 292 / Product 771.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8. Partial reads 0; unresolved paths 0.
- Exact-path matches against #6869's 231 returned comments: **0**.
- B75 Product baseline and B76–B164 consolidated index exact-path matches: **0**.
- New cumulative completed count: **1,071 / 3,485 = 30.73%**.
- New totals: Controller **292** / Product **779**; remaining **2,414**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch229 is static evidence only. No tests/scripts, DB/provider/API, CI, browser, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch230**. Preserve B75–229 source/ledger pins and exclude every previously indexed or mentioned path.
