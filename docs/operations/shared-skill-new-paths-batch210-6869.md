# #6869 Shared skill survey — Batch210

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous completed batch: Batch209. Ledger blob `ba1f93b4ca95e38668002976df53aa1865f93708`; cumulative 911/3,485 (26.14%), Controller 292 / Product 619.
- Static source/test-contract review only. No tests or scripts were executed; no DB/provider/API requests, PC access, production source changes, publication, installation, workflow or schedule/configuration changes were made.
- The inherited denominator remains 3,485 historical survey units, not a live repository file count.

## Index/checkpoint and prior-path reconciliation

- Product B75 baseline index blob: `48222b8b519b559721101a99e4bd7ea01f05a78c`.
- Consolidated B75–B164 index: `docs/operations/survey-asset-index-b75-b164.json`, blob `88bf0d514330f701bf518785629468a825225d48`; Product baseline has 124 paths and Product delta has 94 indexed entries.
- Checkpoint: `docs/operations/survey-index-checkpoint-b76-b164.json`, blob `2f3302d0303237eea28570b38c8d8693787b2f4a`; COMPLETE with 85 completed ledger records and matching consolidated indexBlobSha.
- Batch209 ledger was re-fetched from the control branch; blob `ba1f93b4ca95e38668002976df53aa1865f93708`, confirming Batch210 as the next batch.
- Product tree pinned to `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree complete, truncated=false, 3,057 entries.
- The final eight paths are present in the pinned Product tree and absent from the B75 Product baseline and B76–B164 consolidated Product entries.
- Exact-path reconciliation was performed against the candidate paths in the prior B165–B209 delta-ledger records and the issue-comment path references. One initially considered candidate, `tests/company-submissions-core-bridge.test.mjs`, was found in a prior issue comment and explicitly excluded. Final selected paths below had no exact path hit in the reviewed prior records/comments.
- Each final source file was fetched twice from the fixed Product commit. Every second-read Blob SHA matched the first-read SHA. Failed or partial source reads: 0.
- No previously credited source path is counted again.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/asset-bubble-r10-history-archive-r4.test.mjs` | `411023841b92d2a7156eed2ff5a870c76a99dbe4` | 4,804 | Parses archived R10 audit logs only when provenance/exit code is valid; validates archived five-quarter observations against current values, batch fingerprint, source timestamp and price-batch identity; compares all six D1 raw factors and preserves genuine zero; command fixture pins checksum of the active R4 runner rather than retired R1. | Later collection time does not authorize historical value drift. Historical archive is explicitly CURRENT_VINTAGE_NOT_PIT with unverified rights; this is read-only evidence and not a production score/write approval. |
| 2 | `tests/asset-r10-b-monthly-replay-r1.test.mjs` | `867f3a5002fde868dcce1297f27cbf9cef4e0657` | 8,627 | Replays daily quality into complete 2025-Q4 through 2026-Q2 quarters using paired market sessions; preserves early null quarters; compares five locked approved quarter values to independent daily replay; enforces 252 paired observations, approved midrank/gap primitive, full member denominator and actual above-200 count; rejects non-session, duplicate, future and fabricated benchmark observations. | Research-only replay has no promotion/production eligibility and asserts zero SQLite/D1 writes. Missing month-end or unapproved baseline cannot create a quarterly score; a seemingly plausible monthly average is not enough. |
| 3 | `tests/asset-r10-breadth-quarter-maturity-r1.test.mjs` | `cf8f6cfae341ac5e57c6ec5161f8b0d91975fb18` | 3,890 | Quarter score is emitted only after all three actual month-end values and final-month PIT verification are complete; keeps 2025-Q2/Q3 null; uses the latest valid scored day by date, not input array order; the first December score cannot be substituted for December month-end or prematurely create Q4. | Quarterly maturity is based on completed observed months, not a calendar label or early intramonth observation. Missing final-month proof means no quarter, not a partial-value extrapolation. |
| 4 | `tests/asset-r10-latest-observation-r1.test.mjs` | `e850347b69be58e133ce8b1ff415434914d3347b` | 13,256 | Produces only eligible complete Q3 latest observations while preserving the approved Q2 score; requires September macro and finished September prices; future release metadata and incomplete breadth maturity cannot be treated as available; latest UI overlay advances chart endpoint after history join without changing existing score or Q2 scored pair; same checkpoint cannot be appended to an already stored legacy payload. | Latest observation is an additive UI/history overlay, not a new approved score. A checkpoint must not be represented twice, and missing September evidence cannot be relabeled as a completed quarter. |
| 5 | `tests/asset-r10-new-symbol-backfill-research.test.mjs` | `4b40375e2a88eb242c43256b5eef3439d98d6ed4` | 9,810 | Plans one bounded IEX split-adjusted request only with time-effective PIT and security identity evidence, approved source rights and request caps; requires 200 consecutive verified exchange sessions; validates RFC3339 bar timestamps against exchange dates, corporate-action/issuer validity, page completeness and response digest; audit digest binds PIT, membership, security identity, split basis and rights. | Planner explicitly makes no provider call and cannot promote. Missing one day, alias/issuer validity crossover, forged digest, default asOf, unexpected ticker or pagination gap stops research; no gap filling or live source fallback. |
| 6 | `tests/asset-r10-raw-sidecar-r2.test.mjs` | `f821904d747426d4bdc784347ff929daa49390d5` | 7,499 | Converts validated preflight envelope into six approved raw observations; keeps score and factor scores unchanged while attaching raw values/units; refuses mismatched source/score, invalid units, future source and bad prior quarter; separate raw API returns PENDING when sidecar is absent and 503 for malformed stored projection; writer verifies exact readback and is idempotent; existing score endpoint remains a single SELECT. | Raw sidecar is optional evidence, not a replacement score. If sidecar is unavailable or mismatched, preserve the existing score and expose pending/unavailable state without inventing raw values. |
| 7 | `tests/company-filing-candidate.test.mjs` | `e962f45827a5be0fc06436bf52ac115dc61a8bac` | 7,178 | Builds allowlisted issuer filing candidates using CIK/security identity and explicit fiscal calendar; preserves legacy IONQ/shared result parity; isolates SEC paths by issuer; rejects invalid asOf, conflicting/future facts and unsupported fiscal periods; handles calendar-year, September fiscal-year, reported 52-week and 53-week boundaries and cumulative YTD starts from the same filing. | Missing metadata is UNSUPPORTED/MISSING, not a guessed calendar. Filing date, CIK, accession and fiscal period are a single evidence contract; comparatives or later filings cannot silently fill the current candidate. |
| 8 | `tests/company-security-identity.test.mjs` | `99603afad4edfbbe98c735240991c1ba77f7c049` | 2,299 | Normalizes CIK/exchange/ticker; separates issuer identity from security identity across share classes; preserves symbol alias originals; scopes ticker conflicts by exchange; missing symbols are not guessed; malformed ticker/exchange/CIK inputs and invalid snapshot dates fail closed. | A ticker is not a unique issuer or security key. Share classes can share issuerKey while retaining distinct securityKey; exchange-qualified lookup and source-symbol provenance must be retained. |

