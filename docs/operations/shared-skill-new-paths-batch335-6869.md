# Batch335 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| theme-nine-r39-parquet-coverage.mjs | f635ca00260522845ea6172da44d79267693f87e | Historical fixed-date nine-theme coverage inspection, pinned roster/archive digests, actual saved-row validation, dynamic decoder and local report. |
| theme-optional-adaptive-r2.mjs | a07a15bdc4bc01567a686f6b68cd4b520e0c457f | Pure adaptive timeline scoring with ordered dates, actual observations, minimum rank samples, metric weight renormalization and parity status. |
| theme-optional-audit.mjs | 4a251722f03b08cc550873390cb2d2552bcaf03f | Manifest-bound stored-price comparison, overlap conflict detection, prior date alignment and score revision diagnostics. |
| theme-optional-collect.mjs | 1149d46553cfaec412deca28c9ae4b8b0111fe06 | Theme-scoped resumable raw collection, exclusive lock, four-request invocation cap, streaming byte bound, content-addressed raw files and manifest/checkpoint writes. |
| theme-optional-pair-weight-r3.mjs | 4a9e9140793bb769a8aedfd2536c57ba059ac0e9 | Pure legacy/adaptive route choice and explicitly constrained two-ETF maturity weighting, rejects unsupported combinations. |
| theme-optional-relative-weight-r4.mjs | b18bf4837c9510984789dd6f4058fc70c377aabe | Private proposed multi-ETF normalized maturity weights, unique ticker and scorer-status admission, publication explicitly false. |
| theme-optional-score-r188.mjs | 4be861428316e8056325f7d00e97b0deaa13ef04 | Pure fixed-window midrank scorer and New York hourly proxy selector, 628-price warmup and 252-point output; dated early-close calendar. |
| theme-optional-stage.mjs | 9c443e39da4810f69a1ff2bcd3b20772048fc03c | Commit-pinned explicit source snapshot retrieval, digest-checked staged release, existing release verification and delegated PC inventory/task inspection. |

## Reuse and authority boundaries
- Candidates: actual-sample eligibility, explicit provisional status, deterministic midrank calculation, conflict-preserving overlap audit, bounded streaming, resumable collection and digest-checked source staging.
- Historical R39 MarketParquet archive inspector remains callable; it is not evidence of active provider collection, but must remain excluded from executable reuse pending retirement-policy review. Dynamic decoder imports and report/subprocess effects are not pure inspection.
- Adaptive scorer uses available real metric samples and marks compatibility from sample counts, not an independently executed R188 parity test. R3 pair route trusts supplied eligibility and scorer status. R4 is explicitly private and proposed; no publication or existing methodology changes. R188 has a fixed historical early-close list through 2028, selects hourly proxies rather than official close, and depends on sorted timestamps and complete aligned sessions; calendar coverage requires revalidation. No performance or scoring correctness certification from static review.
- Optional audit reads entire raw files; a manifest verified before a second read does not guarantee immutable inputs. Private price inclusion requires separate data-handling controls.
- Collector enforces four requests per invocation and six-million-byte streaming response bound, not global quota admission. Manifest and checkpoint are separate writes, so interrupted progress needs reconciliation; repeated cursor detection shown checks immediate repetition, not all prior cursors. Lock creation and cleanup, path containment and checkpoint integrity need independent concurrency review. No provider invocation or quota consumption.
- Source staging pins repository commit and calculates digests of fetched bytes; self-computed hashes do not independently authenticate an approved release. Download size check occurs after buffering. Dynamic imports, task inspection and PC filesystem staging are delegated effects; no installation approval. No restoration of retired dependencies.
- Selective static review, tests executed 0. No PC/provider/D1/CI/subprocess execution, credential access, operational changes or global executable skill promotion.

## Inventory
- Product 1355; Controller 292; total 1647; MJS 1631/3485 (46.80%); remaining 1854; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch336, next eight unregistered Product MJS.
