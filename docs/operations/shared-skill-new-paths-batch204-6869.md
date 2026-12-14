# #6869 Shared skill survey — Batch204

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous completed batch: Batch203. Ledger blob `b6d951e251459274d5629bbdfe051b2cad382b38`; cumulative 863/3,485 (24.76%), Controller 292 / Product 571.
- This batch is static source/test-contract review. No tests or scripts were executed. No DB/provider/API calls, PC access, production source changes, publication, installation, workflow or schedule/configuration changes were made.

## Index/checkpoint and prior-path reconciliation

- Product B75 baseline index: `docs/operations/shared-skill-product-index-batch75-6869.json`, blob `48222b8b519b559721101a99e4bd7ea01f05a78c`.
- Consolidated B75–B164 index: `docs/operations/survey-asset-index-b75-b164.json`, blob `88bf0d514330f701bf518785629468a825225d48`. Its Product baseline has 124 paths and its Product delta has 94 indexed asset entries.
- Checkpoint: `docs/operations/survey-index-checkpoint-b76-b164.json`, blob `2f3302d0303237eea28570b38c8d8693787b2f4a`; COMPLETE with 85 completed records and indexBlobSha matching the consolidated index.
- Product tree was pinned to `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; candidates were selected only after excluding B75 baseline paths, B76–B164 indexed paths, and paths already mentioned by the B165–B203 batch records.
- The B165–B203 delta ledgers were fetched and checked in three bounded groups. The eight final candidate paths below had zero exact-path matches across those 39 ledgers. No fetch errors occurred.
- Three initially considered candidates were explicitly rejected after ledger-level reconciliation: `tests/credit-risk-full-parity-r2.test.mjs` (already recorded in B191), `tests/composite-observed-archive-r1.test.mjs` (B194), and `tests/earnings-bea-unit-nipa-archive-r1.test.mjs` (B201). `tests/d1-publication-transport-recovery.test.mjs` was also rejected after detection in B192. These receive no new credit.
- The replacement `tests/asset-r10-alpaca-source-exclusion.test.mjs` was checked across B165–B203 with zero exact-path matches.
- No previously credited source/test path is counted again.

## Full-source review register

All eight files were fetched from the pinned Product commit. Each was fetched a second time; all second-read Blob SHAs exactly matched the first-read SHA.

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/cnn-observed-archive-r1.test.mjs` | `a9601e125599fbc015be5fe2bdc323c89c7f9f4c` | 28,761 | Verified CNN observations are archived by their actual timestamps; duplicate polling is idempotent; real value changes survive; 1Y sampling is bounded while preserving endpoints/extrema; archive publication uses D1 readback; late observations do not regress current output; current and archive writes use source-aware CAS/readback safeguards. | Do not synthesize quarter-hour points or advance current output when archival fails. Equal-time/body conflicts, malformed or duplicate readback rows, and ambiguous preimages stop publication. Test contract only; no live D1 validation was performed. |
| 2 | `tests/collection-recovery-policy.test.mjs` | `87ebc0382f6c8edbe6f6a8e9cc1d1046213f479c` | 8,276 | Distinguishes retryable provider collection failures from parse, database, auth, quota and publication failures; bounded per-job recovery tracks failures and clears on actual success; scheduler prioritizes recovery within its existing rate limits; event diagnostics retain only approved provider/stage/status fields. | Do not create generic communication alerts or fake success for non-retryable failures. Raw/private diagnostic values are excluded. Temporary filesystem fixtures are part of the test source, not evidence of execution in this survey. |
| 3 | `tests/employment-r6-claims-pit-recovery.test.mjs` | `e9000d757d43b881b7abeb727823d8cca6a976e9` | 14,897 | Audits missing CURRENT/HISTORY keys separately from revision conflicts; checks timestamped source metadata, future availability/retrieval, 51-state completeness, 600-week history, zero versus NULL/blank, and deterministic equal-time conflict handling. | Missing history is not repair authorization. Unproven or future-dated metadata and conflicting revisions remain HOLD/PARTIAL; no provider calls, operational writes or source mutation are authorized by the audit. |
| 4 | `tests/iran-news-source-rights-r2.test.mjs` | `7839fcf899c4d0e8937de118d97c7084d1294b5f` | 6,393 | Checks per-source rights approval, exact policy attribution, canonical host/domain validation, source-specific UN/BBC conditions, legacy GOV.UK compatibility, reviewed-input retention and stored public-reader behavior. | Rights eligibility must be source-specific; fake domains, missing/future reviews, invalid attribution and explicit private flags fail closed. Successful fixture rendering is not a blanket copyright/license determination for unreviewed sources. |
| 5 | `tests/inflation-a407-integrity-readonly.test.mjs` | `10a93c87e2dae461d1f337f054dcfeec64a5c56d` | 12,591 | Validates canonical path and symlink boundaries, immutable PIT snapshot and every chunk SHA, compatibility with the existing history-store writer plan, private archive integrity, and fail-closed behavior for missing or tampered source evidence. Fixtures assert zero provider calls, D1/SQLite/operational writes and task/source changes. | Digest validity must cover both snapshot envelope and each stored chunk. A missing private archive is not proof of a clean audit; never infer PASS or repair it. The SQLite/WAL scenarios are static test definitions, not an executed DB audit. |
| 6 | `tests/asset-r10-pit-identity-audit-r1.test.mjs` | `399acd6e2d7403e29fdd6a3a4daec8bfefbdb407` | 11,146 | Audits time-effective security identity around corporate actions using dated ticker/CUSIP boundaries; distinguishes pre-merger identity, first-trading-day and rename/backcast periods; checks universe drift, duplicate membership and deterministic fingerprints. | PIT identity labels are research diagnostics, not membership repair or production promotion. Even a synthetic 501-date match cannot override official membership/source gates; no provider, PC or D1 writes. |
| 7 | `tests/company-financial-history-public.test.mjs` | `224f199c6f03aa319e397294b491731c76a73226` | 8,776 | Checks reported fiscal periods and source-backed quarterly/annual values, rejects unsupported EPS arithmetic and wrong issuer/source, preserves canonical IONQ wrapper compatibility, and validates issuer-keyed stored-only public readers with malformed-body/timestamp and no-expiry cases. | Derived quarterly values must be traceable to exact prior/current reported periods. Public projections omit private context and reject cross-issuer reuse; no public endpoint was called. |
| 8 | `tests/asset-r10-alpaca-source-exclusion.test.mjs` | `318999058db730a7e46f428e9c65bac17fc2e91a` | 2,367 | Checks that the R10 direct collector reports user exclusion without provider calls or collection state writes; rejects Alpaca and unapproved replacement sources; prevents legacy Alpaca inputs from release and automatic Core dispatch/health scheduling. | Explicit source exclusion is an allowlist boundary, not a fallback invitation. No collector or schedule was executed or changed. |

