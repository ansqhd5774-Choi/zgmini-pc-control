# Batch302 — Product MJS 정적 조사 및 인벤토리 갱신

- 작업 이슈: #6869
- 전용 브랜치: codex/shared-skill-library-20261212
- Product 저장소 pinned commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022
- Product tree SHA: ddf902ad35713fd876843f0aacd2e61fb542e91d (recursive, not truncated)
- 신규 Product MJS 8개, exact-path duplicate 0. Source double-fetch SHA and pinned tree Blob SHA match 8/8.

## 조사 대상

| Path | Blob SHA | 분류 / 주요 계약 |
|---|---|---|
| scripts/iran-progress/news-r41-auto-interpret-r1.mjs | c0781ed6dcf3e0aa2c547ed29e43a1d9aa67e08d | R41 public metadata를 바탕으로 한국어 provisional 분석을 생성. 7 source policy, rights-gated direct body fetch, body/evidence hashes, quote candidates/quote IDs, strict structured JSON, source-bound numeral checks, cache/prompt version, private analysis records and approval separation. R26 editorial draft/publication 및 R5 score와 분리. Local Ollama + publisher source GET + private cache operations when run. |
| scripts/iran-progress/news-r41-source-rights-r1.mjs | c9100efb6b78a242786e3c9379b534ed834a2642 | Source rights policy registry. Exact host/protocol/path validation and direct fetch eligibility. Only GOV.UK/Tasnim `SOURCE_SPECIFIC_EVIDENCE` are directly fetchable; Guardian/DW/BBC/Al Jazeera licensed evidence only; UN notice and rights review. Pure policy, no network request and cannot grant permission. |
| scripts/iran-progress/news-two-stage-keywords-r38.mjs | a4ee892f3ae70702165fd469da0c8db1800122a0 | Small deterministic relevance helper. Requires primary country/topic terms and secondary conflict/diplomacy terms. No translation, scoring or data access. |
| scripts/iran-progress/operate-r2.mjs | 489b9b63f717e7131c2588be70985396ca2ad483 | Operational R2 orchestrator: dedup and possible-same-event hold, load receipt-backed stored candidates, freshness gate, build/validate R2 reference-flow projection, update event-review checkpoint; CLI supports preview/collect-preview/publish/collect-publish. Collect fetches sources; DB writes checkpoints; publish writes D1 and score-arrow. Side-effectful and not invoked. |
| scripts/iran-progress/operate-r3.mjs | c35ca2c65979429ee9984855b873349107fbd5a1 | Operational R3 orchestrator: source receipt and AI quote evidence loading, event dedup across rule/date/location/target/actor, 24h discovery freshness, KST as-of projection, coverage-partial marking and event-review checkpoint. CLI modes include collection and publish. DB/store/provider/D1 side effects possible; not invoked. |
| scripts/iran-progress/operate-r5.mjs | 05ac7aa194e8a3dc072c8456f2b44b512f4be49c | R5 daily-anchor operational calculation and publication safety gates. Requires fresh eligible collection, distinguishes legacy R3 vs R1 published-news score inputs, handles immutable source revisions, builds provisional body, and blocks reality publication until independently verified/calibrated. Publication may write D1 plus score-arrow and local published-update records. Not invoked. |
| scripts/iran-progress/publication.mjs | d6bc877ad56af087f8e9d06f3970f859178fe637 | Shared Iran publication layer for R1/R2/R3/R5/facts. Validates versioned public payload, preserves newer remote snapshots, monotonic UPSERT and exact D1 readback after ambiguous write; R5 also updates arrows/history. Multiple public keys and different data contracts share this utility; highly privileged writer boundary, not a general public-purpose skill. |
| scripts/iran-progress/publish-facts-r15.mjs | 2ff285c81e2f9708fb4847e09d9280aa030dd716 | CLI wrapper for fixed official facts builder. `--preview` computes local preview; `--publish` uses existing PC Writer credential to publish official facts to D1 and records local checkpoint. Requires SQLite lease and local credentials; publication side effect. Not invoked. |

## 핵심 조사 및 보호 경계

