# Batch314 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| cnn-observed-archive-publication-r1.mjs | ea3dd0224ac7258d2cc8de639b6d1801ba21fb0d | Saved score-only archive validation, bulk preimage read, default 24-day publication batch, exact body/time CAS and readback; newer remote preserved or reconciliation required; D1 effects. |
| collect-dollar-r21-pit-shadow.mjs | 5241fd4ca20584303ede768eb145c19e503c97a2 | FRED vintage request/parser and PIT reconstruction, prior-day cutoff, bounded four-page collection, duplicate conflict and coverage checks; provider requests, SQLite input and report writes. |
| collect-dollar-r23-external-pit.mjs | aa0cca5bc74a7ec56006bb751e02bb0dadbf5f2b | External historical validation sample selection before design start, shared vintage parser, quota and pagination limits, separate stored input and report. |
| collect-dollar-r24-final-pit.mjs | 356ae120f3e105114eafdd630010a47bbf094ed3 | Exactly 500 earlier benchmark signals before external sample, prior-day vintage pairs, bounded collection and distinct final-holdout input; provider and local writes. |
| company-directory-publication-store.mjs | c67b781e09c2311fb32010f48c1a9655c4aa4351 | Scoped durable ledger adapter, canonical path/link/size checks, observed hash comparison, exclusive staging, fsync, rename and byte readback; local writes plus delegated D1 effects. |
| company-directory-publication.mjs | e6db91657af4391294b154cb9e5c40b2141bd150 | Approved nonlegacy scope, remote company readbacks, additive directory preservation, durable SUBMITTING before CAS and VERIFIED after exact readback; uncertain outcomes reconcile without replay. |
| company-submissions-core-bridge.mjs | afa8b0a4fece5a07a8b2fedf048227035afb46a5 | Existing Core/Writer dispatch, fixed IONQ pilot, caller-approved registry selection, issuer-level dedupe and sequential SEC collection, shared guard and KST refresh boundary; collection/publication effects. |
| company-submissions-publication-store.mjs | 36dd6b5702a14270faebdaedf512a6639df75cf0 | Identity-bound source/ledger path and size checks, validated source intake, observed-hash ledger staging and readback; delegated publication, not pure reader. |

## Reuse and authority boundaries
- Candidates: bulk preimage read, exact CAS/readback, unknown-outcome reconciliation, durable submitting ledger, scoped staged file write, issuer-level transport dedupe, bounded vintage pagination and disjoint signal-date selection.
- CNN archive default batch is 24 days but caller-supplied maxDaysPerRun is not visibly validated. ProviderCalls=0 does not imply no remote D1 effects. Company directory preserves existing entries when scope/readbacks are incomplete; caller scope and Writer lease remain required, not inferred from discovery. Ledger hash checks and rename do not alone establish interprocess atomic CAS; retain existing lease boundary.
- FRED collectors load credentials and make provider calls, use writable localDatabase and write separate inputs/reports. Prior-day vintage and sample-date boundaries are not independent proof of holdout secrecy or nonoverlapping forward outcome windows. No collector invoked.
- Related test paths mapped: tests/cnn-observed-archive-r1.test.mjs, tests/company-directory-publication-store.test.mjs, tests/company-directory-publication.test.mjs, tests/company-directory.test.mjs, tests/company-public-directory.test.mjs, tests/company-submissions-core-bridge.test.mjs, tests/company-submissions-initial-intake.test.mjs, tests/company-submissions-publication-store.test.mjs, tests/company-submissions-refresh-store.test.mjs, tests/dollar-r21-pit-backtest.test.mjs, tests/dollar-r23-pit-backtest.test.mjs, tests/dollar-r24-pit-backtest.test.mjs. Filename mapping only; tests executed 0.
- Selective static review, not full dependency/security audit. No PC/SQLite/provider/D1/CI execution, production changes or global executable skill promotion.

## Inventory
- Product 1187; Controller 292; total 1479; MJS 1463/3485 (41.98%); remaining 2022; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch315, next eight unregistered Product MJS.
