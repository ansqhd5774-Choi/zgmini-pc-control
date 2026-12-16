# #6869 Batch610 — purpose-aligned practical reuse plan

> **DEPRECATED / 구형 실행 지침 폐기 — 2026-12-16 KST.** 이 문서는 과거 조사·검증 증거 전용이다. 작업 순서, 스킬 스키마·ID, 색인 위치, 완료 기준 및 Next 항목은 현행 [R2.0 단일 지침](ZGMINI_SHARED_SKILL_LIBRARY_GUIDELINE_R2.md)으로 대체한다. 기존 원본 해시·증거는 유지하며, 이 문서로 잔여 TSX 전수 조사 또는 별도 색인 구축을 재개하지 않는다. R2.0은 기존 공통 운영·보안 계약을 대체하지 않는다.

2026-12-16. User reconfirmed project purpose: reduce repeated GPT/Cline coding, time, failures and requests through shared verified skills. Stop treating TSX census as the priority. Existing source evidence 3846/3914 remains historical; 68 app TSX deferred, not required for pilot. Research/design only.

## Consolidated index
shared-skill-catalog-batch610-6869.json, commit 95c73982b4aa35a0c06882d38746cce3019272fb, readback verified. 77/77 unique registry IDs mapped to B602 dispatcher line ranges and original category. P1 7, P2 4, separate Cline 3, other scoped reference 63. This is a pointer index, not a duplicate allowlist or verification certificate. All installed compatibility UNKNOWN. Do not interpret scoped references as deprecated. 
Priority 11 candidates (existing P1/P2), purpose aliases:
| ID | Search intent | Boundary |
|---|---|---|
| source-audit | GitHub commit / branch identity | remote evidence, not actual PC |
| process-inventory-readonly | actual Windows process inventory | fixed probe; historical #6085 |
| process-service-task-inventory-readonly | services / scheduled tasks | separate fixed probe; historical #6107 |
| pc-source-preflight | current selected source / preflight | static and native evidence distinguished |
| pc-source-origin-readonly | source location / candidate identity | not active runtime proof |
| writer-install-preimage-readonly | preinstall original bytes/hash | existing manifest scope; no installation permission |
| core-status | Core selected/active/completed status | private stage writes possible |
| shared-resource-release-readonly | shared resource busy/idle observation | candidate snapshot, NOT release authorization; source 94e46e9328697fb076cd397011498161d5427f3e |
| controller-operating-audit-readonly | controller operation audit | existing inline handler L73/L543; detailed effects pending |
| core-runtime-source-readonly | actual Core process/source | fixed Windows task/process scope, UNKNOWN if not observable; source 2f2b6c883561cb773441e56e56d455e9f03a1e19 |
| runner-smoke | runner receipt | L547 receipt proves execution path only, not business completion |

## Existing reusable helper pointers (not independent operations)
controller/common.mjs c30be898dd62daf9413628ba3111991bb8921763: openSqliteReadonly L8, exclusive L18 (caller-scoped lease), validateRequest L198 (authoritative existing contract), under L261 (lexical containment only), writeJson L262, errorCode L300, readAllPages L301, publicJobLogEnvelope L315. Preserve original security boundaries and call sites. B53 also identifies maintenance-contract, independent-cas-projection, issue-lifecycle-review-evidence, pc-work-monitor.ps1 and runner-watchdog as scoped modules; never convert them into arbitrary shell or standalone unrestricted skill. Next review exact CMD/PS1 invocation patterns and source/evidence linkage rather than UI census.

## Three composition recipes (planning, not live execution)
A. Source mismatch: source-audit (remote commit/branch identity) and pc-source-origin-readonly (PC candidate identity) as distinct existing requests; compare after both receipts, then core-runtime-source-readonly if active Core proof is necessary. Never infer current runtime from remote HEAD or candidate root. 
B. Runner/PC diagnostic: runner-smoke for execution-path receipt, process-inventory-readonly and process-service-task-inventory-readonly for independent observations, core-status if relevant. Start sequentially; parallel only when existing seat/resource/authority admission and dependency conditions permit. Missing receipt -> reconcile original request/result pair; no duplicate submission. No fixture failure/timeout operations for ordinary diagnosis.
C. Installation preparation: source-audit and pc-source-preflight establish identity evidence; writer-install-preimage-readonly uses existing exact scoped manifest extension; shared-resource-release-readonly only observes candidate resource state, never grants release. Actual B install remains existing route and outside #6869 research. Any mismatch/UNKNOWN preserves original checkpoint, not permission to proceed. Each node preserves own request ID, source SHA, result receipt and separate success criterion. A single chat intent is not a new composite operation or proof that installed Controller accepts multi-step requests.

## Remaining core deliverables
1. Exact source and historical success/failure references for priority 11, including dependency/effect boundaries; P1 historical receipts already located, P2 not certified.
2. Search/read practical test using Korean task prompts and canonical index, record returned IDs, evidence-level mismatches and connector calls. No claim of independent blind trial yet.
3. Existing execution interface composition compatibility and checkpoint/receipt recovery design; no new gates.
4. Skill acquisition/handoff template referencing existing artifacts, no copied executable or automatic learning.
5. Source-only paired retrieval benchmark per B601, separately mark actual PC benchmark unperformed.
6. Update original issue with actionable findings and scope decision; no checklist closure until evidence meets each criterion.
No operational edits, PC requests, tests or runtime benchmark. Next B611: validate catalog search with actual connector retrieval and P2 source/evidence checks. 
