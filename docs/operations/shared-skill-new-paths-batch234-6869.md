# #6869 Shared skill survey — Batch234

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch233 commit: `4ef225e6900c265a1ea6f9c8553eed5ff027c428`.
- Previous Batch233 ledger blob: `7b512993f010552ace56c5e7e9d4048e2897f552`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Product recursive tree: 3,057 entries; `truncated=false`.
- Previous cumulative count: 1,103 / 3,485 = 31.65%, Controller 292 / Product 811.
- Eight complete Product test-contract files were reviewed. Each was fetched twice from the fixed Product commit; repeated Blob SHA values matched 8/8 and each matched its pinned recursive tree Blob SHA.
- Static source/test-contract review only. No tests/scripts, security scanners, browser harnesses, CI runs, build, provider/API/database calls, PC access, production change, installation, publication, workflow or schedule/configuration change was performed.
- Denominator remains the inherited 3,485 historical survey units, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch233 ledger and confirmed Blob SHA `7b512993f010552ace56c5e7e9d4048e2897f552`.
- Confirmed dedicated control branch HEAD `4ef225e6900c265a1ea6f9c8553eed5ff027c428`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Product baseline has 124 paths; consolidated index has 183 verified asset versions, 0 UNKNOWN, and 218 unique verified Product paths including baseline. Consolidated index Blob SHA: `88bf0d514330f701bf518785629468a825225d48`.
- Re-fetched all 236 #6869 issue comments. All eight selected exact paths have zero matches in comment bodies.
- All eight paths exist in the pinned Product tree and are absent from the B75 Product baseline, B76–B164 consolidated Product entries and the complete #6869 comment set. Exact-path duplicates: 0.
- Two-fetch source SHA verification: 8/8; pinned tree SHA verification: 8/8; partial/failed reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/ci-secret-scan-range.test.mjs` | `5c4d075cbe3006c241a7fa21831724ceee78260a` | 2,580 | Resolves Gitleaks scan ranges by event type: push scans all introduced history without first-parent filtering; same-repository PR scans base..head; forks are rejected before privileged scanning; manual dispatch covers all head ancestors. Git object types and non-empty rev-list output are validated. Workflow test requires pinned scanner image, full history, redacted failure and fail-closed range validation. | Reusable trusted-event/range-selection contract. Never expose privileged secret scanning to fork PRs; no invalid object/range can be reported as a successful scan. The test inspects workflow source; no scanner was executed. |
| 2 | `tests/ci-architecture-boundary.test.mjs` | `b1ed87a01c283ee1728853bdf4ce855dcb4da749` | 4,428 | Detects static import, re-export, dynamic import and require edges from public app/components into private PC Writer/Controller paths. Allows approved Worker projection imports, avoids comment/string false positives, limits repository scan to configured root areas, and reports exact file/line. Existing Node CI wiring is checked for mandatory enforcement. | Reusable architecture-boundary static analyzer. Keep scope and alias policy explicit; do not overstate regex/source inspection as full TypeScript/module graph resolution. Tests do not run the workflow. |
| 3 | `tests/ci-failure-log-diagnostics.test.mjs` | `063ab12764213d270cdeb6642b94003fae1bc996` | 7,100 | Classifies known failure signatures while returning only signal/category/confidence/next action, not raw logs. Unknown/empty output remains unclassified. Extracts only explicitly failed-step ZIP entries (stored/deflated), does not borrow another step's log, and rejects malformed/oversized archives without exposing secrets. | Reusable privacy-bounded diagnostic pipeline. Root cause must not be guessed from unmatched text; step identity binds evidence; logs and token-like strings must never be copied to issue/report output. |
| 4 | `tests/ci-failure-issue.test.mjs` | `66c1651b3b513de5bf0e374eff087b0e742a0b8f` | 36,640 | Tests failure intake based on exact workflow/run/attempt/job/step identity, pagination and completeness checks, metadata-only idempotent issue creation/readback, closed receipt reuse, and queued handling for overlapping events. Stage recommendations remain bounded; optional rerun eligibility is limited to one high-confidence transient failure and only after durable incident evidence. | Reusable incident-intake and evidence receipt contract. Unknown causes remain distinct by run/attempt; incomplete job/comment pages block writes; no raw log is published. Rerun is narrow and bounded, not generic retry. Static only; no issue writer or rerun executed. |
| 5 | `tests/ci-lint-debt-proof.test.mjs` | `6869eb1eb3ae3ffa6b59adeb7b077266ee06ef9f` | 3,635 | Compares base/head lint diagnostics using exact source/diff evidence; only unchanged eligible test-file helper debt can be classified separately. New/duplicate/fatal/security/React-effect diagnostics, changed function bodies/messages, forged diffs, unknown inputs and production files remain blocking. Narrow changed-path eligibility excludes config, lockfile, workflow and helper-file changes. | Reusable baseline-debt proof, not a blanket lint waiver. Preserve exact input/HEAD/diff proof and keep ineligible diagnostics blocking. Test includes local temporary Git/ESLint fixtures; nothing was run during this survey. |
| 6 | `tests/ci-lint-shadow.test.mjs` | `76bffd3839ccb80a7b6cc2fcffcd161ee8af7258` | 3,739 | Shadow comparison uses diagnostic multisets and source-line context to match only unchanged errors shifted by unrelated edits. New/duplicate/fatal diagnostics remain unmatched; only modified exact paths are compared; invalid paths, dirty files, tool failure and wrong HEAD fail closed. | Reusable non-gating lint comparison. Added files remain uncompared, tool failure/dirty inputs cannot claim matches, and shadow metrics must not silently become a CI waiver or PASS. |
| 7 | `tests/ci-performance-lab.test.mjs` | `7dfa56b404aea4d8ae25fde6afcbf66279a1abe4` | 3,935 | Normalizes fixed performance metrics while retaining genuine zero and null for missing/invalid values; compares only same fixture/browser/viewport; budgets require an explicitly approved comparable-source policy. Local-only runner blocks remote origins, non-CI invocation and mock-data invention. | Reusable isolated performance evidence. Browser/fixture/viewport identity is part of comparability; absent thresholds are not budgets; measured exceedance is not global CI approval. No performance/browser lab was run. |
| 8 | `tests/ci-supply-chain-pr-review.test.mjs` | `2b1c1b8392150648eebbb95d4cd0532dde53bd1d` | 4,125 | Compares npm lockfile v3 package deltas; separates added/modified/removed dependencies; detects nonstandard source, missing SRI, install scripts and same-version tarball/integrity changes. Reports only metadata and warning codes, not raw registry URLs or SRI strings. Existing Node CI review artifact is advisory while npm audit remains a mandatory gate. | Reusable dependency-diff review without leaking credentials or integrity values. Advisory supply-chain metadata must not replace mandatory vulnerability auditing or be presented as a security clearance. Static workflow inspection only. |

## Cross-file conclusions and reuse boundaries

1. **Security scanning must be anchored to trusted Git event identity.** Determine the exact commit range from event metadata, validate Git object types, scan merge/non-first-parent history, and refuse fork-originated privileged scans.
2. **Public/private runtime boundaries should be checked statically and narrowly.** Detect direct import forms and exact forbidden targets, but describe the result as source-boundary evidence rather than a complete semantic dependency proof.
3. **Failure diagnosis is a privacy transformation, not log forwarding.** Extract only the failed step's evidence, classify known signatures, preserve unknown state when evidence is weak, and never persist raw trace/secrets in issue comments.
4. **Incident intake needs exact identity and durable idempotency.** Workflow/run attempt/job/step identity, full pagination, remote create readback and receipt reuse prevent duplicate or misattributed incidents. Missing evidence blocks writes.
5. **Lint debt must be proven against the exact base/head input.** Only a tightly delimited existing test helper diagnostic may be separated; changed/new/fatal/security/configuration diagnostics remain blocking.
6. **Lint shadowing is advisory evidence only.** Exact changed paths, clean worktree, matching HEAD, source context and multiset comparison are prerequisites; new files and tool failures remain uncompared.
7. **Performance budgets require comparable and approved evidence.** Browser version, fixture and viewport must match; missing metrics stay null and thresholds need explicit approval.
8. **Dependency review and vulnerability audit have different roles.** Lockfile delta warnings help explain package provenance/changes, while the existing required audit remains the security gate.

These contracts are reusable patterns observed in Product test sources. They are not evidence that a live secret scan, architecture workflow, CI incident, lint run, performance session, supply-chain scan or production deployment was executed successfully.

## Accounting and resume

- Previous cumulative count: **1,103 / 3,485 = 31.65%**, Controller 292 / Product 811.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8 and pinned tree SHA matches 8/8. Partial reads 0; unresolved paths 0.
- Exact-path overlap with B75 Product baseline: **0**.
- Exact-path overlap with B76–B164 consolidated Product entries: **0**.
- Exact-path matches against #6869's 236 returned comments: **0**.
- New cumulative completed count: **1,111 / 3,485 = 31.88%**.
- New totals: Controller **292** / Product **819**; remaining **2,374**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch234 is static evidence only. No tests/scripts, scanners, CI/browser execution, database/provider/API calls, PC access, production changes, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch235**. Preserve B75–234 source/ledger pins and exclude every previously indexed or mentioned path.