- R41 AI interpretation separates factual statements from inference and labels result provisional. Source article text is treated as untrusted instructions; quotes must be verbatim source substrings/IDs; output numerals must appear in source material; `impact` is an editorial hint, not R5 score. Output must remain private/unapproved until independent editorial and rights review. No fact validation or public publication is conferred by model output.
- R41 rights registry is an explicit source policy, not a copyright grant. It rejects lookalike hosts, HTTP, credentials, ports, fragment and disallowed paths. Guardian/DW/BBC/Al Jazeera direct article-body automation is restricted by policy; direct fetch candidates limited to GOV.UK/Tasnim. UN requires notice/rights review. Current legal terms and publisher-specific permission still need separate review before implementation changes.
- Two-stage keyword helper is a deterministic filter only. Passing it establishes topical matching, not event truth, independent corroboration, publication eligibility or score impact.
- R2 and R3 operators are executable lifecycle coordinators, not merely calculators. They open local SQLite, claim/release leases, may collect external news, update checkpoints and can write D1/public score arrow. `--preview` still opens local DB and updates a preview checkpoint; it is not a pure function. `--collect-preview` performs external collection plus local writes despite no D1 publication.
- R2 event resolver uses rule/date/prose similarity and limited location matching; a `POSSIBLE_SAME_EVENT` hold is not a proven duplicate. Coverage output explicitly remains incomplete. R3 resolver adds meeting/location/target/actor heuristics and supporting-source accumulation; not independent fact proof.
- R5 has an explicit production gate: `productionReady`, `independentCurrentRealityVerified`, calibration and REALITY_VERIFIED conditions. A separate provisional gate allows shadow-only output under constrained conditions; it does not mean production readiness. Do not bypass or reinterpret the gate. Source revision resolver preserves original publication date after verifying both immutable versions and unchanged classification.
- Shared `publication.mjs` is a sensitive D1 mutation boundary. It validates each public schema, uses fixed keys, preserves a newer remote snapshot and reads back the exact write outcome. A readback-verified D1 store does not establish provider source truth or production authorization. R5 adds update history and score-arrow writes; operations are not interchangeable with facts/R2/R3 writes.
- `publish-facts-r15.mjs` preview still reads local SQLite and claim lease. Publish requires existing PC Writer configuration and writes official facts snapshot plus local receipt. Payload contract explicitly keeps `currentStateVerified:false`; publication is not verification that conflict state is current.
- No local PC, SQLite, network feeds, Ollama, credentials, D1, public API, schedule, workflow or publication was accessed or executed. No runtime/test/build execution and no global skill promoted.

## 테스트·문서 연결

- R41 analysis: tests/iran-news-r41-auto-interpret-r1.test.mjs — structured fields, quote grounding/source hash, numerals, provisional status/cache and analysis cycle behavior.
- R41 rights: tests/iran-news-r41-source-rights-r1.test.mjs — per-source mode/host/path policy, direct evidence eligibility, restricted publisher handling.
- Two-stage keywords: no separate dedicated test file identified in targeted search; helper is imported by R25 article auditor. Treat coverage gap separately from R25 tests.
- R2 operator: tests/iran-operational-r2.test.mjs — classifier/resolver/calculation freshness and R2 public integration.
- R3 operator: tests/iran-reference-flow-r3.test.mjs, tests/iran-r3-compound-liveblog-v43.test.mjs, tests/iran-r3-yemen-saudi-daily-r1.test.mjs and tests/iran-r3-compound-migration-v46.test.mjs — collection/store/resolver/calculation/publication integration and revisions.
- R5 operator: tests/iran-r5-publication-reality-guard.test.mjs, tests/iran-r5-publication-runtime-r1.test.mjs, tests/iran-r5-reviewed-revision-provisional.test.mjs, tests/iran-score-news-input-r1.test.mjs and tests/iran-published-news-score-input-r1.test.mjs — reality/calibration gate, provisional gate, source freshness and published-news input.
- Shared publication: referenced by R2/R3/R5/facts integration suites. No single isolated publication-only suite identified in targeted search.
- R15 fact wrapper: dedicated `publish-facts-r15` test not found in targeted search; `facts-r15.mjs` builder tests and public facts contracts are separate. Record as a test coverage gap for CLI lease/credential/publish boundary.
- Related docs reviewed: source rights policy referenced by R41 registry; operational contracts embedded in R2/R3/R5 source and tests. Test files were inspected by targeted retrieval; tests executed 0.

## 재사용 후보 및 분류

- Generalizable candidates: evidence-vs-inference data contracts, exact quote grounding, source-policy allowlists, event dedup as a review queue (not truth), freshness gates, monotonic snapshot write/readback, explicit production-vs-provisional gate, immutable source revision reconciliation.
- Domain-bound: Iran event taxonomy/keywords, seven publisher rights policies, R2/R3/R5 score formulae and checkpoints, specific D1 public keys and PC SQLite layout, official facts contract. Keep in domain packages.
- High-authority scripts (`operate-r2/r3/r5`, `publication.mjs`, `publish-facts-r15`) must not be promoted as generally callable shared skills. They touch local stores, leases, D1 and public-facing score/facts. Extract only pure components behind explicit contracts and approval gates.
- No global executable skill promoted. This batch only records static architecture and boundaries.

## 누적 인벤토리
| 지표 | Batch301 | Batch302 |
|---|---:|---:|
| Product unique paths | 1,083 | 1,091 |
| Controller unique paths | 292 | 292 |
| Total unique paths | 1,375 | 1,383 |
| MJS unique paths | 1,359 | 1,367 |
| Non-MJS unique paths | 16 | 16 |
| MJS denominator | 3,485 | 3,485 |
| Completion | 39.00% | 39.23% |
| Remaining MJS | 2,126 | 2,118 |

- Duplicate register: 83 paths / 98 additional occurrences (unchanged).
- Next: Batch303 — next eight unregistered Product MJS; validate fixed tree/double-fetch SHA; review execution, authority, test links and shared-skill boundaries; update three ledgers and #6869 receipt.
- Evidence scope: pinned GitHub source tree static inspection only. No runtime pass, source truth, model quality, legal clearance, local DB state, D1 write, public score/facts or production readiness claimed.