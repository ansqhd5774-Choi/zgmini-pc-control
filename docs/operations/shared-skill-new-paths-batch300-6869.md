# Batch300 — Product MJS 정적 조사 및 인벤토리 갱신

- 작업 이슈: #6869
- 전용 브랜치: codex/shared-skill-library-20261212
- Product 저장소 pinned commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022
- Product tree SHA: ddf902ad35713fd876843f0aacd2e61fb542e91d (recursive, not truncated)
- 신규 Product MJS 8개, exact-path duplicate 0. Source double-fetch SHA and pinned-tree SHA match 8/8.

## 조사 대상

| Path | Blob SHA | 분류 / 주요 계약 |
|---|---|---|
| scripts/iran-progress/news-analysis-schedule-r1.mjs | 2585c0826e543351f2a3490248afe7ab9f934f93 | Independent Windows Task Scheduler plan/register helper for a separate R1 article-analysis task. `--inspect` only plans and checks exact existing task; `--apply` creates a new 10-minute task without `/F` overwrite. Requires Windows, Node 24, approved E: data directory, interactive-token least privilege, IgnoreNew, network available. Task registration is OS side effect; not invoked. |
| scripts/iran-progress/news-collect-publish-r46.mjs | 98e844f8f50a51033c7149f22d82b63cc33fd3a0 | PC collection → R25 body/metadata audit → R41 metadata row staging in existing D1 table → D1/API readback. No score ledger or article-body archiving; requires existing target table and existing D1 credential. Local status/compatibility receipts written; D1 metadata write and public API GET when qualified rows exist. Side-effectful, not invoked. |
| scripts/iran-progress/news-display-article-audit-r25.mjs | 5213507e69511e5a5ffe0533dcc38083ceb53fce | R25 article-detail auditor. Publisher-specific canonical/host/schema/body container/first-publication/30-day/keywords checks with bounded reads and concurrency 4. Returns metadata reviewed, but explicitly rightsVerified=false and displayEligible=false; does not store full article bodies, publish or score. External publisher GET when invoked. |
| scripts/iran-progress/news-display-collection-r26.mjs | 2d8d6e74393711487a3ebe2bc3087aed887a0160 | R26 independent PC discovery cache. R24 feeds + R25 article review, 30-day KST private retention, 700-item cap, immutable URL SHA IDs, symlink/file/size validation, atomic replace and exact readback. Default dryRun=true; `--collect` requires explicit env approval. Writes only candidate cache, never score ledger/display cache/D1. It still reads the local DB file identity marker and performs external feed/article GETs. Not invoked. |
| scripts/iran-progress/news-display-discover-r1.mjs | a28df043a728af0299cba58cda8864bf06a96aeb | Read-only GOV.UK candidate discovery. Parses trusted GOV.UK Atom URL only, then `/api/content` first_published_at/body checks, KST 30-day window and topic scope. Atom `updated` is never a first-publication fallback. Rights/display eligibility remain false; external GETs on preview. Not invoked. |
| scripts/iran-progress/news-display-io-r1.mjs | d25d5ce4d04fdd38d80045d705343f6e0000c9bf | Local JSON display-cache I/O. Validates absolute existing data directory and non-symlink cache target, defaults to in-memory preview/dry-run, atomic rename with bounded Windows retry, then exact readback. Does not touch Iran SQLite ledger. Non-dry-run mutates local display cache; not invoked. |
| scripts/iran-progress/news-display-maintenance-r1.mjs | d81c5cb999319886b6267f58dcdcffdffa1c555d | Explicit dry-run/apply/publish maintenance. Parses a separately approved reviewed-input JSON (64KB/100 item cap, each item must pass display contract), updates local display cache, optionally publishes existing display snapshot to D1. CLI requires an existing operational directory and explicit mode. Apply writes local cache; publish writes D1; not invoked. |
| scripts/iran-progress/news-display-multisource-audit-r24.mjs | b6fccbff5cc4e7bab4733fe0c4dde239a4d091c6 | Read-only multi-publisher candidate discovery. Exact publisher host allowlist, HTTPS normalization, feed byte/entry limits, RSS/Atom and selected official homepage/topic archive hints. Candidate rows always originalPublicationVerified=false, rightsVerified=false, displayEligible=false; coverageProven=false. Probe performs external GET only; not invoked. |

## 권한·부작용·데이터 경계

