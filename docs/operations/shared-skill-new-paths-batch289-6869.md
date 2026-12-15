# Batch289 — Product MJS CI 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B288, 1,271 records (Controller 292 / Product 979), MJS 1,255; branch HEAD before this batch `70cb8e52964e5f08255f316c0060085ea5aa1caf`.
- Selected 8 previously unrecorded Product MJS paths under `scripts/`. Exact `repository + path` duplicates: **0**. Source double-fetch SHA repeatability: **8/8**. Pinned Product tree-entry SHA match: **8/8**.
- Eight corresponding tests inspected statically; tests/scripts were **not executed**. No CI pass or runtime outcome is claimed.

## Selected paths and findings

| Source path | Pinned Blob SHA | Static role and reuse classification |
|---|---|---|
| `scripts/ci-accessibility-axe.mjs` | `9205e31c61c3a44d6366e673b4b5ea9ef239833f` | Runs local Playwright/axe over fixed mobile/desktop viewports and WCAG tags; sanitizes output to rule IDs, impact and counts; keeps incomplete separate from passes and explicitly marks observations non-gating. **Common candidate:** privacy-preserving accessibility evidence and explicit unknown/incomplete states. **Boundary:** local About route, axe version and WCAG scope; actual browser run not performed. |
| `scripts/ci-actionlint-changed.mjs` | `4eda7883698683560d12a1ff89b3ed362e3dcce7` | Selects only changed workflow YAML, validates unsupported queue syntax locally and verifies pinned actionlint archive SHA before running verified binary on Linux x64. **Strong common candidate:** changed-file scope, supply-chain digest verification and narrow compatibility waiver. **Boundary:** GitHub event/base resolution, actionlint release and runner assumptions; binary was not downloaded/executed. |
| `scripts/ci-architecture-boundary.mjs` | `eddd921a87bc38e9039370eb8e1ec770657c9804` | TypeScript AST scan of public app/components/hooks/worker sources for direct imports into PC Writer/Controller paths; ignores comments/string literals and tracks static import/re-export/require/dynamic import. **Strong common candidate:** AST-based architectural boundary enforcement. **Boundary:** repository-specific roots, alias and forbidden directories; audit not run. |
| `scripts/ci-bundle-size.mjs` | `615d8c1b5063955286454286151cfa83cf750eb3` | Measures deterministic JS/CSS raw and gzip bytes plus SHA, detects file changes during streaming and rejects symlink assets; compares schema-compatible historical reports without inventing zero baseline deltas. **Common candidate:** deterministic artifact measurement, TOCTOU detection and comparable-baseline guard. **Boundary:** Vite client asset scope and report schema; no build artifact was measured. |
| `scripts/ci-cross-browser-core.mjs` | `13a3372a78cfdbb87f5f440f3f29eef7eeb9bcd8` | Requires full Firefox/WebKit × route × viewport matrix; records HTTP/main/title/overflow/errors and clearly keeps baseline unapproved and Production unverified. **Common candidate:** complete test-matrix validation and observation-vs-approval separation. **Boundary:** fixed local routes/fixture; browsers were not launched. |
| `scripts/ci-data-contract-r2.mjs` | `2ec9e51f53292faaa5b8fe0f31e5c1deec504349` | Tests stored-only projection readers against synthetic READY/null/missing/stale/future/expired/method-denied scenarios, overrides fetch to forbid provider calls and checks no writes. **Common candidate:** synthetic contract matrix, provider/write tripwires and zero-vs-null distinction. **Boundary:** nine public projection keys/routes/cadence; script not run. Note it temporarily replaces `globalThis.fetch` while executing; not invoked in this audit. |
| `scripts/ci-failure-log-diagnostics.mjs` | `1af996f14085b51d37c1264c211b78c57d92c107` | Classifies common CI failure signals and extracts ZIP logs under archive/entry/total size and entry-count ceilings; maps signal to cautious next action and avoids returning raw diagnostic content. **Common candidate:** bounded untrusted archive parsing, deterministic failure classification and privacy-preserving summaries. **Boundary:** known Node/npm/ESLint/TS/GitHub Actions signatures; no logs extracted. |
| `scripts/ci-impact-shadow.mjs` | `790ff748c5d1d463d94a88d63cb965b403ec3345` | Parses Git tree inventory, builds AST dependency graph and reverse-impact closure; marks dynamic/opaque dependencies and CI tests conservatively; reports shadow test candidates but preserves full regression as actual mode. **Strong common candidate:** conservative dependency impact analysis with opaque fallback. **Boundary:** repo-specific test naming, diff model and TypeScript parser; no command selection or CI reduction. |

