# Batch297 — Product MJS 정적 조사 및 인벤토리 갱신

- 작업 이슈: #6869
- 전용 브랜치: codex/shared-skill-library-20261212
- Product 저장소 pinned commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022
- Product tree SHA: ddf902ad35713fd876843f0aacd2e61fb542e91d (recursive, not truncated)
- 신규 Product MJS 8개, exact-path duplicate 0. Source double-fetch SHA 일치 및 pinned tree Blob SHA 일치 8/8.

## 조사 대상

| Path | Blob SHA | 유형 / 정적 계약 |
|---|---|---|
| scripts/candidate-shell-r7.test.mjs | 3f7ef73bdf2e27e1e61b698f3e2e74bc0686a9b4 | Candidate static shell tests. 26 allowlisted routes, GET/HEAD/RSC content type, asset-only serving and identity header stripping, no SSR fallback, redirects and CSS-only preload filter behavior. 테스트 자산. |
| scripts/check-api-operations.mjs | 3d1719f58a76549a661285f82e493aba5e721d56 | API registry static checker: D1 binding equals DB, provider IDs unique, schedules exist, quota evidence link present, source/storage paths remain within repo and exist, EXISTING_D1 has storage module. It explicitly does not verify live quota, call providers or prove DB persistence. |
| scripts/check-candidate-r52.mjs | 95ec58b7dc9fcf6cee2421e17858c9726b6fac4a | Candidate R52 deployment contract checker. Checks compiled writer linkage, branch gate, Wrangler candidate name/account/custom-domain routes/no preview or workers.dev/no crons, D1 binding IDs, vars, write guard/bundle contents, protected Production source identity and queue wiring. Requires already generated dist; not a standalone read-only source-only check. |
| scripts/check-candidate-writer-linkage-r3.mjs | d3f014d96ffef7eff290ea1f700c145a2c21a0d7 | Compiled bundle static linkage validator. Parses bundled JS modules, resolves named re-exports/import aliases and dynamic chunk refs, requires a single writer entry/bridge and three expected callable targets. |
| scripts/check-candidate-writer-scheduled-r3.mjs | 8dc763e255c98b944434b05face0c3d0f3562794 | Local-only scheduled-handler integration harness. Builds temporary Wrangler config and local CORE/HISTORY D1 fixtures, starts local Workerd, triggers final entry's scheduled export and checks ALREADY_RUNNING lease behavior; removes adapter and terminates worker. Side-effectful local test harness, not safe to invoke casually. |
| scripts/check-production-source-identity.mjs | fa7c323a81e0cfc128e660b574f2bc3bbf1b742f | Git working-tree identity check: records protected path HEAD tree hashes and requires unstaged/staged diffs absent for app/lib/db/worker index/middleware. It checks local Git HEAD state only, not remote deployment identity or runtime equivalence. |
| scripts/ci-bundle-baseline-resolve.mjs | 16a9ca89e65b5e86a03aa07b5fce1c13f77fecef | Optional CI prior-bundle baseline resolver. Restricts GitHub Actions GET resources to recent successful main push workflow runs and one named artifact; bounded gh download, no logs/deploy/write API; missing baseline remains unavailable/unverified, not zero delta. |
| scripts/ci-continuous-benchmark-r2.mjs | 785cee9197ca1f6a64009bd6d748c89c25e6d264 | Read-only Actions CI timing telemetry. Reads at most 10 completed main-push runs and exact attempt job inventories, bounded groups of five; validates timestamps/statuses; reports queue/run medians/p90 and two five-run windows. Descriptive only, autoBudgetGate=false; writes report artifact only when invoked in CI. |

## 보안·권한·실행 경계