## Cross-file conclusions and reuse boundaries

1. **Archive validation is stricter than comparing final scores.** R10 history parity binds source version, source timestamp, batch fingerprint, price batch and each factor. Any drift invalidates the archived proof even if the headline score appears unchanged.
2. **B-month replay and quarter maturity are separate gates.** A daily backtest can be complete while the quarter remains unapproved; the final month-end and PIT observation must exist before quarterly score formation.
3. **Latest observation does not equal latest approved score.** R10 latest overlay enriches history/UI only; current/previous scored output remains unchanged and checkpoint replay must be idempotent.
4. **New-symbol backfill is a research plan, not collection authority.** It requires 200 verified exchange sessions and a complete identity/PIT/rights/split evidence digest before even planning a bounded request; it still cannot promote or call the provider.
5. **Optional raw data must not mutate the scoring contract.** R10 raw sidecar adds labelled source values independently, while source/score mismatches leave the approved score untouched and absent data stays PENDING.
6. **SEC filing facts require issuer, accession and fiscal-calendar alignment.** Quarterly/YTD derivation uses facts from the same filing and correct fiscal year boundary. An unsupported or unknown fiscal year is not safely treated as December 31.
7. **Issuer/security identity normalization must preserve ambiguity.** CIK maps issuer, exchange+ticker maps security, and source aliases remain evidence; do not collapse share classes or resolve exchange conflicts by preference.
8. These are static source/test-contract observations. No tests were run, no provider or PC operation occurred, and no runtime defect or live readiness result is claimed.

## Accounting and resume

- Previous cumulative count reused: **911 / 3,485 = 26.14%**, Controller 292 / Product 619.
- New full-source reviews: **8 Product paths**, each with two matching Blob SHA reads; partial reviews 0; unresolved selected paths 0.
- Exact-path matches for the final selected paths against the reviewed B75 baseline, B76–B164 consolidated index and B165–B209 path evidence/comments: **0**.
- New cumulative completed count: **919 / 3,485 = 26.37%**.
- New totals: Controller **292** / Product **627**; remaining **2,566**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch210 is static evidence only. No tests/source scripts, DB/provider/API, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch211**. Preserve B75–210 source/ledger pins and exclude every previously indexed or mentioned path.
