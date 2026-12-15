# Batch290 — Product MJS CI governance 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B289, 1,279 records (Controller 292 / Product 987), MJS 1,263; branch HEAD before this batch `1d2adfbbfa73247c8c3efe205d0d93baa4885e7c`.
- Selected 8 previously unrecorded Product MJS paths under `scripts/`. Exact `repository + path` duplicates: **0**. Source double-fetch SHA repeatability: **8/8**. Pinned Product tree-entry SHA match: **8/8**.
- Six directly relevant tests inspected statically; dedicated tests for supply-chain review and report formatter not found in the fixed tree. Tests/scripts were **not executed**. No CI pass or runtime outcome is claimed.

## Selected paths and findings

| Source path | Pinned Blob SHA | Static role and reuse classification |
|---|---|---|
| `scripts/ci-lint-debt-gate.mjs` | `8219a26ded20f0a071dd39a489cf5202153344b4` | Fail-closed eligibility proof for pre-existing test-only lint debt: exact modified-test-only scope, matching HEAD, report schema, base/head Git tree identity, no symlink, unchanged function body and re-lint of base. **Common candidate:** evidence-gated exception process with exact source identity and narrow scope. **Boundary:** one ESLint rule and repository test naming; original lint remains authoritative. |
| `scripts/ci-lint-debt-proof.mjs` | `c48ca90f643388677d1b956065407570f84e99d1` | AST locates unchanged top-level function and proves old diagnostic identity/line mapping; changed functions, config/lockfile changes and unrelated rules block eligibility. **Strong common candidate:** baseline-vs-current finding lineage and no-new-debt verification. **Boundary:** specific rule, TS AST and test-only path contract. |
| `scripts/ci-lint-report-format.mjs` | `660ede12401f95cdc747982aa246991e27c9bcbb` | Preserves stylish output and optionally writes a bounded ephemeral JSON report with exclusive-create flag; report failure does not suppress original lint result. **Common candidate:** sidecar evidence capture that cannot override primary command status. **Boundary:** ESLint formatter lifecycle and env-provided path; no direct test file found. |
| `scripts/ci-lint-shadow.mjs` | `09cf8b9edcd6fa83e7d01999872dec12af80702b` | Advisory-only baseline/current diagnostic comparison; validates Git range/paths/source bytes/HEAD, maps unchanged lines, rejects opaque or unverified inputs. **Strong common candidate:** shadow comparison with conservative fallback and no authority over actual outcome. **Boundary:** ESLint diagnostics and repository-specific diff parser; does not authorize lint waiver. |
| `scripts/ci-performance-lab.mjs` | `38eb1722ae47ef85b724e704390c0559d82123d0` | Bounded local Chromium measurements with fixture/browser/viewport comparability, precision-preserving CLS, explicit null for missing metrics and budget evaluation only with source-SHA-bound APPROVED policy. Not Lighthouse, field Web Vitals or Production latency. **Common candidate:** comparable measurement envelope and reviewed policy gate. **Boundary:** local Vite fixture/Chromium and six metric schema; browser lab not run. |
| `scripts/ci-secret-scan-range.mjs` | `96e6e564616bac330e44e3b55fcf7d0bbe1295ec` | Derives exact push/PR/manual commit range, verifies checkout SHA, same-repository PR trust, commit object types and nonempty rev-list before passing range to pinned secret scanner. **Strong common candidate:** event-bound immutable scan scope and fail-closed ref validation. **Boundary:** GitHub event payload/output and downstream Gitleaks workflow; scanner not run. |
| `scripts/ci-supply-chain-review.mjs` | `8e27b54317cb956082e1e0db0a7fdc8523cf9b0a` | Compares npm lockfile v3 package entries and reports added/modified/removed, source/integrity/install-script flags while excluding resolved URLs, registry credentials and SRI values. Explicitly advisory; production npm audit remains separate. **Common candidate:** privacy-preserving dependency provenance diff. **Boundary:** npm lockfile v3 and dependency metadata; no direct test file found. |
| `scripts/ci-failure-issue.mjs` | `3cc2758a2415d9bd53a141450c8120df5d0d7d00` | Converts failed workflow/job/step metadata into stable issue/case identity; scans exact paginated job inventory; classifies stage without claiming root cause; tightly bounded retry eligibility for selected transient failures only. **Common candidate:** idempotent incident key, exhaustive pagination and narrowly gated retry decision. **Boundary:** GitHub Actions API/workflow names and existing issue process; no issue/API action invoked. |