- News analysis schedule R1 is an independent task, not the retired `ZGMINI-PC-Iran-Progress-R13` task. It uses a separate task identity and a 10-minute cadence. `--inspect` is non-registering; `--apply` creates a new scheduled task after Windows/data/Node preflight and only when absent. No task state was inspected or changed in this batch.
- R46 is an actual publisher path, not a candidate-only cache operation. It queries existing R41 D1 metadata before collection, audits article body and first publication, stages only verified metadata, reads D1 back and then verifies public API. The D1 write boundary is reached only for reviewed qualifying rows; uncertainty is recorded as `D1_OUTCOME_REQUIRES_READBACK` and exact readback is required before replay. It also writes local status receipts. No execution or credential access occurred.
- R25 article audit confirms source identity/body scope/date and Iran relevance, not licence or display approval. It intentionally outputs `rightsVerified=false`, `displayEligible=false`, and does not retain full body. It is not a rights clearance engine.
- R26 private candidate collection keeps unlicensed/unapproved items out of public display; the cache only accepts `ARTICLE_METADATA_REVIEWED` records with rights/display flags false. It checks `iran.sqlite` as a file identity marker but does not open/query it; this does not establish DB freshness or current operational state. Collect mode performs network reads and local cache write, whereas dry-run still reads feeds/article pages and local file identity.
- R24 parser's source hosts are explicit per publisher and rejects unsafe hosts/protocols. Homepage/archive URLs are discovery hints only; publisher body + first date + individual rights review remain separate gates. `totalCoverageProven=false` and `displayEligible=0` are hard limits.
- GOV.UK R1 discovery distinguishes Atom updated timestamp from API `first_published_at`; only the latter can qualify. It queries official content API and keeps rights false; preview is read-only with respect to local DB but still makes network requests.
- Display cache I/O helper is separate from the R3/R5 score ledger. Apply changes a local JSON cache with atomic rename/readback; publishing is a separate D1 path in the maintenance wrapper. No cache file was read or written.
- The maintenance parser requires an independently reviewed input version and valid display item; a feed discovery result alone is never enough. `apply` writes only display cache, `publish` additionally writes the display snapshot to D1. No approved input file or DB credentials were accessed.
- Related source rights docs emphasize per-publisher licensing/attribution; feed or body access does not imply reuse rights. R25/R26 review does not make articles display-eligible automatically.
- No PC filesystem, task scheduler, feed/API, D1, DB, local JSON cache, credential, worker, score or production operation was performed. No global skill promoted.

## 테스트 및 문서 연결

- Schedule R1: tests/iran-news-analysis-scheduled-r1.test.mjs — new task is isolated from retired Iran task, 10-minute trigger/IgnoreNew/InteractiveToken, analyze→dry-run preflight→publish order, failure blocks D1 steps.
- R46: tests/iran-news-collect-publish-r46.test.mjs — editorial-body vs navigation rejection, first-publication/body scope, 14-day verified metadata, one D1 write/readback/public API verification, no duplicate writes and uncertain submission recovery.
- R25: tests/iran-news-article-audit-r25.test.mjs — publisher identity, first published date (not updated date), body block parsing, scope, retention, canonical host/URL and non-approval rights boundary.
- R26/R24: tests/iran-news-collect-publish-r46.test.mjs exercises R26 candidate cache via injected collectors; R25 source/audit tests cover the linked multi-source audit and article verification. R26 collection path was not fully test-enumerated independently in this batch.
- GOV.UK discovery / display cache: tests/iran-news-display-r1.test.mjs — KST 14/30-day boundaries, rights/source validation, retention/dedupe, dry-run/apply cache behavior, publisher first date and read-only discovery.
- Per-source reuse rights: tests/iran-news-source-rights-r2.test.mjs — per-publisher rights/attribution policy, fake host rejection, UN/BBC/Tasnim/IAEA-specific conditions.
- Related docs reviewed: docs/OUTBREAK_IRAN_NEWS_IMPLEMENTATION_PLAN_R1.md, docs/OUTBREAK_IRAN_NEWS_SOURCE_RIGHTS_R1.md, docs/OUTBREAK_IRAN_NEWS_AI_AUTO_ANALYSIS_R1_20261029.md, docs/IRAN_NEWS_COLLECT_PUBLISH_R46.md.
- Six test files and four documentation references identified/inspected. Tests executed 0.

## Reuse classification

- Generalizable candidates: explicit task-plan vs task-apply separation, no-overwrite scheduled task registration, publisher host allowlist, first-publication vs updated timestamp distinction, bounded concurrency/response sizes, rights-gated display contract, atomic local cache replace/readback, staged D1 monotonic write/readback and ambiguous-outcome recovery.
- Domain-bound: Iran-specific publisher/source registry, R25 article-body selectors, R41 schema/key and R46 compatibility receipts, GOV.UK content API contract, Iran display payload/retention schema and Windows task identities.
- Do not treat `ARTICLE_METADATA_REVIEWED` as a licence approval or public display approval. Keep rightsVerified/displayEligible false until separate publisher-rights review.
- No new global executable skill promoted. No test/build/network/API/task scheduler/PC cache/D1/score/publication/workflow/schedule or production operation.

## Cumulative inventory
| Metric | Batch299 | Batch300 |
|---|---:|---:|
| Product unique paths | 1,067 | 1,075 |
| Controller unique paths | 292 | 292 |
| Total unique paths | 1,359 | 1,367 |
| MJS unique paths | 1,343 | 1,351 |
| Non-MJS unique paths | 16 | 16 |
| MJS denominator | 3,485 | 3,485 |
| Completion | 38.54% | 38.77% |
| Remaining MJS | 2,142 | 2,134 |

- Duplicate register: 83 paths / 98 additional occurrences (unchanged).
- Next: Batch301 — next eight unregistered Product MJS, pinned tree and double-fetch SHA, side-effect/rights/test review, update three ledgers and #6869 receipt.
- Evidence scope: pinned GitHub source tree static inspection only. No task registration status, current PC cache, live source availability, licences, D1 read/write, public display or production state verified.