- Candidate shell tests establish the intended contract (26 routes; 104 asset reads across GET/HEAD and HTML/RSC combinations; no framework SSR fallback for allowed shells; non-GET blocked). These are test assertions, not proof that any deployed worker currently serves the routes.
- API operations checker verifies source/config references and registry structure only. Quota note URL presence is not live quota evidence; DB binding identity is a config assertion, not live DB connection proof.
- R52 checker reads generated dist and imports source/build-linkage helpers. It asserts a specific candidate config including a custom domain and D1 IDs; this inventory does not validate actual Cloudflare account, deployed worker, domain ownership or remote resources.
- Compiled writer linkage checker uses TypeScript parser to inspect generated bundle graph and callable exports; a successful graph would not prove the callable target's runtime behavior or job outcomes.
- Scheduled integration script creates temporary local fixtures and a local worker, executes scheduled handler code, and writes work logs/results. It is specifically local-only and should remain isolated; it was not run here. It tests ALREADY_RUNNING guard path, not provider collection or successful publication.
- Production source identity script compares the current checkout's git HEAD and staged/unstaged protected path diffs. It cannot prove that Cloudflare production uses that same commit.
- CI baseline and benchmark scripts are GET-only against fixed GitHub Actions resources, but require GITHUB_TOKEN in their intended runner environment. The baseline helper downloads an existing artifact using gh. Benchmark helper writes report.json under artifacts in CI. Neither was invoked, and neither is a deployment/release gate.
- Candidate and CI-specific logic is policy-bound; do not promote scripts wholesale as generic shared skills. Extract narrowly reusable parsers only with separate review and contracts.

## Test / workflow relationships

- scripts/candidate-shell-r7.test.mjs is included in candidate R52 build/test sequence and Node workflow candidate read-contract step. It also tests candidate CSS preload logic.
- scripts/check-candidate-r52.mjs is invoked after build-candidate-r52.mjs and imports check-candidate-writer-linkage-r3.mjs plus check-production-source-identity.mjs.
- scripts/check-candidate-writer-linkage-r3.mjs has tests/candidate-writer-linkage-r3.test.mjs, which tests alias/re-export resolution and missing dynamic bridge rejection.
- scripts/check-candidate-writer-scheduled-r3.mjs is invoked by R52 build orchestrator; it runs a local Workerd/D1 scheduled integration fixture. No dedicated test file identified in targeted search.
- scripts/check-api-operations.mjs is documented in README and docs/API_OPERATIONS_R1.md; those docs explicitly limit it to static registry/path checks rather than quota/operations verification.
- scripts/ci-bundle-baseline-resolve.mjs has tests/ci-bundle-baseline-resolve.test.mjs for bounded resources, unavailable artifact, duplicate IDs, GET allowlist and optional continuation semantics.
- scripts/ci-continuous-benchmark-r2.mjs has tests/ci-continuous-benchmark-r2.test.mjs for windows/percentiles, incomplete samples, timestamp integrity, exact Actions resources and concurrency cap.
- Six related test/config/documentation integration paths were inspected. Tests/scripts/workflows were not executed by this batch.

## Reuse classification

- Reusable concepts only after extraction: static bundle graph/callable resolution, allowlisted GitHub Actions GET client, bounded time-series percentile summaries, branch and protected-path drift assertions.
- Domain-bound logic: candidate R52 deployment shape, specific writer lanes/cron names/D1 bindings, named shell route table, API operation registry taxonomy and exact workflow resource names.
- Side-effectful local scheduled harness and candidate build checker must never be treated as generic read-only tools. CI scripts can call GitHub and write CI artifacts when invoked; static review does not imply invocation occurred.
- Test files are not executable production skills. No new global executable skill promoted in this batch.
- No runtime/test/build/CI/GitHub API download, Wrangler, provider/network, DB/D1, PC, score, publication, workflow, schedule or production/config action was performed.

## Cumulative inventory
| Metric | Batch296 | Batch297 |
|---|---:|---:|
| Product unique paths | 1,043 | 1,051 |
| Controller unique paths | 292 | 292 |
| Total unique paths | 1,335 | 1,343 |
| MJS unique paths | 1,319 | 1,327 |
| Non-MJS unique paths | 16 | 16 |
| MJS denominator | 3,485 | 3,485 |
| Completion | 37.88% | 38.08% |
| Remaining MJS | 2,166 | 2,158 |

- Duplicate register: 83 paths / 98 additional occurrences (unchanged).
- Next: Batch298 — next eight unregistered Product MJS assets, pinned-tree + double-fetch SHA, static authority/side-effect/test mapping, update three ledgers and #6869 receipt.
- Evidence scope: pinned source tree static inspection only. No test/build pass, CI result, GitHub artifact download, local scheduled pass, DB isolation, production/deployment identity or runtime security claim.