# Batch379 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Two longer files selectively reviewed using excerpts and test names.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| korea-v2-disclosure-https.test.mjs | f6677750dc23b8b8ebc59a93ade922893c57d208 | Mock transport HTTPS-only assertion, versioned composite and isolated cache reset. |
| kr-v75-integration.test.mjs | 7a12a24b0a37f8f0f400c40bed325faf285c9747 | Shared presentation with independent market adapters, no retired external polling, branding and navigation source checks. |
| lint-changed-ci.test.mjs | b9456c5b74b0f7f50b3cc18a397fa333f5fc804b | Event-specific diff baseline, fail-closed missing base, executable-source selection, traversal/generated-path exclusion and explicit CJS/ESM rules. |
| liquidity-intro-footer-parity-r1.test.mjs | 710e4aefed5689c165a1b4e23de331302ee6c437 | Route replacement and shared explanatory layout, retained legacy stored API, observation/reconstruction/missing-value distinctions. |
| live-refresh.test.mjs | 5d43e554fc1e071d29a0c3cbedc6a15d3b3df7a8 | Monotonic observation/publication acceptance, serialized refresh and abort cleanup; timeout and late-response tests selectively reviewed. |
| local-cmd-runtime.test.mjs | 025ef46d3c5c63f403c038be67f97c5b38d91a78 | Windows-only isolated launcher fixture, spaces in paths, explicit data home, bounded subprocess and exit-code propagation; cleanup confined to temporary fixture. |
| macro-failure-health-r2.test.mjs | 0fadef95711f2757e06e2b4ba0670ec8e6c9cc3a | Shared job registry, sanitized numeric failure evidence and retained failure history; health denominator and retired-lane tests selectively reviewed. |
| macro-result-contract-r61.test.mjs | f1c602be648c2a1688b0b1c550945cd14121820b | Required-series completeness, last-good preservation, per-series timestamp/TTL retention and legitimate zero handling. |

## Reuse and authority boundaries
- Candidates: HTTPS transport guards, fail-closed diff selection, path confinement, monotonic refresh, bounded launcher fixtures, sanitized failure evidence, last-good data and per-series freshness.
- CI, launcher and transport tests are reference assets, not authorization to run commands, modify workflows, invoke providers or change protected execution routes. Mock values are not live data; UI assertions are not rendered verification. Domain-specific TTLs and source lists are not global defaults.
- Two longer suites selectively reviewed; unread bodies not certified. No Windows launcher or ESLint execution, no real credentials inspected or copied.
- Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1707; Controller 292; total 1999; MJS 1983/3485 (56.90%); remaining 1502; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch380, next eight unregistered Product MJS.
