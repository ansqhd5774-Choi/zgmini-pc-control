# #6869 Shared skill survey — Batch245

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch244 commit: `71f07babb4b0fa3c30bad3b5a039245314350e91`.
- Previous Batch244 ledger blob: `1eaaa2744e9fd170c17c8b87e6904dd87298f1ac`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Product recursive tree: 3,057 entries; `truncated=false`.
- Previous cumulative count: 1,191 / 3,485 = 34.18%, Controller 292 / Product 899.
- Eight complete Product test-contract files were inspected. Each was fetched twice at the fixed source commit; repeated Blob SHA values matched 8/8 and matched the pinned recursive tree SHA 8/8.
- Static source/test-contract review only. No tests/scripts, PC access, provider calls, database/D1/API operations, publication, installation, production edits, workflow or schedule/configuration changes.
- Denominator remains the inherited historical survey population of 3,485, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch244 ledger; exact Blob SHA: `1eaaa2744e9fd170c17c8b87e6904dd87298f1ac`.
- Confirmed dedicated control branch HEAD: `71f07babb4b0fa3c30bad3b5a039245314350e91`.
- Re-fetched B75 Product baseline (124 paths) and B76–B164 consolidated index, Blob SHA `88bf0d514330f701bf518785629468a825225d48`.
- Re-fetched all 247 #6869 issue comments. All eight selected exact paths have zero matches in returned comment bodies.
- The eight selected paths are absent from the B75 Product baseline and B76–B164 consolidated index.
- Product recursive tree at the pinned commit is complete (`truncated=false)); every selected path exists in the tree.
- Exact-path duplicates against B75 baseline, B76–B164 consolidated index and the 247 issue comments: 0.
- Two-fetch source Blob SHA verification: 8/8; pinned recursive tree SHA verification: 8/8; partial/failed selected reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/candidate-writer-linkage-r3.test.mjs` | `e9aabc04e8c419a431e2512ee0e0030bca7eda74` | 1,616 | Builds a temporary module graph with a dynamic import, aliased named exports and three callable writer targets; verifies the linkage checker resolves them and rejects missing callable exports or a bridge with no supported linkage. | Reusable static module-linkage validation. Do not treat string/path presence as proof that an imported function is callable; do not mutate production files during the check. |
| 2 | `tests/candidate-writer-r1.test.mjs` | `39f9cf15a19e14afd26bc9bc7ad0ef03375ec1d0` | 5,790 | Tests scheduled writer ordering, read-only dual-environment separation, feed attempt short-circuit, single market execution, checkpoint-before-CORE enqueue, failure/lock suppression, sanitized failure output, unchanged-checkpoint skip, distinct Korea HISTORY lane, exact cron allowlist, PC collection ownership and deferred PC computation. | Reusable orchestration contract: distinguish collection from compute/publication; an attempted feed stops later heavy work; failed or locked work must not enqueue or manufacture checkpoints. Keep PC ownership and Cloudflare I/O exclusion explicit. |
| 3 | `tests/cline-development-adapter.test.mjs` | `7c85d2be458d3909c3bd9e8b600248eebfd05814` | 4,691 | Validates approved request/spec/source snapshot preparation, deterministic prompt construction, source preimage hashing and parsing of one completed local Cline result. Rejects missing approval, wrong source/path, symlink, prompt/output size limits, nonzero exit, invalid/duplicate/tool events, wrong model/provider, nonzero cost, incomplete result and stale patch. | Reusable adapter boundary between approved request and local model proposal. Model output is an untrusted proposal; tool events and any mismatch fail closed. No execution or patch application is authorized by adapter acceptance. |
| 4 | `tests/cline-development-patch-validator.test.mjs` | `ce40af98a607cc594323b138b88a46b6af29d4dc` | 4,316 | Requires exact source SHA, approved original path and regular non-executable file mode; validates patch envelope/request identity, approved path, before-SHA, actual content change, UTF-8/content limits, absence of null/invalid Unicode, duplicate/extra fields and stable input immutability. | Reusable preimage-bound patch validation. Reject traversal, case-mismatched paths, symlink/executable originals and command fields; validation is not a write/commit/merge operation. |
| 5 | `tests/cline-development-request-contract.test.mjs` | `de50766ed87b476fff57d8fe771878fb017aff4a` | 16,160 | Defines an exact request/approval-spec contract tied to requestId, issue, repository, source SHA, branch, operation, test profile, instruction and approved files. Rejects main/master, unapproved refs, unsafe paths (absolute, UNC, traversal, .git, ADS, reserved names, forbidden characters), missing/extra fields and byte/array limits. | Reusable least-privilege request contract. User instruction alone is not a complete approval; only the exact approved file subset and target branch are admissible. Never add arbitrary shell/command or model-selection fields. |
| 6 | `tests/cline-development-sdk.test.mjs` | `36dda8bcbce0aaf1dc436feb02850942c69c7809` | 5,186 | Enforces native SDK result shape and transcript binding to the approved prompt/output; tests fixed local Ollama provider/model/localhost endpoint, zero tools/extensions, disabled tool policies, one iteration and zero cost. Invalid approval prevents SDK loading; load/constructor/run failures are bounded and caller mutation cannot alter the approved snapshot. | Reusable SDK runtime isolation and transcript-integrity contract. CLI-shaped or tool-capable output is not interchangeable with the accepted SDK response; local test fixtures do not prove a live model runtime is installed or operational. |
| 7 | `tests/employment-r6-shared-writer-integration.test.mjs` | `ebda51ca8e3a94dff9abbb71b0235ab65cd58a19` | 3,852 | Static integration contract enumerates 19 R6 and 7 inflation files with exactly one shared `run-local.mjs` target, establishing a 25-file overlay. Verifies existing inflation and ER1 publication guards remain present, R6 collection/publication opt-ins are separate, and literal relative imports resolve inside the repository. | Reusable overlap/dependency audit for coordinated writer bundles. One shared entry point is not permission to replace adjacent lanes; preserve independent gates and validate all transitive imports before any approved application. |
| 8 | `tests/earnings-qfr-writer-contract-r1.test.mjs` | `e06fe0b705ce7ad650d4fd943a51e2e4630c05ff` | 213 | Registers the QFR companion writer contract test in the standard test suite by importing its source-owned test module; explicitly labels the suite source-only with no PC/provider/D1 production access or scheduler changes. | Reusable test-discovery/registration pattern. A tiny import-only test is a CI suite inclusion shim, not a second independent behavior implementation or execution receipt. |

## Cross-file conclusions and reuse boundaries

1. **Writer execution is a gated sequence, not a list of independent calls.** Preserve feed-attempt short-circuiting, owner-specific database bindings, checkpoint freshness, and separate collection/compute/projection/publication stages. Failure or lock states must not generate downstream queue work.
2. **Cline development requires three independent contracts:** request approval and scope, deterministic adapter/output decoding, and exact preimage patch validation. No single successful layer authorizes applying or merging a patch.
3. **Local model execution must remain isolated.** The reviewed SDK contract fixes provider/model/localhost endpoint, disables all tool surfaces and caps the run at one iteration. A valid local fixture is not proof of production runtime health or PC integration.
4. **Patch proposals remain untrusted until source and scope are revalidated.** Bind every change to the fixed source SHA and file preimage; reject unsafe paths/modes, extra command fields, malformed outputs and transcript mismatches.
5. **Shared writer bundles need explicit overlap and import accounting.** The R6/inflation suite demonstrates a 25-file candidate with one shared entry point; retain independent publication guards and verify all imports rather than assuming a copied bundle is self-contained.
6. **Test registration is distinct from behavior.** An import shim can make a companion contract suite discoverable, but should not be counted as a second implementation or as proof that CI has run.

These observations are static test-source contracts. They do not establish current PC installation, local Ollama availability, live Cline operation, writer execution, CI success, DB/D1 state or public publication.

## Accounting and resume

- Previous cumulative count: **1,191 / 3,485 = 34.18%**, Controller 292 / Product 899.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8 and pinned tree SHA matches 8/8. Partial reads: 0; unresolved selected paths: 0.
- Exact-path matches against B75 Product baseline: **0**.
- Exact-path matches against B76–B164 consolidated index: **0**.
- Exact-path matches against all 247 returned #6869 issue comments: **0**.
- New cumulative completed count: **1,199 / 3,485 = 34.40%**.
- New totals: Controller **292** / Product **907**; remaining **2,286**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch245 is static evidence only. No tests/scripts, PC access, provider requests, DB/D1/API operations, publication, installation, production edits, workflow or schedule/configuration changes.
- Next: **Batch246**. Preserve B75–245 source/ledger pins and exclude every previously indexed or mentioned path.
