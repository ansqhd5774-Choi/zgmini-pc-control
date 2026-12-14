# #6869 Shared skill survey — Batch233

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch232 commit: `ecbe4565b3be691e494cada904af31a6572c531c`.
- Previous Batch232 ledger blob: `a375ac2d7eeb37366f02865ca2b6e06ca5339708`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Product recursive tree: 3,057 entries; `truncated=false`.
- Previous cumulative count: 1,095 / 3,485 = 31.42%, Controller 292 / Product 803.
- Eight complete Product test-contract files were reviewed in full. Each was fetched twice from the fixed Product commit; repeated Blob SHA values matched 8/8 and each matched its pinned recursive tree blob SHA.
- Static source/test-contract analysis only. No tests/scripts, browser harness, CI workflow, build, provider/API/database call, PC access, production change, installation, publication, workflow or schedule/configuration change was performed.
- Denominator remains the inherited 3,485 historical survey units, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch232 ledger at pinned branch HEAD and confirmed its Blob SHA `a375ac2d7eeb37366f02865ca2b6e06ca5339708`.
- Confirmed the dedicated control branch still points to Batch232 commit `ecbe4565b3be691e494cada904af31a6572c531c`, whose parent is Batch231 commit `e50a045868f927a3a805aa9dc2f3d4ca62aaa6de`.
- Re-fetched B75 baseline / B76–B164 consolidated index. Product baseline has 124 paths; consolidated index has 183 verified asset versions, 0 UNKNOWN, and 218 unique verified Product paths including the baseline. Consolidated index Blob SHA: `88bf0d514330f701bf518785629468a825225d48`.
- Re-fetched all 235 #6869 issue comments. All eight selected exact paths have zero matches in the comment bodies.
- All eight selected paths exist in the pinned Product tree, and all are absent from B75 Product baseline, B76–B164 consolidated Product entries, and the complete #6869 comment set. Exact-path duplicates: 0.
- Two-fetch source SHA verification: 8/8 matched; tree SHA verification: 8/8 matched; partial/failed reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/about-intro-bootstrap-r6.test.mjs` | `0e02bc66a543e7e46c24350a5336ec0b71b9d831` | 3,371 | Parser-time bootstrap opens the introduction dialog before React hydration, carries dismiss/hide decisions across hydration, and preserves Escape/backdrop close behavior when storage is denied. Tests session dismissal, seven-day hide, and listener cleanup after close. | Reusable pre-hydration state handoff. Keep the storage-denied fallback and avoid hydration reopening a dialog already dismissed by the user. Test uses VM/source fixtures, not a live browser session. |
| 2 | `tests/animation-progress-r1.test.mjs` | `21a83a354c522c0df8d306264a31a7bd684eae0b` | 1,053 | Pure progress calculation clamps to [0,1], retains proportional progress inside the interval, and anchors animation start to the first requestAnimationFrame timestamp. | Reusable deterministic time/progress primitive. Do not anchor animation to an earlier performance.now timestamp that predates the first RAF callback. |
| 3 | `tests/breadcrumb-seo-r2.test.mjs` | `b8b2ee85c65799d643ba3ba6de8bb8b65294ae41` | 1,378 | Shared two-level BreadcrumbList JSON-LD is linked from WebPage JSON-LD and inherited by shared detail, guide, sector and About pages. | Reusable centralized structured-data contract; keep the canonical page URL, stable hierarchy and position ordering consistent across page types. |
| 4 | `tests/canonical-https-redirect-r1.test.mjs` | `7f363248698fbe43cc281efed06155da064bd9a8` | 1,325 | Raw worker issues 308 only for HTTP on the canonical host, preserves exact path/query, leaves canonical HTTPS and noncanonical hosts untouched, and performs the redirect before framework routing. | Reusable edge middleware/host-allowlist pattern. Do not redirect preview, migration or arbitrary noncanonical hosts. |
| 5 | `tests/chart-tooltip-unique.test.mjs` | `971d7db79bdd38714e16f28b31962ec200118ff6` | 2,136 | Tooltip projection deduplicates repeated series points for the same theme, retains different IDs even when labels match, keeps finite actual score values, and leaves the original chart payload unchanged. | Reusable presentation projection. Deduplication identity must not collapse distinct entities that happen to share a label; missing/non-finite values are not displayable scores. |
| 6 | `tests/ci-accessibility-axe.test.mjs` | `8eba2e69dde6fbcaf13f7ff4e9188a7267b2554a` | 3,105 | Axe summary retains rule ID, impact and affected-node counts only; excludes selectors, HTML and PII; reports incomplete scans as unverified; requires the fixed mobile/desktop viewport set and standard WCAG tags. | Reusable privacy-preserving test-report schema. Zero violations is a measured zero; incomplete is not PASS. Report status is `OBSERVED_ONLY_NO_GATING`, not an approved production gate. |
| 7 | `tests/ci-bundle-size.test.mjs` | `d23daf7659c6cb043370fcfcb812225f6e383beb` | 5,642 | Bundle collector measures produced JS/CSS only, records raw/gzip sizes and SHA-256, rejects missing asset types and symlinks, and compares exact byte deltas. Missing/corrupt/incomparable baselines remain explicit states rather than synthetic zero or percentage improvements. Existing Node CI wiring measures after build and uploads a seven-day artifact. | Reusable reproducible build-artifact measurement and baseline comparison. No fabricated budget; exclude maps/unrelated files. Workflow wiring was inspected statically; CI was not run. |
| 8 | `tests/ci-cross-browser-core.test.mjs` | `ca031c4ddedbe71599bebac26c753b85ba9362ce` | 2,149 | Cross-browser report finalizer requires exactly Firefox/WebKit × two routes × two configured viewports (eight observations); missing, duplicate or malformed observations fail closed. Overflow and JS errors remain measured observations; report keeps `productionVerified=false` and `baselineStatus=NOT_APPROVED`. | Reusable fixed-matrix evidence contract. The report finalizer does not itself prove browser execution or production correctness; observations must not be promoted to PASS without separate execution evidence. |

## Cross-file conclusions and reuse boundaries

1. **Pre-hydration UI state must survive hydration without resurrecting dismissed UI.** A native/parser-time bootstrap can bridge early interaction and client hydration; storage denial must not disable basic close behavior.
2. **Time-dependent UI should use an explicit clock input.** First-RAF anchoring and bounded progress make animation deterministic and prevent delayed first frames from shifting the duration.
3. **SEO structured data benefits from one shared contract.** A shared BreadcrumbList/WebPage relationship reduces page-specific drift, provided canonical identity and hierarchy remain stable.
4. **Canonical redirects belong before application routing and must be host-scoped.** Preserve path/query and avoid sending noncanonical preview hosts to the production origin.
5. **Chart tooltip aggregation is a projection, not a mutation.** Deduplicate repeated series for the same entity while retaining distinct entity identity and actual finite values.
6. **CI evidence needs privacy and uncertainty semantics.** Accessibility reports should omit raw selectors/HTML and retain incomplete as unverified; bundle reports should expose missing/incomparable baselines rather than inventing deltas.
7. **Cross-browser evidence requires complete, fixed matrices.** Missing/duplicate/corrupt observations block report finalization, while a valid fixture report remains only observed evidence until an approved baseline and real execution exist.

These contracts are reusable patterns observed in Product test sources. They are not evidence of live accessibility scans, live browser execution, current bundle sizes, production SEO validation or deployed redirect behavior.

## Accounting and resume

- Previous cumulative count: **1,095 / 3,485 = 31.42%**, Controller 292 / Product 803.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8 and pinned tree SHA matches 8/8. Partial reads 0; unresolved paths 0.
- Exact-path overlap with B75 Product baseline: **0**.
- Exact-path overlap with B76–B164 consolidated Product entries: **0**.
- Exact-path matches against #6869's 235 returned issue comments: **0**.
- New cumulative completed count: **1,103 / 3,485 = 31.65%**.
- New totals: Controller **292** / Product **811**; remaining **2,382**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch233 is static evidence only. No tests/scripts, browser/CI execution, database/provider/API calls, PC access, production change, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch234**. Preserve B75–233 source/ledger pins and exclude every previously indexed or mentioned path.
