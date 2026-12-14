# #6869 Shared skill survey — Batch227

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch226 final correction commit: `7d78880f478faf746bfab1e12809d66f154f21e2`.
- Previous Batch226 final ledger blob: `8bf6eb3aa313294f89c72c4fba2dac1905ecf2aa`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous cumulative count: 1,047 / 3,485 = 30.04%, Controller 292 / Product 755.
- Eight complete Product test-contract files were inspected. Each was fetched twice from the pinned Product commit; repeated Blob SHA values matched 8/8.
- Static source/test-contract review only. No tests/scripts were executed; no provider/API/database calls, PC access, production changes, publication, installation, workflow or schedule/configuration changes.
- Denominator remains the inherited 3,485 historical survey units, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch226 final ledger blob `8bf6eb3aa313294f89c72c4fba2dac1905ecf2aa`; control branch HEAD before Batch227: `7d78880f478faf746bfab1e12809d66f154f21e2`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Product baseline contains 124 paths. Consolidated index blob: `88bf0d514330f701bf518785629468a825225d48`. Checkpoint blob: `2f3302d0303237eea28570b38c8d8693787b2f4a`.
- Retrieved all 229 #6869 issue comments. Selected exact-path comparisons against returned comment bodies: 0.
- Product source tree at pinned commit: 3,057 entries; recursive listing `truncated=false`.
- All eight selected paths exist in the pinned Product tree and are absent from B75 Product baseline, B76–B164 consolidated index and all 229 returned issue-comment bodies. Exact-path duplicates: 0.
- Two-fetch source SHA verification: 8/8 matched; partial/failed selected reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/w01-census-m3-archive-headers-readonly.test.mjs` | `00c2ed514c4b5c625f0624fb41cc1b92722efd5e` | 4,449 | Inspects archived Census M3 headers only, distinguishing compatible/incompatible schemas and missing years without reading observation values, calling providers or writing files. Verifies archive SHA, rejects symlink redirection, arbitrary paths, duplicate years and unpinned writer roots. | Header diagnostics are not collection success or observation verification. Keep scan scope fixed, use content hashes and path containment, and never expose private paths or values. |
| 2 | `tests/w01-census-m3-dual-schema-readback.test.mjs` | `2d979ec06573be857c0f3339b2beda8fd2bee6e6` | 4,388 | Attempts the two approved Census year schemas with a fixed two-GET cap each; requires matching observations and successful readback. If both schemas fail or return no matching rows, it preserves last-good data/timestamp, archives failed raw responses and returns failure rather than UNCHANGED. | Failed new input must not overwrite valid prior source or refresh its freshness timestamp. An empty/mismatched result is not an unchanged successful collection. |
| 3 | `tests/w01-inflation-a408-last-good-real-files.test.mjs` | `c9c9cffde84c43956aea10277484dcdc67218d72` | 8,607 | Exercises real private six-file candidate inputs through preview, Writer and D1 readback. A damaged CPI series or complete upstream outage preserves last-good observations rather than manufacturing current values. | The fallback boundary is the exact previously stored source file/observation. Partial input damage cannot be hidden by re-labeling the full set fresh or successful. |
| 4 | `tests/w01-inflation-bls8-partial-recovery.test.mjs` | `6b0e33778750819195d13107103ab539a0fa3957` | 7,335 | Requires strict eight-series initial import; later partial refresh keeps healthy series while quarantining malformed/missing series at their original months. Duplicate month/provider rows do not overwrite last-good values; corrupt initial responses write nothing; corrupted stored months stop before quota/API use. | Initial completeness and later partial recovery are different states. Preserve per-series source timestamps and exact prior bytes; never synthesize values or use corrupted local state to justify provider consumption. |
| 5 | `tests/w02-fomc-official-2027-onepass.test.mjs` | `9b984968806b25285a479fb51bfb8524474d19f5` | 3,197 | Uses the official Federal Reserve FOMC calendar endpoint, validates response status/redirect/URL and hashes bounded HTML before the real parser extracts the 2027 meeting dates. The test is explicitly source/calendar-client only, not a PC Writer or database operation. | Official event parsing should be source-pinned, redirect-aware and bounded. A parser test or source fetch does not itself authorize PC collection, persistence or publication. |
| 6 | `tests/w05-run-local-staged-sidecars-r1.test.mjs` | `5b39dce9461f9698eeb06f8791390ff3d3e97207` | 2,011 | Confirms W05 sidecar dispatch is inside the existing Writer publication block, invokes the existing Writer path, handles three independent sidecar keys and tracks each attempt separately. It does not add a separate worker/process or bypass current publication gating. | Staged sidecars must reuse the owning Writer and remain behind its publication gate. Independent result tracking is not independent authority to write. |
| 7 | `tests/w06-readback-evidence-reconcile-r1.test.mjs` | `a7d1a9dd2e73a894f2e5c60c1902e2a8442a4a60` | 6,020 | Purely reconciles supplied SQLite/D1 source evidence for exact current 1D/1W observations and chart points. Requires complete newest daily/weekly archives, matching source values and valid ranges; rejects duplicate/conflicting dates, sampled/fabricated candles, PC checkedAt metadata, and collapsing one observation into a minute trend. No mutation or provider calls are allowed. | Display equality is not source equality. Keep acquisition verification separate from mathematical reconciliation; one source point cannot establish a trend, and check timestamps cannot replace observation provenance. |
| 8 | `tests/writer-stage-timing-r1.test.mjs` | `5cb4276cad0e97b535d91e9b20d34fa171e7f371` | 3,499 | Records monotonic per-attempt timings, groups computation and D1/publication stages, bounds slowest samples and category names, and redacts credential-like stage labels. Timing output does not change normal/failed result contracts and cannot veto successful calculations. | Timing is observational metadata, not a correctness or authorization gate. Bound cardinality, redact identifiers/secrets and label the measurement scope accurately. |

## Cross-file conclusions and reuse boundaries

1. **Archive header validation and observation validation are separate.** A structurally compatible archive only proves header shape; collection freshness and observed data require separate successful validation.
2. **Last-good recovery must be exact and conservative.** Preserve the prior bytes, values and timestamps for failed/missing series; do not relabel old data as current or treat an empty response as a successful no-op.
3. **Partial recovery should be per series.** Initial completeness is strict, while later refresh may retain valid siblings and quarantine only damaged series with original observation/source timestamps.
4. **Official release parsing is a source-contract layer.** Pin the canonical endpoint, verify HTTP/redirect behavior and bound source content before parsing; source-only tests do not authorize operational persistence.
5. **Staged Writer sidecars must remain within the existing owner and publication gate.** Separate keys and result records do not justify a new process or bypass of publication authority.
6. **Readback evidence must match actual source values, time and full range.** Equal displayed rounding, PC check time or a single point cannot substitute for source-level daily/weekly observations and their provenance.
7. **Timing instrumentation must remain nonblocking and privacy-safe.** Preserve result contracts, bound output and avoid credential-bearing labels; stage timing alone cannot prove success or failure.

These are reusable contracts observed in test sources. No Census collection, BLS request, FOMC fetch, inflation publication, Writer sidecar dispatch, SQLite/D1 operation or PC access was performed during this batch.

## Accounting and resume

- Previous cumulative count: **1,047 / 3,485 = 30.04%**, Controller 292 / Product 755.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8. Partial reads 0; unresolved paths 0.
- Exact-path matches against #6869's 229 returned comments: **0**.
- B75 Product baseline and B76–B164 consolidated index exact-path matches: **0**.
- New cumulative completed count: **1,055 / 3,485 = 30.27%**.
- New totals: Controller **292** / Product **763**; remaining **2,430**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch227 is static evidence only. No tests/scripts, DB/provider/API, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch228**. Preserve B75–227 source/ledger pins and exclude every previously indexed or mentioned path.
