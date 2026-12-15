# Batch305 — Product MJS 정적 조사 및 인벤토리 갱신

- 작업 이슈: #6869
- 전용 브랜치: codex/shared-skill-library-20261212
- Product 저장소 pinned commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022 (recursive, not truncated)
- 신규 Product MJS 8개, exact-path duplicate 0. Every source file fetched twice; Blob SHA and pinned tree SHA match 8/8.

## 조사 대상

| Path | Blob SHA | 분류 / 핵심 계약 |
|---|---|---|
| scripts/iran-progress/store.mjs | 3c7e85029216ab082ad4a18da79c621f0360d8b9 | SQLite operational store schema and primitives. Creates WAL DB/tables, immutable source/decision/publication inserts, mutable checkpoint upsert, candidate state transitions, event revision immutability, calc storage and lease. `openStore` is a writer-capable initializer, not read-only; callers must explicitly use DatabaseSync readOnly for audits. |
| scripts/iran-progress/ui-news-publication-gate-r1.mjs | 1d0afeb367146f392e3ab55c148a32814efa2c94 | Read-only R26 private candidate cache validator/review queue. Validates 7 source IDs, exact URL hash, canonical HTTPS URL, published timestamp, no rights/display promotion, dedupe, KST 14/30 day windows, file basename/absolute path/symlink/size constraints. Always returns blocked-private candidates; publicReadyCount=0. |
| scripts/iran-progress/verification.mjs | 3cb1073fb0002c415ad5a33052de1a0b4829d953 | Evidence grounding and event verification contracts. Quote must be exact substring of hash-verified collected doc; candidate requires explicit structured facts and fixed-rule verified source agreement; primary official monitor or at least two independent roots; severity only after attack + scale verified. A grounded quote alone is not event proof. |
| scripts/lint-changed-ci.mjs | d914fb1078384966e5460f1dbd24f3c581746ecc | CI changed-source ESLint runner. Computes base by event, gets Git diff paths, filters source files/excludes generated dirs, runs local ESLint and optionally creates temporary report/shadow evidence. Spawns Bash/ESLint/Git and temp file IO; not a pure selector. |
| scripts/pc-writer/ASSET_R10_1Y_HISTORY_D1_ONE_SHOT_R1.mjs | 4a1db8ae89db884617aac48026d38b8f274fd278 | One-shot D1 publisher for audited R10 one-year source history. Dry-run by default; apply requires explicit flag+confirmation, approved operational root and dual-source validation, matches existing raw D1 source lineage, writes only history key and requires readback. |
| scripts/pc-writer/ASSET_R10_1Y_HISTORY_READONLY_R1.mjs | c02af8c557baf9f41ff2f59d21f2ffb446334ec0 | PC one-year R10 coverage audit. Reuses read-only raw preflight, reads approved PC SQLite + four local audit JSON artifacts, ensures source batch/time unchanged, and checks SQLite file size/mtime did not change. CLI requires --dry-run. Protected local file read; no provider/API or writes. |
| scripts/pc-writer/ASSET_R10_RAW_D1_ONE_SHOT_R2.mjs | a790e9acfa63ea91f7110ab9f839d710f533b003 | One-shot R10 raw D1 sidecar publisher. Runs identical PC read-only preflight first; dry-run by default. Apply requires explicit confirmation, approved operational root, D1 dual-source validation, and writes only `detail:asset-bubble-raw:r1` with readback; no score writes or PC SQLite writes. |
| scripts/pc-writer/ASSET_R10_RAW_PREFLIGHT_R1.mjs | 66ae83d5b7989a92de73bdfa380f9cdd2b217353 | Approved PC read-only R10 raw evidence preflight. Enforces exact PC home, existing core.sqlite and four local JSON evidence files, reads stored macro/price inputs and release/breadth/quality/audit artifacts, builds raw evidence, verifies DB size/mtime unchanged. No provider, DB write, D1 or score write. |

## 권한·부작용·무결성 경계