## Static test inspection

- `tests/ci-lint-debt-gate.test.mjs`: exact modified top-level test scope; rejects additions/deletions/mixed non-test files and checks actual CLI behavior in isolated fixture.
- `tests/ci-lint-debt-proof.test.mjs`: old unchanged top-level function diagnostics only; rejects new, fatal, security, changed-body, changed-message and unverified-input findings.
- `tests/ci-lint-shadow.test.mjs`: baseline/current multiset matching, unchanged-line mapping, path validation and advisory-only result; changed files/failures remain uncompared.
- `tests/ci-performance-lab.test.mjs`: null vs zero, same fixture/browser/viewport comparability, signed deltas, approved source-bound budgets and non-production labeling.
- `tests/ci-secret-scan-range.test.mjs`: complete push ancestry range, same-repository PR and fork rejection, checkout/head checks and commit object validation.
- `tests/ci-failure-issue.test.mjs`: issue creation/dedup metadata, exact job/step identity and bounded transient retry eligibility.
- No direct `ci-supply-chain-review` or `ci-lint-report-format` test file found by fixed-tree filename scan. Six tests inspected, two direct test paths missing; tests not executed.

## Reuse decision

- **Extractable design patterns:** exception eligibility with proof of unchanged baseline; AST/source-line finding lineage; sidecar reporting that preserves primary exit status; advisory shadow compare with full-mode authority; source-bound comparable measurement policies; event/commit-bound scan ranges; credential/SRI-safe dependency metadata diff; deterministic incident keys and exhaustive pagination with tightly bounded retries.
- **Remain domain-scoped:** ESLint rule/function restrictions, lint report schema, Chromium local fixture and metrics, GitHub push/PR/ref semantics, npm lockfile v3 and workflow/job/step taxonomy.
- **Critical limits:** lint debt proof does not waive new/security/runtime errors; lint shadow does not replace actual lint. Performance lab is local synthetic observation, not field/Production metrics. Secret scan range selection does not itself run Gitleaks. Supply-chain review is advisory, not an advisory/vulnerability database scan. Failure issue helper does not establish root cause.
- No code copied into a global skill library; no CI gate, workflow, schedule, retry, issue creation, secret scan, build, browser, provider or runtime action was invoked.

## Evidence and boundaries

- Product source fixed to commit `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`, 3,057 entries, not truncated.
- Source double-fetch SHA: **8/8**; pinned tree-entry SHA match: **8/8**; canonical exact-path duplicate: **0**.
- Tests inspected: **6**; dedicated test paths not found: **2**; tests executed: **0**.
- No CI, lint, Chromium, secret scanner, GitHub API, issue, supply-chain scan, DB/D1, PC, workflow, schedule, retry or production action.

## Updated cumulative inventory

- Unique paths: **1,287** (Controller 292 / Product 995).
- MJS: **1,271**; non-MJS: **16**.
- Fixed MJS denominator: **3,485**; coverage **1,271/3,485 = 36.47%**; remaining **2,214**.
- Duplicate register remains 83 paths / 98 additional occurrences.
- [Canonical inventory](./shared-skill-canonical-inventory-b75-254-6869.md)
- [Machine inventory](./.shared-skill-canonical-inventory-work.json)

Static-only; tests not executed; no operational or production changes.
