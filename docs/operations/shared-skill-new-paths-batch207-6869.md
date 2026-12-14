# #6869 Shared skill survey — Batch207

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous completed batch: Batch206. Final ledger blob `a8b2273ae74abd19d3c2c2d6b86a5821045b9576`; cumulative 887/3,485 (25.45%), Controller 292 / Product 595.
- Static source/test-contract review only. No tests or scripts were executed. No DB/provider/API requests, PC access, production source changes, publication, installation, workflow or schedule/configuration changes were made.
- The inherited denominator remains 3,485 historical survey units and is not a live repository file count.

## Index/checkpoint and prior-path reconciliation

- Product B75 baseline index blob: `48222b8b519b559721101a99e4bd7ea01f05a78c`.
- Consolidated B75–B164 index: `docs/operations/survey-asset-index-b75-b164.json`, blob `88bf0d514330f701bf518785629468a825225d48`; Product baseline has 124 paths and the Product delta has 94 indexed asset entries.
- Checkpoint: `docs/operations/survey-index-checkpoint-b76-b164.json`, blob `2f3302d0303237eea28570b38c8d8693787b2f4a`; COMPLETE with 85 completed ledger records and matching consolidated indexBlobSha.
- Batch206 final ledger was re-fetched from the current control branch; blob `a8b2273ae74abd19d3c2c2d6b86a5821045b9576`, confirming Batch207 as the next batch.
- Product tree was pinned to `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree complete, truncated=false, 3,057 entries.
- Batch165–206 delta ledgers were each fetched from the control branch and their actual file paths extracted. The eight final selected paths had zero exact path matches across these 42 ledgers.
- Each final path exists in the pinned Product tree and is absent from the B75 Product baseline and the B76–B164 consolidated Product entries.
- Each complete source file was fetched twice from the fixed Product commit. Every second-read Blob SHA matched the first-read SHA. Failed or partial source reads: 0.
- Candidate selection was confined to Product tests; no previously credited path is counted again.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/asset-r10-release-cli-r1.test.mjs` | `254a6296ce3a62caadfb3fc8344315e1e5ef8d0c` | 1,389 | Checks that R10 release CLI runs only under an explicit command marker, including Windows drive/junction aliases; plain module imports and unrelated imported modules cannot accidentally trigger the legacy Writer entrypoint. | Entrypoint intent must be explicit and path normalization must account for Windows aliases. Importing a module is not permission to execute a release or mutate Writer state. |
| 2 | `tests/asset-r10-breadth-contract.test.mjs` | `a6cdedb5409f47c8d016450a76bbe1d414e0e9d5` | 1,109 | Paired breadth score requires at least 252 paired observations; reacts to index-return/participation divergence, neutralizes tied ranks and rejects missing, out-of-range or unpaired values. | Insufficient paired history returns null rather than a fabricated score; broad participation and index returns must remain aligned by observation. |
| 3 | `tests/company-stored-filing-source.test.mjs` | `3d84761dfbae60eed31c429834a0feb4209021b4` | 2,802 | Supplemental stored submissions indexes can add issuers while preserving baseline; same security resolving to multiple CIKs remains AMBIGUOUS; same issuer conflicting fiscal metadata is surfaced separately; exact identical identity metadata deduplicates; missing supplemental files do not block unrelated issuers. | Ticker/security identity and issuer CIK are distinct keys. Conflicting issuer metadata must not silently overwrite identity or fiscal calendar; supplemental-source failure should be isolated. |
| 4 | `tests/company-financial-history.test.mjs` | `cebccda11f78c06a1b1513dfe7e5a2d136f4aa25` | 3,552 | Builds company financial history using issuer identity and fiscal-year-end metadata; reconciles July YTD and derives Q4 only when source periods align; handles 52-week annual/quarterly and cumulative cash-flow periods; 53-week years do not invent unobserved quarter boundaries; rejects issuer mismatch or missing fiscal metadata; preserves legacy December adapter parity. | Reporting-period boundaries must be source-backed. Do not derive a synthetic quarter from incompatible fiscal periods or accept a mismatched CIK even when ticker labels look plausible. |
| 5 | `tests/inflation-research-release-calendar.test.mjs` | `4697a3acdd8ac9d717bc977ca2edd4d2d1e97c77` | 9,152 | Maps 16 research inputs to exact BLS/BEA/EIA/NYFed release events; selects the earliest future matching event; source failure/staleness preserves a previously verified future date only with an explicit last-confirmed label; missing/mismatched sources, expired events and malformed dates do not invent official dates; daily/spot and optional sources are distinguished. | A source being READY does not prove an event exists. Failure/staleness cannot be presented as a fresh official date; retained last-known dates must carry the correct degraded label and provenance. |
| 6 | `tests/ionq-financial-history-source.test.mjs` | `38faf6701be6ebde74dae76b1edae4ac25c165b0` | 2,092 | Source history keeps an older matching issuer vintage and excludes filings after the as-of date; rejects changed issuer identity, invalid dates and later contradictory comparative values. Fixture demonstrates public publication is not authorized merely by a successfully built source history. | SEC filing-time lineage matters: a later comparative filing must not silently rewrite what was known at an earlier as-of date. A source-history build is not a publication permit. |
| 7 | `tests/iran-r4-readonly-audit.test.mjs` | `fe6e0a32b09ff98f6682f0b695e7424f739b1e42` | 5,479 | Read-only audit separates 50 news queue items, 4 rule matches and 3 model decisions; empty ledger cannot create score/checkpoints or claim success; revision inventory excludes superseded events and separates independent coverage axes; approved command path writes only a TEMP report and cannot invoke scheduler/deployment actions. | Queue volume or one linked axis is not complete real-world coverage. Audit must not mutate DB, call the model, create scores or convert zero events into proof that an event did not occur. |
| 8 | `tests/market-calendar-issuer-alias-coverage.test.mjs` | `aff816db1d3bf04ab19ffb19c53cea9f35a43bc0` | 3,760 | Reports high-star forecast issuers that lack verified Korean-name mappings; deduplicates repeated days/share classes; ignores historical ticker names for current cohorts; distinguishes missing source name, issuer-name mismatch and unregistered ticker; verifies public Korean display resolution independently. | Review candidates are private/unverified and do not imply a public display mapping. Historical ticker aliases must not create false alerts for the current issuer; malformed private input is not READY. |