## Cross-file conclusions and reuse boundaries

1. **Stored evidence has to be independently read back.** CNN/D1 archive paths, immutable BEA/PIT archives and public company-history readers require exact source identity, digest/body and metadata checks; a write response alone is insufficient.
2. **Ambiguous writes and conflicts must not be blindly replayed.** CAS, equal-time body checks and readback determine whether a result is verified; a changed preimage or unknown outcome must stop or be reconciled rather than overwritten.
3. **Historical validity is a provenance problem, not merely a value problem.** Employment PIT and R10 security identity show why future timestamps, issuer/ticker changes, universe membership or incomplete history cannot be inferred from numeric continuity.
4. **Recovery must be failure-class aware.** Provider transport failures eligible for bounded retry are distinct from parsing, authentication, quota, database and publication failures. Only evidence-backed retry conditions should enter the recovery lane.
5. **Rights and source exclusion are explicit controls.** News source rights and Alpaca source retirement demonstrate that source inclusion requires affirmative policy approval; neither is safely inferred from data availability.
6. These are source/test-contract observations only. Runtime defects were not reproduced and all test assertions remain unexecuted in this task.

## Accounting and resume

- Previous cumulative completed count reused: **863 / 3,485 = 24.76%**, Controller 292 / Product 571.
- New full-source reviews: **8 Product paths**, all with two matching Blob SHA reads; exact-path matches across B75 baseline, B76–B164 consolidated index and B165–B203 delta ledgers: **0**.
- New cumulative completed count: **871 / 3,485 = 24.99%**.
- New totals: Controller **292** / Product **579**; remaining **2,614**.
- The denominator remains the inherited historical survey population, not a fresh current repository file count.
- Batch204 is static evidence only. No tests/source scripts, DB/provider/API, PC, production source, publication, installation or schedule/configuration changes.
- Next: **Batch205**. Preserve B75–B204 source/ledger pins and exclude all paths previously mentioned or indexed.
