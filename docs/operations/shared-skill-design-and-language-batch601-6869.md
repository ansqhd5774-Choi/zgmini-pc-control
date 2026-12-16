# #6869 Batch601 — descriptor draft, benchmark protocol and app TSX evidence

> **DEPRECATED / 구형 실행 지침 폐기 — 2026-12-16 KST.** 이 문서는 과거 조사·검증 증거 전용이다. 작업 순서, 스킬 스키마·ID, 색인 위치, 완료 기준 및 Next 항목은 현행 [R2.0 단일 지침](ZGMINI_SHARED_SKILL_LIBRARY_GUIDELINE_R2.md)으로 대체한다. 기존 원본 해시·증거는 유지하며, 이 문서로 잔여 TSX 전수 조사 또는 별도 색인 구축을 재개하지 않는다. R2.0은 기존 공통 운영·보안 계약을 대체하지 않는다.

Research/design only. Controller pin 484f239bbe4ebdb8a9a42bf437098486dedf6b57; Product pin 584c3aec41edb91ca0b3a51c467fcddc9efa9022. B600 design reconciliation and P1 evidence read back.

## Material correction to B56
Direct inspection of controller/operations.mjs blob 56d08ee9fe8d7fd5192f93931ab429443246996d establishes:
- L332 process-inventory-readonly calls inspectProcessInventoryReadonly, then nativeCoreForDataRoot; NOT inspectServiceTaskInventoryReadonly.
- L333 process-service-task-inventory-readonly calls inspectServiceTaskInventoryReadonly.
- L670–675 source-audit is inline GitHub commit and branch verification, NOT inspectThemeL7RuntimeReadonly (next branch).
B56 automated handler association is therefore unreliable for at least two rows; use this correction rather than those rows. Other mappings need exact branch-bounded reconciliation before certification. This is a documentation defect, not an observed execution defect.

## Metadata-only descriptor R0.1 proposal
Required fields: stable skillId (existing operation ID for operation kind), purpose, kind, immutable source repo/commit/blob/path/symbol or line range, input/output contract reference, prerequisites, dependency references, authority/effect scope, resource/timeout registry reference, validation evidence, failure evidence, recovery guidance, compatible versions, owner and lifecycle status. Unknown values explicit UNKNOWN; do not invent owner or installed version. Metadata is not an executable manifest, authority grant or new gate. Existing validator and policy remain authoritative. Lifecycle candidate -> independently reviewed -> verified for exact version -> superseded/deprecated; never delete original evidence or assume old permission transfers.
All P1 use base request envelope referenced in B56 except writer preimage extension; A/light/60s recorded in B56, recheck current installed registry before any future execution. Common recovery: inspect original request/result identity, distinguish failure from delivery uncertainty, use existing reconciliation; never blindly replay. All seven candidate status, historical receipt references from P1, current installed compatibility UNKNOWN.
| ID | Purpose / existing source | Output / effect boundary | Evidence / unresolved |
|---|---|---|---|
| process-inventory-readonly | process snapshot; dispatcher L332, fixed Windows probe | PROCESS_INVENTORY_COLLECTED or STATE_UNKNOWN; bounded sanitized output, native identity separate | #6085 historical; current runtime unknown |
| process-service-task-inventory-readonly | separate service/task probe L333 | SERVICE_TASK_INVENTORY_COLLECTED or STATE_UNKNOWN; no raw command lines | #6107 historical redacted |
| pc-source-preflight | inspectPcSource; trusted task XML and data root | selected/active or static trace; runtime verification separate | #4010 static only |
| pc-source-origin-readonly | inspectPcSourceOrigin; bounded approved roots | candidate/config identity, ambiguity fail closed | #4096 static only |
| writer-install-preimage-readonly | inspectWriterInstallPreimage; exact manifest path/hash extension | scoped preimage hashes; no installation authorization | #6860 historical 1.844s; not benchmark |
| core-status | inline composite; trusted context | selected/active/completed; private stage marker writes possible | #6067; not generic no-write |
| source-audit | dispatcher L670–675, existing validated request | two GitHub reads, each 20s timeout, exact commit and branch equality; SOURCE_COMMIT_READONLY_VERIFIED, no candidate execution | #113; SOURCE_COMMIT_LOOKUP_FAILED / SOURCE_SHA_MISMATCH / SOURCE_BRANCH_LOOKUP_FAILED / SOURCE_BRANCH_HEAD_CHANGED; dedicated test not located |
Historical full receipt links remain in shared-skill-p1-evidence-6869.md. Exact callee dependency closure, independent current validation, failure receipts and owner still unresolved.

## Benchmark protocol proposal
Pilot A source-audit (remote source identity); pilot B process-inventory-readonly (Windows snapshot). Compare existing manual/rewrite workflow versus descriptor-based retrieval using identical target, evidence requirement, access and installed version. Proposed five paired trials per pilot, alternate order, separately record cold/warm conditions; no mutation replay, no actual PC invocation under current research scope. Exclude neither errors nor retries from elapsed time. Record trialId, pilot, mode, source identity, environment, start/end, GitHub calls, rewritten lines, retries, user interventions, result criterion, pass/fail/unknown, evidence link. Report per-pilot median/range and paired deltas, success numerator/denominator and unknowns separately. Acceptance proposal: same evidence quality and authority boundaries, no regression in success, lower median elapsed or calls; no numerical gain asserted before measurement. This is a proposed design, not approved operational trial.

## App TSX inventory
Fixed tree ddf902ad35713fd876843f0aacd2e61fb542e91d; 132 remaining app paths excluding historical asset-bubble panel. Eight bodies retrieved, SHA matches 8/8, selected excerpts reviewed.
| Path | Blob | Classification |
|---|---|---|
| app/about-intro-popup.tsx | 4d693db41ed60d1f872ee27d5631c8bd7f045866 | dialog lifecycle, storage failure fallback, existing bootstrap policy |
| app/about/page.tsx | 1ce40cfa05a7ad1f54d3518d404269ccbf012fda | domain content, SEO metadata and JSON-LD reuse |
| app/asset-bubble/asset-favorite-button.tsx | 74188dde57d06b1e26c93c72c8a8253c75491f57 | preference storage and domain-specific stable reorder |
| app/asset-bubble/page.tsx | afab488dcfdbc6182547b9aecc16f80b33a4e957 | domain page composition and metadata |
| app/beginner-risk-guide.tsx | af972222359056e3a56c4137a90affa361e7bb10 | domain configuration, methodology explanation; large excerpt only |
| app/companies/[company]/page.tsx | e3c12e625a9b4a2a051c64c03147a21b0eac97ab | route identity admission and independent stored reads |
| app/companies/company-detail.tsx | 1965dfb60e283a4c1551046a77114d4ab59ecc75 | financial fact units and stored filing presentation |
| app/companies/company-directory.tsx | ffd45433ff14e753178b8351b07b6438b9f6f2fb | existing rank/route/score helpers, image fallback |
Reuse existing helpers and layouts; do not generalize financial methodology, domain order or SEO copy. Review storage bounds, DOM ownership in reorder, missing data/unit semantics and route identity. No runtime defects established.
Source evidence 3790/3914 (96.83%), TSX 97/221, remaining 124 app TSX. Design workstreams not certified complete. Next B602: exact branch-bounded audit of B56 handler mappings across all 77 registered operations; record corrections, then continue app inventory. No operational changes, tests or PC execution.
