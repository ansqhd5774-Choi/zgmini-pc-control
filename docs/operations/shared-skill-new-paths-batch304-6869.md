# Batch304 — Product MJS 정적 조사 및 인벤토리 갱신

- 작업 이슈: #6869
- 전용 브랜치: codex/shared-skill-library-20261212
- Product 저장소 pinned commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022 (recursive, not truncated)
- 신규 Product MJS 8개, exact-path duplicate 0. All blobs fetched twice; fetched SHA and pinned-tree SHA match 8/8.

## 조사 대상

| Path | Blob SHA | 분류 / 핵심 계약 |
|---|---|---|
| scripts/iran-progress/replay-balanced-diplomacy-r35.mjs | d6fe5fa67caad2c5506a72e2dd5ce3f2d02e730d | Read-only SQLite replay of stored R3 receipts, independent corroboration and reviewed source revisions; compares legacy vs balanced R5 shadow with identical inputs. No writer lease/provider/D1/SQLite writes; writes report JSON to separate output. Mode explicitly NOT_PRODUCTION. |
| scripts/iran-progress/reviewed-flow.mjs | dbc6e20cb8eddaf5298b407984942b9144854d9e | Validates manually reviewed Step6 event checkpoint by immutable events hash, fixed rule/type/delta pairs, date and allowlisted source hosts. Returns no events for absent checkpoint. Pure validation; no network/DB access. |
| scripts/iran-progress/run-reference-flow-r3.mjs | 9da6075b1c8cf85bb488d5d5e9afb4c74ef9b72d | Process orchestrator: invokes R3 collect+publish; optionally R5 publish only with --r5 and successful R3; then invokes existing legacy collector runner. Child process execution can collect feeds, mutate local DB, publish D1. Does not alter scheduled task. High-side-effect entrypoint; not run. |
| scripts/iran-progress/run-reference-flow.mjs | ad345cf8ceb461dd9ed82c85e8d65e5cf35912c4 | Legacy orchestrator: optional R2 collect/publish, then collector --scheduled --analyze-articles, legacy news collector, finally R1 reference-flow publish (collection failure is passed through). Spawns child processes; can access PC SQLite/Ollama/provider/D1 and publish score. Not run. |
| scripts/iran-progress/run.mjs | 4d9b73514136c575cd94e7f10a07dda44c68fa4f | R13 main pipeline: claims local SQLite lease; external official source collection; optional GDELT discovery and candidate writes; optional Ollama RSS/candidate analysis and decision writes; computes verified inputs; optional D1 score/status publication; writes last-run report. Candidate AI never advances verified-input checkpoint. Highly privileged; not run. |
| scripts/iran-progress/seven-day-trial-r4.mjs | 6d149e0811a7282da7cc92d93f15e76b333b0003 | Local R4 seven-day shadow trial. SQLite input opened read-only, no collection/Ollama/publication; writes a separate results-only JSON ledger with lock, atomic replace and hash checks. Sample requires independent verified R4 checkpoint; report/compare modes inspect trial ledger. ProductionReady always false and no auto-tune. Not run due protected local data. |
| scripts/iran-progress/shadow-r2.mjs | 60390377b84dba98fd3e0afa02ee015d9e4145c8 | Makes a separate SQLite backup from an explicit input DB, runs R2 collection against the copy, replays it and writes separate JSON output. Production DB is not mutated, but it performs provider GET and writes the shadow DB/output. Not a read-only process overall. Not run. |
| scripts/iran-progress/sources.mjs | 7b618a4cb566da0867879510568be3c3aa100d70 | Shared bounded HTTP reader with timeout, response byte cap and reader cancel; sequential source collector for MARAD/GDELT/UKMTO/IAEA. External GET when called; not inherently read-only with respect to caller's later persistence. |

## 권한·부작용 및 안전 경계

