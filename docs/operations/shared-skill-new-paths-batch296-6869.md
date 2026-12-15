# Batch296 — Product MJS 정적 조사 및 인벤토리 갱신

- 작업 이슈: #6869
- 전용 브랜치: codex/shared-skill-library-20261212
- Product 저장소 pinned commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022
- Product tree SHA: ddf902ad35713fd876843f0aacd2e61fb542e91d (recursive, not truncated)
- 신규 Product MJS 8개, exact-path duplicate 0.
- 각 source file을 같은 pinned commit에서 2회 조회. Source Blob SHA 일치 8/8 및 pinned tree Blob SHA 일치 8/8.

## 조사 대상

| Path | Blob SHA | 분류 / 주요 계약 |
|---|---|---|
| scripts/build-candidate-r52.mjs | 0ea6828ef4482b7b709c610cea08f67993fcee7e | 후보 R52 빌드·렌더 실행기. main branch gate, 여러 사전 테스트 실행, Vite render build, local Wrangler Workerd 렌더, allowlisted shell routes RSC 추출, candidate build, asset hash 동일성 확인, artifact emit 및 최종 checks를 순서대로 수행. 명백한 실행 오케스트레이터이며 안전한 공통 스킬 후보가 아님. 이 조사에서는 실행하지 않음. |
| scripts/candidate-2db-import-boundary.mjs | 97980594d04ac574cbf6b3b657222a6a66391ba3 | Candidate dual-DB Vite import transform. CORE/HISTORY env rewrite, read-history reader DB_HISTORY routing, scheduled writer exception, credit component function wrapping, KFG postcheck error category mapping, earnings initializer bypass. 경로·호출 맥락에 종속된 빌드 변환. |
| scripts/candidate-2db-r5.test.mjs | fef07fc935d7a42e321c8347135a9a1e9a60f9cf | Dual DB boundary tests. CORE/HISTORY routing, scheduled Korea store behavior, SELECT-only history readers, writes/arbitrary SQL denied, table absence no fallback, import transform scoping, no-schedule/no-internal access and quota-safe error category. 테스트 자산. |
| scripts/candidate-branch-gate.mjs | 0f45422fcf05ac86a9c510e639474c1d82649651 | Candidate build branch policy. local git branch and CI branch env must equal main; detached build requires CI branch assertion. |
| scripts/candidate-css-only-preload-r1.mjs | 3896304583b8ce4734944fb95d0ddf624aa3fc5a | HTML transform that removes only a strict allowlisted pair of known CSS-only virtual JS modulepreload hints when absent from emitted assets. Retains real JS, scripts and unrelated links. |
| scripts/candidate-guard.test.mjs | dd2f1991eae59be344be121c91ffbfeca225c620 | Candidate general guard tests. Public feed SELECT, internal/mutating route blocked, identity/header sanitization, native DB writes denied, import mediation and candidate store read-only behavior. Test file only. |
| scripts/candidate-import-boundary.mjs | 47374250b3b58f3986a168b01c38f153a09bd06f | Vite import mediation for application code: Cloudflare env import and app operational store references rewritten to candidate adapters; dynamic unmediated binding import rejected. |
| scripts/candidate-r5-ui.mjs | 2f12a31078283b2129dc78dba2cd85c3a8f45976 | Candidate-only UI build transform. CSS selector removal, guarded summary JSX edits and middleware canonical redirect bypass for candidate builds. Strongly environment-specific transform; not general UI skill. |

## Static review / security boundaries