- `store.mjs` is the foundational local persistence adapter and has both immutable and mutable operations. Its `openStore` creates directories, enables WAL and creates tables; it must never be used for a claimed read-only audit. Read-only paths must open `DatabaseSync(file,{readOnly:true})` and preferably set query_only=ON. Immutable record IDs do not make the whole store immutable because checkpoints and candidate states are mutable.
- `ui-news-publication-gate-r1` deliberately separates relevance and publication permission. A title keyword match is only a focus hint; article body, first-publication date, duplicate review, article-specific rights, independent Korean summary and reviewed impact remain unresolved. All candidates stay `rightsVerified=false`, `displayEligible=false`, `publicReadyCount=0`.
- `verification.mjs` requires exact source quote substring and document text hash, but grounded quote is only a candidate. Verification additionally needs facts from fixed-rule parser/review, verified time, actor+connection, severity and either a firsthand official monitor or two independent source roots. It rejects model-only structured assertions. This is domain event verification logic, not a generic quote checker without source provenance.
- `lint-changed-ci.mjs` selects changed source files but the CLI invokes Git and Bash/ESLint, may invoke debt/shadow evidence helpers and writes a temporary directory. `selectChangedSource`/`chooseDiffBase` are the narrower pure reusable functions. The script is CI authority-bound; not executed.
- The R10 raw/history preflight scripts require the exact approved PC home path and local evidence files. Read-only means no SQLite writes; they still expose protected PC financial input/audit data. No PC path or user data was accessed.
- One-shot D1 publishers are not read-only: `--apply` requires a separate confirmation token, approved operational root, dual-source inspection and a specific fixed D1 key. Both verify existing source lineage or exact raw snapshot before writing, then require readback. These procedures do not authorize execution in this inventory task.
- R10 raw sidecar playbook explicitly retains CURRENT_VINTAGE_NOT_PIT and USER_ACCEPTED_UNVERIFIED semantics. Sidecar publication must not overwrite approved score/current values. Successful D1 readback alone does not certify source licensing, historical PIT accuracy, deployed API or UI visibility.
- The history one-shot uses existing raw D1 key to validate current raw snapshot against one-year PC history before writing separate history key; mismatch aborts. No D1 call occurred.
- No local PC/SQLite/files, credential, D1, provider, build, lint, CI command or score/publish action was executed.

## 테스트·문서 연결

- Store: targeted search did not identify a direct dedicated store adapter test. Store is covered indirectly by many Iran progress tests; immutable table/lease/checkpoint behavior remains a focused-test candidate.
- Publication gate: tests/outbreak-news-publication-gate-r1.test.mjs — private status, 14/30-day windows, invalid source/date/hash/path/symlink and no-publication/rights promotion.
- Verification: tests/iran-progress-verification.test.mjs — exact quote/hash grounding, source-root independence, parser-origin structured facts, actor/connection/severity gates and pending status.
- Changed CI lint: tests/lint-changed-ci.test.mjs — PR/push/workflow diff base, source extension filtering, generated path exclusion, traversal and duplicate paths.
- R10 history read-only/preflight: history archive and route/UI tests reference audited inputs and one-shot confirmation. `tests/asset-r10-history-route-ui-r1.test.mjs` asserts one-shot publisher confirmation and raw-key lineage mismatch handling; `tests/asset-bubble-r10-history-archive-r4.test.mjs` checks archive runner hash/contract.
- R10 raw one-shot/preflight: docs/INDICATOR_RAW_PUBLICATION_PLAYBOOK_20261029.md defines only allowed raw key, explicit apply command and distinguishes implementation tests from live D1/API/UI verification. Search surfaced one-shot path tests in `tests/asset-r10-raw-sidecar-r2.test.mjs` via playbook references but dedicated preflight path test was not positively confirmed in search results.
- Six related test/doc references inspected. Tests executed 0.

## 공통 스킬 후보 및 분류

- Generalizable candidates: immutable content-addressed record storage, explicit mutable checkpoint/state distinction, rights-gated review queue, evidence quote+hash grounding followed by independent-source gate, pure changed-path selection, read-only source snapshot consistency checks, explicit one-shot apply confirmation and readback reconciliation.
- Domain-bound: Iran event axes/severity/source taxonomy, Iran article source IDs/rights policies/KST display windows, asset R10 PC folder/storage schema, R10 D1 snapshot keys and six-factor payload lineage.
- `store.mjs` and `verification.mjs` are low-level components suitable for reuse only after generic interface extraction and separate policy boundaries. Full PC/D1 one-shot scripts must remain domain/approval-specific.
- No global executable skill promoted; no Product source code modified.
- No runtime/test/lint/CI/PC/SQLite/D1/provider/credential/score/publication/workflow/schedule/production action.

## 누적 인벤토리
| 지표 | Batch304 | Batch305 |
|---|---:|---:|
| Product unique paths | 1,107 | 1,115 |
| Controller unique paths | 292 | 292 |
| Total unique paths | 1,399 | 1,407 |
| MJS unique paths | 1,383 | 1,391 |
| Non-MJS unique paths | 16 | 16 |
| MJS denominator | 3,485 | 3,485 |
| Completion | 39.69% | 39.91% |
| Remaining MJS | 2,102 | 2,094 |

- Duplicate register: 83 paths / 98 additional occurrences (unchanged).
- Next: Batch306 — next eight unregistered Product MJS from the same fixed tree; double-fetch and pin SHA, classify read/write/network authority, inspect linked tests, update three ledgers and #6869 receipt.
- Evidence scope: pinned GitHub source tree static inspection only. No PC source audit, D1 readback, CI result, runtime verification, financial data inspection or production approval claimed.