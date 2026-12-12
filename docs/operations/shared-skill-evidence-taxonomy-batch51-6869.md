# #6869 Batch51 success/failure evidence taxonomy
Pinned branch codex/shared-skill-library-20261212. Sources: controller/common.mjs blob c30be898dd62daf9413628ba3111991bb8921763; controller/engine.mjs blob 914f679e886be0554e9c6cbccd1ddf118937586a; controller/operations.mjs blob 56d08ee9fe8d7fd5192f93931ab429443246996d; controller/worker.mjs blob 1e96ab2a3edd1dc29c6e5fdf854f34a306588956; docs/SUCCESS_EVIDENCE_REUSE.md blob 58ea96330704ed6d604968c2149a608846a661e9.
## Outcome taxonomy and reuse rules
- PASS: handler returned accepted success; still scope-specific. Must separately attest requested effect (test, install, publication, D1/API/UI).
- FAIL: known failed execution or timeout. Keep code, phase, firstFail and result pair; do not relabel as infrastructure-wide outage without independent proof.
- BLOCKED: policy, approval, resource, or prerequisite gate stopped work. Preserve candidateExecuted/mutationStarted and zero-effect claims only when explicitly returned. Retry only under documented disposition.
- STATE_UNKNOWN: termination or protected-state observation uncertain. Keep leases/resources when engine says so; reconcile before retry. Never treat as FAIL or PASS.
- PARTIAL/DEFERRED/NOT_RECORDED: evidence gap, not success and not necessarily system fault. Keep scope and missing field explicit.
## Engine-level verified controls
- Request payload SHA and requestId provide idempotent replay; same request reuses prior terminal PASS/FAIL/BLOCKED/STATE_UNKNOWN result without re-execution. A narrowly defined memory-admission BLOCKED result permits manual same-request reevaluation only when no mutation started and all required zero-effect fields match.
- Worker timeout/invalid receipt becomes termination-unknown; engine retains resource leases and returns STATE_UNKNOWN. Ordinary confirmed timeout is FAIL/JOB_EXECUTION_TIMEOUT.
- Post-run protected-state observation failure converts otherwise PASS read-only work to STATE_UNKNOWN; an observed protected-state change fails the check.
- Public logs for non-private repositories collapse to status plus PUBLIC_LOCAL_RESULT_REDACTED. Public report projection exposes bounded typed evidence and SHA, not raw configuration/free text. Protected local ledger retains original report.
## Existing evidence reuse policy
The existing SUCCESS_EVIDENCE_REUSE.md is canonical. It already links successful Windows execution examples and known regressions (#860 JSON/TXT 1/2; #874 missing import path not displayed). Do not duplicate or rewrite its examples. Six-link evidence chain: scope, approval manifest/hash, actual execution/run/source, JSON/TXT pair and remote reread, verified effect, unverified/deferred scope.
Representative boundaries: Cloudflare read-only active snapshot is not current source attestation or write permission; Writer install is not publication success; #883 D1 NOT_RECORDED remains unknown; Controller installation is not downstream feature install. Preserve these distinctions.
## Skill-index implications
Index evidence by outcome, operation ID, request/run ID, immutable source SHA, result JSON/TXT paths, evidence pair completeness, effect class, protected-state status, and outstanding gaps. Do not copy raw result bodies or secrets into shared skill metadata. Link to canonical source evidence; no new execution authority.
No operations invoked; no tests executed; no path-count credit. Historical total remains provisional 293/3485 (8.41%); 36 Controller records from B33–35 and denominator 3485 remain unverified. No production code, workflow, runner, schedule or operation changes.
Next: inspect evidence pair/reuse tests and known failure regressions only where relevant; recover B33–35 from history if accessible; do not create duplicate evidence or extra gates.