## Static test inspection

- `tests/ci-accessibility-axe.test.mjs`: zero vs unknown, PII/selector/HTML omission, incomplete status, malformed/duplicate rule rejection and fixed viewports/tags.
- `tests/ci-actionlint-changed.test.mjs`: changed workflow-only selection, archive SHA verification, workflow CI wiring and narrow concurrency.queue syntax validation.
- `tests/ci-architecture-boundary.test.mjs`: public-to-PC import restrictions, allowed worker/node dependencies, AST import forms and false-positive resistance.
- `tests/ci-bundle-size.test.mjs`: deterministic raw/gzip/SHA measurement, missing artifact types, symlink rejection and baseline comparison.
- `tests/ci-cross-browser-core.test.mjs`: exact 8-observation matrix, missing/duplicate/invalid rows, observation-only semantics and retired-workflow guard.
- `tests/ci-data-contract-r2.test.mjs`: all projection IDs × seven synthetic states, zero/null semantics, exact failure classification and forbidden provider/write counters.
- `tests/ci-failure-log-diagnostics.test.mjs`: failure-signature classification, raw-log redaction and adversarial ZIP size/entry/format checks.
- `tests/ci-impact-shadow.test.mjs`: Git inventory parsing, TypeScript dependency extraction, opaque fallback, deleted dependency handling and preservation of full actual test mode.
- Tests were inspected only; **none executed**. No CI result, browser observation or workflow validation is inferred.

## Reuse decision

- **Extractable design patterns:** privacy-preserving audit summaries; changed-file scope plus pinned binary digest; AST-based import boundary; deterministic artifact hash/size with TOCTOU and symlink checks; complete matrix and observation/approval separation; synthetic contract matrices with forbidden-call tripwires; bounded untrusted ZIP parsing; conservative dependency-graph impact with opaque fallback.
- **Remain domain-scoped:** WCAG tags/routes and viewports, GitHub Actions workflow rules/binary version, app/worker/PC import roots, Vite asset/report contract, local cross-browser fixture, ZGMINI projection keys, recognized CI log signatures, and test graph conventions.
- **Safety boundary:** `ci-impact-shadow` explicitly leaves actual mode FULL; it is not authorization to skip regression tests. `ci-cross-browser-core` explicitly reports Production unverified. `ci-data-contract` uses synthetic data only. These are not live operational or production passes.
- No code copied into a global skill library; no workflow, CI gate, Runner or runtime contract changed.

## Evidence and boundaries

- Product source fixed to commit `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`, 3,057 entries, not truncated.
- Source double-fetch SHA: **8/8**; pinned tree-entry SHA match: **8/8**; canonical exact-path duplicate: **0**.
- Tests inspected: **8**; tests executed: **0**; browsers/CI/Actionlint/build/log extraction/network not invoked.
- No DB/D1 write, PC operation, provider call, workflow change, schedule change, Runner change or production mutation.

## Updated cumulative inventory

- Unique paths: **1,279** (Controller 292 / Product 987).
- MJS: **1,263**; non-MJS: **16**.
- Fixed MJS denominator: **3,485**; coverage **1,263/3,485 = 36.24%**; remaining **2,222**.
- Duplicate register remains 83 paths / 98 additional occurrences.
- [Canonical inventory](./shared-skill-canonical-inventory-b75-254-6869.md)
- [Machine inventory](./.shared-skill-canonical-inventory-work.json)

Static-only; tests not executed; no operational or production changes.
