# Batch299 — Product MJS 정적 조사 및 인벤토리 갱신

- 작업 이슈: #6869
- 전용 브랜치: codex/shared-skill-library-20261212
- Product 저장소 pinned commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022
- Product tree SHA: ddf902ad35713fd876843f0aacd2e61fb542e91d (recursive, not truncated)
- 신규 Product MJS 8개, exact-path duplicate 0. Source double-fetch SHA and pinned tree SHA match 8/8.

## 조사 대상

| Path | Blob SHA | 분류 / 정적 계약 |
|---|---|---|
| scripts/iran-progress/continuous-news-r3.mjs | 7a8d87ba866ab66bf1347373889f6140a19730c0 | R3 multi-feed headline collection; 7 feeds, bounded reads, published-date preference, RSS/Atom parsing, 14-day KST window, URL/title-summary scope filter, hashed receipt storage/readback, classifier-based signal/checkpoint persistence. External feed GET and SQLite writes when invoked. |
| scripts/iran-progress/continuous-news.mjs | ce98577325301683d7caf2bd56b42d485284e102 | Legacy R1 Tasnim discovery/detail fetch and fixed-rule signal classifier; queue, source receipt, decision and checkpoint persistence. One-second per article pacing, bounded article count, retry. External GET and SQLite writes. |
| scripts/iran-progress/contract.mjs | 19642f4d41e885309f95c8d6785f001d87dfa04a | Tiny domain constant module: approved conflict start date 2026-02-28 and AIS continuity-method note. Not a standalone skill. |
| scripts/iran-progress/discovery.mjs | 56e11bfe7224e3b1ff6e56def7dc8e35b0dcb45a | GDELT bounded discovery parser/collector; validates response size/count, URL, seenAt window, deduplicates by URL hash, adaptive time chunks on 250-result saturation, retryAfter cooldown. Crucially eventAt remains null and observationVerified=false. External GDELT GET when invoked. |
| scripts/iran-progress/facts-r15.mjs | ac8276a8f2607a20500df1221c3bfccf90c2f2ab | Official fact builder reads only a fixed provenance checkpoint and immutable linked source/assertion rows, revalidates Qatar mediator assertion and source hashes, outputs facts with currentStateVerified=false. No AI candidate inputs. Read-only SQLite query when called with store. |
| scripts/iran-progress/install-reference-flow.mjs | 3c1a006567de1e5b3f7da29667bcccc06e43e3c0 | Windows scheduled-task launcher connector. Requires a VERIFIED R1/R2 publication checkpoint and existing task/launcher, backs up launcher then overwrites it with new collector command; verifies readback. Local filesystem and schtasks operations. Side-effectful; not invoked. |
| scripts/iran-progress/install.mjs | 4ab332bfc507ca3ef92070b53f87b29d00e4e7fe | Legacy Windows scheduled-task installer. Requires READY + VERIFIED prior runtime report, writes VBS launcher and UTF-16 task XML, creates/overwrites named task via schtasks and reads back. Installs --publish --ai --discover --scheduled command. Side-effectful, stale/legacy path; never invoked. |
| scripts/iran-progress/news-analysis-publication-r1.mjs | 7d8c1e2b9cac5bf25df90ec8d8afbcfa4bdd428c | Staged news-analysis validator and D1 publisher. Validates absolute non-symlink bounded JSON stage file, dry-run or publish modes, one fixed snapshot key, monotonic UPSERT and authoritative readback after ambiguous write error. D1 write when publish mode. Side-effectful; not invoked. |

## 주요 기술·안전 검토