- Build orchestrator has substantial side effects: runs Node test processes, Vite builds, starts Wrangler local server, fetches allowlisted localhost routes, writes build artifacts and migration manifest. It does not establish production deployment; this task did not invoke it. Build-time output does not prove deployed runtime behavior.
- Branch gate rejects non-main branch/CI contexts. It is a guard, not authorization by itself; detached context without explicit CI branch is rejected.
- Candidate import boundary mediates static application imports; unknown/dynamic binding paths are rejected. This is a source-transform boundary, not proof every runtime dependency or arbitrary worker path is covered.
- Dual DB transform routes selected historical read paths to DB_HISTORY and preserves ordinary CORE use. A scheduled writer import exception intentionally retains native behavior; test-only transformation must not be confused with blanket read-only behavior.
- General candidate guard and dual-DB wrappers deny mutation methods/SQL and block non-public routes before application dispatch. Static tests assert these boundaries, but tests were not run here.
- CSS preload transform is tightly allowlisted to known CSS-only module names and same-origin /assets paths; it removes no generic script preload. Do not broaden its regex without additional asset-level verification.
- Candidate UI transform modifies middleware and dashboard markup only when known code anchors match; throws when source shape drifts. Do not reuse against production or silently weaken the assertions.

## Test and relationship map

- scripts/build-candidate-r52.mjs references tests/tailwind-runtime-sources-r7.test.mjs, tests/candidate-writer-linkage-r3.test.mjs, tests/projection-input-r60.test.mjs, tests/macro-result-contract-r61.test.mjs, tests/stored-diagnostic-r61.test.mjs and invokes scripts/check-candidate-r52.mjs plus scripts/check-candidate-writer-scheduled-r3.mjs. These are configured steps only; not run during this inventory batch.
- scripts/candidate-2db-r5.test.mjs directly tests scripts/candidate-2db-import-boundary.mjs; it is present in same batch and has been inspected statically.
- scripts/candidate-guard.test.mjs exercises scripts/candidate-import-boundary.mjs and read-only candidate worker/DB adapters.
- scripts/candidate-css-only-preload-r1.mjs is referenced by build-candidate-r52.mjs and scripts/candidate-shell-r7.test.mjs.
- scripts/candidate-branch-gate.mjs is invoked by build-candidate-r52.mjs and has a direct script execution guard.
- scripts/candidate-r5-ui.mjs is configured in Vite candidate config(s); no standalone unit test specifically for this transform was identified in targeted searches.
- Six test/config integration files identified; tests executed 0. No test, build, worker, Wrangler or command invocation was made.

## Reuse classification

- Candidate reusable concepts (extract only with explicit generic contracts): allowlisted import mediation, read-only DB wrappers, branch guard fail-closed checks, content-addressed build asset identity, strict HTML asset allowlists and build-anchor drift failure.
- Domain/environment-specific: CORE/HISTORY bindings, Korea history store exceptions, credit/liquidity module rewrite, KFG endpoint/error contract, R52 shell routes/RSC extraction and named dashboard CSS/JS selectors.
- Test files are not production skills. Build orchestrator is executable and side-effectful, not a safe shared helper. CSS/UI transform helpers are tightly candidate-build-specific.
- No new global executable skill promoted. The batch catalogs behavior and guard boundaries; it does not authorize candidate build, deploy, migrations or production changes.
- Runtime/test/build/CI/Wrangler, network/provider, DB/D1, PC, score, public API, publication, workflow, schedule and production/config actions: none.

## Cumulative inventory
| Metric | Batch295 | Batch296 |
|---|---:|---:|
| Product unique paths | 1,035 | 1,043 |
| Controller unique paths | 292 | 292 |
| Total unique paths | 1,327 | 1,335 |
| MJS unique paths | 1,311 | 1,319 |
| Non-MJS unique paths | 16 | 16 |
| MJS denominator | 3,485 | 3,485 |
| Completion | 37.59% | 37.88% |
| Remaining MJS | 2,174 | 2,166 |

- Duplicate register: 83 paths / 98 additional occurrences (unchanged).
- Next: Batch297 — next eight unregistered Product MJS, pinned-tree and double-fetch SHA validation, static behavior/authority/test mapping, update three ledgers and issue receipt.
- Evidence scope: pinned GitHub source tree static inspection only. No runtime/test pass, build artifact, CI state, branch status, DB isolation, deployment identity, security audit or Production suitability claimed.