- R35 replay is the cleanest analysis-only component in this batch: input SQLite is read-only and query_only, providers and DB writes are zero; it still reads protected evidence and writes a separately specified output JSON. The report retains positive-event evidence/title/source URLs, so output confidentiality matters. It is NOT_PRODUCTION and its comparison does not validate source truth or calibration.
- Reviewed flow checkpoint has fixed rule values and host allowlist but is a local human-review input. Hash integrity proves the checkpoint has not changed relative to its own hash, not that human review was correct or evidence is independently corroborated. The allowed hosts include multiple media sites; rights and evidence checks remain separate.
- R3 orchestrator invokes child programs in a fixed order. `--r5` is conditional on successful R3 but still triggers an R5 public write; it is an explicit opt-in, not a safe default. The final legacy runner executes regardless of prior status and overall nonzero status is set if any child fails.
- Legacy orchestrator optionally publishes R2 first, then runs scheduled collection and analysis, runs R1 continuous news and then R1 D1 publication. A failed collection still allows publication with an explicit failed flag. Running it is not a dry-run.
- R13 main runner opens operational store and claims lease before collection. `--scheduled` mutates a scheduled-slot checkpoint; --discover writes candidates; --ai can call local Ollama and write decisions/checkpoints; --publish uses PC credentials and D1. Mere default invocation still collects providers, calculates and writes local last-run output. Never classify as read-only.
- Seven-day R4 trial explicitly separates existing operational DB (read-only) from a separate trial JSON ledger. It can create directories, lock files and sample records; `--sample` and preflight modes therefore write local trial state even though database access is read-only. Seven samples do not certify exact score accuracy; no auto tune or production approval.
- Shadow R2 copies a protected operational DB before collecting into a separate copy. ProductionChanged=false means original DB is not modified; it does not mean there are no network calls or local writes. Input/output path identity and nonexistence checks are mandatory.
- `boundedRead` enforces a maximum body length and timeout, cancels reader after accumulation, but does not itself enforce a trusted host allowlist, redirect policy, MIME/schema correctness, publication rights or fact validity. Callers must supply those constraints.
- No local PC/SQLite access, process spawn, watcher, provider/GDELT fetch, Ollama, D1, credentials, public score/facts, schedule or publication occurred. No code modified in Product repo.

## 테스트·문서 연결

- R35 balanced replay: dedicated test file not found in targeted search; behavior is indirectly referenced by R5 review/revision tests. Record as a dedicated replay coverage gap.
- Reviewed flow: tests/iran-reviewed-flow.test.mjs — fixed reviewed rule mapping, accepted event shape and build integration.
- R3 orchestrator: no dedicated runner test identified; implementation plan documents existing R13 PC execution path and R3 publication.
- Legacy orchestrator: no dedicated top-level runner test identified in targeted search; component-level R1/R2/R3 tests exist.
- R13 main runner: tests/iran-progress-public.test.mjs and component suites cover public schema/publisher and subcomponents; dedicated orchestration test not located in targeted search.
- Seven-day R4: tests/iran-r4-seven-day-trial.test.mjs — seven-day sample set, duplicate-day guard, input missing/coverage handling, separate trial ledger, tuning-only output and productionReady false.
- Shadow R2: no dedicated shadow runner test identified in targeted search; component tests cover R2 collection and read-only replay separately.
- bounded source reader: no direct dedicated sources.mjs test identified in targeted search; consumer tests cover bounded feed parsing/transport behavior.
- Eight test/doc relationships searched; tests executed 0.

## 공통 스킬 후보와 분류

- Generalizable candidates: read-only DB replay with immutable receipt-hash verification, fixed rule/type/value allowlists, subprocess sequence/result aggregation, isolated shadow DB backup, explicit read-only input + separate result ledger, bounded HTTP body/timeouts and cancellation.
- Domain-bound: R2/R3/R5/R13 event/score semantics, reviewed Step6 taxonomy/host set, R4 axes and independent checkpoint, feed URLs, R13 task and PC path/credential contract.
- Reusable components must be extracted from the orchestration scripts; do not register full run/publish executors as generic shared skills. Bounded HTTP helper alone is not a security boundary.
- No new global executable skill promoted.
- No test/build/runtime/PC/SQLite/process/network/provider/Ollama/D1/publication/workflow/schedule/production action.

## 누적 인벤토리
| 지표 | Batch303 | Batch304 |
|---|---:|---:|
| Product unique paths | 1,099 | 1,107 |
| Controller unique paths | 292 | 292 |
| Total unique paths | 1,391 | 1,399 |
| MJS unique paths | 1,375 | 1,383 |
| Non-MJS unique paths | 16 | 16 |
| MJS denominator | 3,485 | 3,485 |
| Completion | 39.46% | 39.69% |
| Remaining MJS | 2,110 | 2,102 |

- Duplicate register: 83 paths / 98 additional occurrences (unchanged).
- Next: Batch305 — select next eight unregistered Product MJS from the same pinned tree, double-fetch SHA, static side-effect/security review, map tests, update three ledgers and #6869 receipt.
- Evidence scope: pinned source static inspection only. No live source freshness, local DB data, R4 trial samples, task status, production authority or publication success claimed.