- R3 news collector separates feed publication date from event date and marks claims SINGLE_SOURCE_REPORT; its deterministic classifier outputs are not independent event verification. `classifiedUnique/matchedRuleUnique` describe rule classification, not fact verification. The seven feeds are collection inputs, not display/licensing allowlist; source rights must be separately checked.
- R3 source collection scans saved receipt hashes and reclassifies existing items, but writes new sources, decisions and checkpoints. Its 14-day range advances by KST calendar date. The collector does not prove complete feed coverage and stores a `lastDiscoverySuccessAt` if at least one feed is collected, even if other feeds fail; per-feed status remains essential.
- Legacy R1 Tasnim collector is narrower than R3 and maintains accumulated signals even as the discovery window advances. It has no separate independent witness proof; claimVerification is SINGLE_SOURCE_REPORT.
- GDELT is discovery-only: `seendate` is observation/seen time and is never reinterpreted as event occurrence. URLs are normalized without fragment and hashed; max 250 articles, adaptive 6h→15m chunks, gaps recorded at minimum window and 429 cooldown is at least six hours. `observationVerified:false` and `eventAt:null` must be retained downstream.
- R15 facts builder is deliberately narrow: only already-linked fixed-rule immutable official mediator evidence is eligible, re-derived assertion must hash-match and fact contract must validate. It does not prove current conflict state or settlement; public body sets currentStateVerified=false.
- `install-reference-flow.mjs` changes a pre-existing PC task launcher after inspecting a Windows scheduled task XML and a VERIFIED DB checkpoint. It mutates launcher/backup files but does not change schedule. Docs separately warn not to restore the retired R13 scheduled task; do not run this legacy installer to recreate it.
- `install.mjs` writes/creates the retired R13 scheduled task and launcher. Project documentation says the prior `ZGMINI-PC-Iran-Progress-R13` task is retired and must not be restored. Classify as legacy installer / restricted, not executable reusable skill.
- News analysis publisher is separate from R41 metadata/R5 score path and uses fixed key. It validates staged content, preserves newer remote rows, rejects same-time conflicts and performs SELECT after UPSERT to resolve ambiguous transport errors. Dry-run performs no D1 write; publish mode does. No staged file or remote D1 was accessed.
- No PC, SQLite file, task scheduler, provider, feed, GDELT, D1, IndexNow, Ollama or publication path was invoked. No global executable skill promoted.

## Tests and related documentation

- R3: tests/iran-reference-flow-r3.test.mjs exercises R3 parser/collector, classifier, receipt integrity and publication/view contracts.
- R1: tests/iran-continuous-news.test.mjs exercises Tasnim URL discovery, strict article metadata parsing, explicit event-only fixed rules, exclusion of conditional predictions, stored receipt verification and no duplicate fetch.
- GDELT: tests/iran-progress-verification.test.mjs exercises discovery URL dedupe/seenAt semantics alongside the separate evidence-verification contract; a discovered headline alone cannot verify facts.
- R15 facts: tests/iran-progress-facts-r15.test.mjs exercises linked Qatar official evidence, hash mismatch, observation-window display, DB read errors and forged summary rejection.
- News analysis D1 publication: tests/iran-news-analysis-publication-r1.test.mjs exercises fixed-key CORE write, monotonic preservation, same-time conflict, ambiguous write readback, invalid payload rejection and dry-run contract.
- Related docs reviewed: docs/IRAN_OLLAMA_BACKLOG_AUDIT_R1.md, docs/OUTBREAK_IRAN_NEWS_SOURCE_RIGHTS_R1.md, docs/IRAN_REFERENCE_FLOW_R3.md, docs/IRAN_PROGRESS_R13.md and PC writer retirement instructions.
- Five related test files and five documentation references were statically inspected. Tests executed 0.

## Shared-skill classification

- Generic candidates: bounded source ingestion, URL normalization/hash dedup, explicit seenAt vs eventAt separation, adaptive pagination/chunking with retry cooldown, immutable provenance chain verification, monotonic D1 write plus readback, and task launcher backup/readback pattern.
- Domain-bound: Iran/R3 feed set and event classifier, GDELT query/window policy, Qatar mediator assertion schema, news-analysis public payload/key and PC scheduled task names. Do not promote whole source modules to common skills.
- Operationally restricted: external feed/GDELT GET, SQLite receipts/checkpoints/decisions writes, D1 publication, Windows launcher/task installation. `install.mjs` targets a retired scheduled task and must not be used to restore it.
- No runtime/test/network/provider/Ollama/PC filesystem/SQLite/schtasks/D1/publication/workflow/schedule/production operation was performed.

## Cumulative inventory
| Metric | Batch298 | Batch299 |
|---|---:|---:|
| Product unique paths | 1,059 | 1,067 |
| Controller unique paths | 292 | 292 |
| Total unique paths | 1,351 | 1,359 |
| MJS unique paths | 1,335 | 1,343 |
| Non-MJS unique paths | 16 | 16 |
| MJS denominator | 3,485 | 3,485 |
| Completion | 38.31% | 38.54% |
| Remaining MJS | 2,150 | 2,142 |

- Duplicate register: 83 paths / 98 additional occurrences (unchanged).
- Next: Batch300 — next eight unregistered Product MJS; pin source tree, double-fetch blobs, inspect side effects/authority/tests, update all ledgers and #6869.
- Evidence scope: pinned GitHub source tree static inspection only. No runtime pass, current source freshness, fact verification, scheduler state, D1 publication, production or live incident assessment claimed.