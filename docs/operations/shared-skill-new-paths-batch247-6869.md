# #6869 Shared skill survey — Batch247

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch246 commit: `7af0a3069f51d5f24dabb864a67c94d3bfdb7e2d`.
- Previous Batch246 ledger blob: `43db0575249877295fe5907c59dfef1a3c8767a3`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Product recursive tree: 3,057 entries; `truncated=false`.
- Previous cumulative count: 1,207 / 3,485 = 34.63%, Controller 292 / Product 915.
- Eight complete Product test-contract files were inspected. Each was fetched twice at the fixed Product source commit; repeated Blob SHA values matched 8/8 and matched the pinned recursive tree SHA 8/8.
- Static source/test-contract review only. No tests/scripts, external provider calls, Cloudflare requests, PC access, DB/D1/API operations, production edits, publication, installation, workflow or schedule/configuration changes.
- Denominator remains the inherited historical survey population of 3,485, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch246 ledger; exact Blob SHA: `43db0575249877295fe5907c59dfef1a3c8767a3`.
- Confirmed dedicated control branch HEAD: `7af0a3069f51d5f24dabb864a67c94d3bfdb7e2d`.
- Re-fetched B75 Product baseline (124 paths) and B76–B164 consolidated index, Blob SHA `88bf0d514330f701bf518785629468a825225d48`.
- Re-fetched all 249 #6869 issue comments and Batch237–246 delta ledgers. All eight selected exact paths have zero matches in the issue comments and inspected delta ledgers.
- The eight selected paths are absent from B75 Product baseline and B76–B164 consolidated index.
- Product recursive tree at the fixed source commit is complete (`truncated=false)); all eight selected paths exist in the pinned tree.
- Exact-path duplicates against B75 baseline, B76–B164 consolidated index, issue comments and Batch237–246 delta ledgers: 0.
- Two-fetch source Blob SHA verification: 8/8; pinned recursive tree SHA verification: 8/8; partial/failed selected reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/alpaca-quota-protection.test.mjs` | `ef5ad7cf228cbe960a7288c7eee3181b4da73db4` | 10,739 | Exercises provider URL host matching, Alpaca reservation thresholds, shared quota ledger across independent instances and real OS-process concurrency, observe/enforce modes, retired-provider denial before reservation, and separation of the Alpaca reservation lock from the Core cycle lock. Retired collector cases preserve checkpoint/progress and make zero fetch calls even when quota state would otherwise be relevant. | Reusable host-identity, quota reservation and no-call retirement guard. Never trust suffix lookalike hosts, exceed the enforced budget, reclaim a live owner's lock, or revive a retired provider path through an alternate mode. Fixture thresholds are not permission to call Alpaca or alter an approved provider contract. |
| 2 | `tests/api-connection-privacy-boundary.test.mjs` | `abdc6e544d19d6cc1c6261c5b7c255215b7bad39` | 5,692 | Public API health routes consume a sanitized allowlist projection. Raw provider host, endpoint evidence, token, reason, request counts and event-status details are excluded. Partial historical host totals remain UNKNOWN/UNVERIFIED; aggregate counts are exposed only when the source explicitly proves a complete active API inventory. D1-unavailable response contains neutral aggregates only and uses no-store. | Reusable public/internal projection boundary. A private host inventory or partial denominator cannot be exposed as a verified aggregate; only explicit active-inventory proof permits counts. Do not infer route health or expose underlying diagnostics. |
| 3 | `tests/asset-r10-pit-identity-audit-r1.test.mjs` | `399acd6e2d7403e29fdd6a3a4daec8bfefbdb407` | 11,146 | Audits time-effective historical security identity labels using CUSIP, ticker transition and effective trading dates. Distinguishes legacy PARA from post-merger PSKY identity and later rename boundaries. Synthetic 501-date weekday fixtures intentionally do not reconstruct NYSE holidays or prove an approved artifact's actual date set. Even exact synthetic membership match returns audited-not-promotable and asserts zero PC/D1 writes/provider calls. | Reusable effective-dated identity and survivorship/PIT audit. A ticker rename cannot be retroactively applied; exact synthetic overlap is not production evidence and cannot promote membership. Require original approved raw date/universe artifact before any real-world conclusion. |
| 4 | `tests/census-failure-diagnostic.test.mjs` | `99a2c757463211cc186b4d0df71278e8a7f02b71` | 959 | Converts a Census timeout into a structured diagnostic containing dataset, category and network code, while omitting the request URL, query string and API key from persisted JSONL. | Reusable minimum safe provider failure record. Preserve enough categorical context to diagnose the failing dataset without retaining secret-bearing URLs or raw credential material. |
| 5 | `tests/cloudflare-active-build-source-readonly-r1.test.mjs` | `ed5971695e8f5a7466f33cab360b0a4d447a2304` | 6,626 | Reconciles every active traffic version against an exact target commit, stable deployment snapshot and expected bound domain. Rejects mixed/rollback traffic, missing build metadata, wrong repository, failed build, invalid traffic percentages, duplicate versions, domain mismatch, permission errors and deployment change during the read. The handler fixture specifies four fixed GETs with redirect:error/cache:no-store and asserts zero operational/D1 writes/provider calls. | Reusable deployment-source readback proof with before/after stability check. One matching build is insufficient when traffic is split; permissions/metadata/domain or deployment drift leave the result UNVERIFIED. Source test fixtures do not prove a live Cloudflare deployment and do not authorize deployment or rollback. |
| 6 | `tests/cnn-period-source-precedence-r4.test.mjs` | `a353568d5c52d7cc9859ff8f73544f44dfaf875c` | 5,482 | Extracts the actual CNN panel useMemo selection logic. Genuine CNN observedAt timestamps and archived/sidecar records drive 1D/1W/1M/3M history; later authentic source observations override same-time PC checks, and PC checkedAt values do not create chart points or synthetic trends. Real zero scores are retained. | Reusable observation-time versus check-time separation and deterministic source precedence. A PC refresh/check is not a market observation; do not fabricate a point or trend from checkedAt, and preserve real zero values. |
| 7 | `tests/collection-failure-diagnostic.test.mjs` | `ff047a1cca71b77f1f3bcc9b84af439ba9a7546e` | 2,287 | Sanitizes collection exceptions to safe error name/code plus repository-relative module/line/column; strips raw message, credential-bearing URL, local absolute path and untrusted stack values. Collection events retain only validated cycle identity for failed or successful runs. | Reusable safe error-location projection. Diagnostics should keep actionable source coordinates while rejecting arbitrary names/codes, local machine paths, tokens and raw exception strings. |
| 8 | `tests/company-stored-registry-readonly.test.mjs` | `385490aa05e9845d73c2568981c5acb30fe56528` | 2,469 | Reads only the exact existing retained submissions root, excludes unrelated files, reports unsafe entries and ambiguous exchange identities, and preserves file listing/bytes. Missing input root is not created. Result explicitly reports CURRENT_READBACK_ONLY, no historical receipt inspection, publication disallowed and zero provider calls. | Reusable exact-root read-only inventory with no side effects. Current filesystem presence is not historical receipt proof or publication authorization; never create missing roots, follow unsafe entries or expand the input scope by guessing. |

## Cross-file conclusions and reuse boundaries

1. **Provider quota is a shared cross-process resource.** Match the exact provider host, reserve through a shared ledger, protect locks by owner identity, and preserve hard no-call behavior for retired providers. A per-process counter is not sufficient for concurrent collectors.
2. **Public health data is a narrow projection, not a mirror of internal diagnostics.** Maintain separate evidence scopes and denominators; partial or stale host inventories remain unknown, and secret-bearing endpoint detail never reaches public output.
3. **Point-in-time security identity is effective-dated.** Ticker/CUSIP transitions and later renames must use the actual trading-date boundary. Synthetic weekday grids cannot substitute for official exchange-calendar dates or a pinned raw universe artifact.
4. **Safe diagnostics preserve category and location, not secrets.** Persist dataset/provider code or repository-relative source location while dropping URL queries, tokens, raw bodies, arbitrary stack text and local filesystem paths.
5. **Deployment proof must cover all active traffic and read consistency.** Verify every traffic version, exact source commit, build outcome, repository and domain, and detect deployment movement during the read. Missing permission or ambiguous metadata is UNVERIFIED, not PASS.
6. **Observation clocks must not be substituted.** CNN observedAt is source evidence; PC checkedAt is merely a check timestamp. Preserve source-time ordering and zero observations without inventing chart samples.
7. **Read-only inventories do not create authority.** Exact-root current readback is not historical receipt evidence, approval or publication permission; absent input remains absent.

These are static test-source contracts. No Alpaca/Census/Cloudflare provider request, D1 read/write, PC operation, actual exchange-calendar reconstruction, live CNN observation check, deployment inspection, historical receipt audit or production publication was performed in this batch.

## Accounting and resume

- Previous cumulative count: **1,207 / 3,485 = 34.63%**, Controller 292 / Product 915.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8 and pinned tree SHA matches 8/8. Partial reads: 0; unresolved selected paths: 0.
- Exact-path matches against B75 Product baseline: **0**.
- Exact-path matches against B76–B164 consolidated index: **0**.
- Exact-path matches against all 249 returned #6869 issue comments: **0**.
- Exact-path matches against Batch237–246 delta ledgers: **0**.
- New cumulative completed count: **1,215 / 3,485 = 34.86%**.
- New totals: Controller **292** / Product **923**; remaining **2,270**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch247 is static evidence only. No tests/scripts, external provider/Cloudflare requests, PC access, DB/D1/API operations, production edits, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch248**. Preserve B75–247 source/ledger pins and exclude every previously indexed or mentioned path.