## Cross-file conclusions and reuse boundaries

1. **Entrypoint safety is separate from importability.** An R10 release CLI must require an explicit marker and canonical path handling; a module load or unrelated caller must not start Writer behavior.
2. **Scoring requires paired, sufficient evidence.** Breadth inputs need aligned observations and a minimum 252-point history. Null, missing or unpaired values must not be filled to manufacture a score.
3. **Issuer identity, security identity and fiscal calendar are different dimensions.** CIK conflicts remain ambiguous; fiscal metadata conflicts must be surfaced independently; supplemental index failures should not poison unrelated issuer records.
4. **Financial periods follow filed boundaries, not convenient calendar arithmetic.** YTD-to-quarter derivation is allowed only when the relevant filing periods reconcile. 53-week years and incompatible fiscal calendars must not acquire invented quarter endpoints.
5. **Release dates are source-event matches, not generic calendar guesses.** READY source state without a matching future event is NO_CONFIRMED. A previously verified future event can be retained during a failure/stale window only with explicit last-confirmed labeling.
6. **PIT financial history must exclude future filings and preserve the correct issuer.** Later comparative values may be useful for current restated history but cannot overwrite an earlier as-of vintage without provenance.
7. **Read-only audits report evidence coverage, not inferred reality.** Queue, accepted rule matches, model decisions, verified axes and missing independent inputs remain separately counted. Empty data is not a successful audit or proof of no activity.
8. **Name resolution is a separate public-display gate.** Unmapped or conflicting issuer labels are private review candidates, not automatic public display aliases.
9. Findings are static source/test-contract observations. No test suite was run, runtime behavior was not reproduced, and no live provider/DB/PC result is claimed.

## Accounting and resume

- Previous cumulative count reused: **887 / 3,485 = 25.45%**, Controller 292 / Product 595.
- New full-source reviews: **8 Product paths**, each with two matching Blob SHA reads; partial reviews 0; unresolved selected candidates 0.
- Exact path matches across B75 Product baseline, B76–B164 consolidated index and B165–B206 delta ledgers: **0**.
- New cumulative completed count: **895 / 3,485 = 25.68%**.
- New totals: Controller **292** / Product **603**; remaining **2,590**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch207 is static evidence only. No tests/source scripts, DB/provider/API, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch208**. Preserve B75–207 source/ledger pins and exclude every previously indexed or mentioned path.
